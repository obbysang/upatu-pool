package upatu

import (
	"strconv"
	"strings"

	"gno.land/p/nt/ufmt/v0"
)

// Render serves the realm on gnoweb (Markdown).
// "/" lists every circle; "/<id>" shows one circle's roster and round state.
func Render(path string) string {
	path = strings.Trim(path, "/")
	if path != "" {
		if id, err := strconv.Atoi(path); err == nil {
			return renderCircle(id)
		}
	}
	out := "# Upatu Pool\n\n"
	out += "Rotating savings circles. Roster, contributions and payout queue are public realm state.\n\n"
	if len(circles) == 0 {
		out += "No circles yet. Call `CreateCircle(name, contributionUgnot, maxMembers)` to start one.\n"
		return out
	}
	for _, c := range circles {
		out += ufmt.Sprintf("## #%d %s\n\n", c.id, c.name)
		out += ufmt.Sprintf("- Members: %d/%d\n", len(c.members), c.maxMembers)
		out += ufmt.Sprintf("- Contribution per round: %d ugnot\n", c.contribution)
		out += ufmt.Sprintf("- Pot this round: %d ugnot (round %d)\n", c.roundPot, c.round)
		if len(c.members) > 0 {
			next := c.members[c.payoutIndex%len(c.members)]
			out += ufmt.Sprintf("- Next payout: %s\n", next.String())
		}
		out += ufmt.Sprintf("- [View circle #%d](%d)\n\n", c.id, c.id)
	}
	return out
}

func renderCircle(id int) string {
	c := findCircle(id)
	out := ufmt.Sprintf("# Circle #%d — %s\n\n", c.id, c.name)
	out += ufmt.Sprintf("- Creator: %s\n", c.creator.String())
	out += ufmt.Sprintf("- Contribution per round: %d ugnot\n", c.contribution)
	out += ufmt.Sprintf("- Round: %d · Pot so far: %d ugnot · Total paid out: %d ugnot\n\n", c.round, c.roundPot, c.totalPaidOut)
	out += "## Members this round\n\n"
	for i, m := range c.members {
		status := "awaiting contribution"
		if c.contributed[i] {
			status = "paid"
		}
		marker := ""
		if i == c.payoutIndex%len(c.members) {
			marker = " ⬅ next payout"
		}
		out += ufmt.Sprintf("%d. %s — %s%s\n", i+1, m.String(), status, marker)
	}
	out += "\n---\n\n[All circles](.)\n"
	return out
}
