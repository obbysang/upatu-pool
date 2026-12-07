package upatu

import (
	"strconv"
	"strings"

	"chain"
	"chain/banker"
	"chain/runtime/unsafe"
)

// Circle is one rotating savings group (a chama) held entirely in realm state.
// Members contribute the same fixed amount of ugnot every round. When every
// member has contributed, the whole pot is paid to the next member in the
// queue (payoutIndex), and the queue advances. Anyone can inspect the roster,
// who has paid this round, and who is paid next - that transparency is the
// product.
type Circle struct {
	id             int
	name           string
	creator        address
	contribution   int64 // ugnot owed by each member per round
	maxMembers     int
	members        []address
	contributed    []bool // parallel to members: paid this round?
	roundPot       int64 // ugnot collected this round
	round          int   // 1-based current round
	payoutIndex    int   // index into members of next payout recipient
	totalPaidOut   int64 // ugnot paid out across all completed rounds
	active         bool
}

var circles []*Circle

// NOTE: unsafe.PreviousRealm() must be called directly inside each crossing
// function below. Hiding it behind a same-realm helper would make the helper's
// caller (this realm) look like the user. The test suite caught exactly that.

func findCircle(circleID int) *Circle {
	for _, c := range circles {
		if c.id == circleID {
			return c
		}
	}
	panic("upatu: circle not found")
}

func memberIndex(c *Circle, who address) int {
	for i, m := range c.members {
		if m == who {
			return i
		}
	}
	return -1
}

// CreateCircle starts a new savings circle. The creator becomes member #1
// and first in line for the payout queue. Returns the new circle ID.
func CreateCircle(cur realm, name string, contribution int64, maxMembers int) int {
	who := unsafe.PreviousRealm().Address()
	name = strings.TrimSpace(name)
	if name == "" {
		panic("upatu: circle name is empty")
	}
	if len(name) > 64 {
		panic("upatu: circle name too long (max 64)")
	}
	if contribution <= 0 {
		panic("upatu: contribution must be positive")
	}
	if maxMembers < 2 || maxMembers > 50 {
		panic("upatu: maxMembers must be between 2 and 50")
	}
	id := len(circles) + 1
	c := &Circle{
		id:           id,
		name:         name,
		creator:      who,
		contribution: contribution,
		maxMembers:   maxMembers,
		members:      []address{who},
		contributed:  []bool{false},
		round:        1,
		active:       true,
	}
	circles = append(circles, c)
	chain.Emit("CircleCreated",
		"circleId", strconv.Itoa(id),
		"name", name,
		"creator", who.String(),
		"contribution", strconv.FormatInt(contribution, 10),
		"maxMembers", strconv.Itoa(maxMembers),
	)
	return id
}

// JoinCircle adds the caller to a circle with a free seat.
func JoinCircle(cur realm, circleID int) {
	who := unsafe.PreviousRealm().Address()
	c := findCircle(circleID)
	if !c.active {
		panic("upatu: circle is closed")
	}
	if memberIndex(c, who) >= 0 {
		panic("upatu: already a member")
	}
	if len(c.members) >= c.maxMembers {
		panic("upatu: circle is full")
	}
	c.members = append(c.members, who)
	c.contributed = append(c.contributed, false)
	chain.Emit("MemberJoined",
		"circleId", strconv.Itoa(circleID),
		"member", who.String(),
		"members", strconv.Itoa(len(c.members)),
	)
}

// Contribute pays this round's share for the caller. The transaction must
// carry exactly the circle's contribution in ugnot.
func Contribute(cur realm, circleID int, amount int64) {
	who := unsafe.PreviousRealm().Address()
	c := findCircle(circleID)
	if !c.active {
		panic("upatu: circle is closed")
	}
	idx := memberIndex(c, who)
	if idx < 0 {
		panic("upatu: caller is not a member")
	}
	if amount != c.contribution {
		panic("upatu: amount must equal the circle contribution")
	}
	sent := unsafe.OriginSend()
	if sent.AmountOf("ugnot") != amount {
		panic("upatu: transaction must send exactly the contribution in ugnot")
	}
	if c.contributed[idx] {
		panic("upatu: already contributed this round")
	}
	c.contributed[idx] = true
	c.roundPot += amount
	chain.Emit("Contribution",
		"circleId", strconv.Itoa(circleID),
		"member", who.String(),
		"amount", strconv.FormatInt(amount, 10),
		"round", strconv.Itoa(c.round),
	)
}

// Payout releases the full pot to the next member in the queue. It can only
// be called when every member has contributed this round. Anyone may call
// it; the recipient is fixed by the queue, never by the caller.
func Payout(cur realm, circleID int) {
	c := findCircle(circleID)
	if !c.active {
		panic("upatu: circle is closed")
	}
	if len(c.members) == 0 {
		panic("upatu: circle has no members")
	}
	for _, paid := range c.contributed {
		if !paid {
			panic("upatu: not all members have contributed this round")
		}
	}
	recipient := c.members[c.payoutIndex%len(c.members)]
	pot := c.roundPot
	b := banker.NewBanker(banker.BankerTypeRealmSend, cur)
	b.SendCoins(cur.Address(), recipient, chain.NewCoins(chain.NewCoin("ugnot", pot)))
	c.totalPaidOut += pot
	c.roundPot = 0
	for i := range c.contributed {
		c.contributed[i] = false
	}
	c.payoutIndex++
	chain.Emit("Payout",
		"circleId", strconv.Itoa(circleID),
		"recipient", recipient.String(),
		"amount", strconv.FormatInt(pot, 10),
		"round", strconv.Itoa(c.round),
	)
	c.round++
}

// GetCircleCount returns how many circles exist.
func GetCircleCount() int {
	return len(circles)
}

// GetCircleSummary is a machine-readable one-line view for indexers/tools:
// id|name|creator|contributionUgnot|members|maxMembers|roundPotUgnot|round|nextRecipient
func GetCircleSummary(circleID int) string {
	c := findCircle(circleID)
	next := ""
	if len(c.members) > 0 {
		next = c.members[c.payoutIndex%len(c.members)].String()
	}
	parts := []string{
		strconv.Itoa(c.id),
		c.name,
		c.creator.String(),
		strconv.FormatInt(c.contribution, 10),
		strconv.Itoa(len(c.members)),
		strconv.Itoa(c.maxMembers),
		strconv.FormatInt(c.roundPot, 10),
		strconv.Itoa(c.round),
		next,
	}
	return strings.Join(parts, "|")
}
