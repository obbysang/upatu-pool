package upatu

import (
	"strconv"
	"strings"
	"testing"
	"time"

	"chain"
	"chain/banker"
	"gno.land/p/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/rosca/v2"
	"gno.land/p/nt/testutils/v0"
)

// NOTE on negative-path testing: panics raised inside crossing functions are
// not recoverable by the caller in the gno test harness (verified: even an
// inline defer/recover around a crossing call does not catch them). Guard
// rules therefore live in the pure rosca package, where they are covered by
// table-driven tests (p/rosca/rosca_test.gno), and the realm tests below pin
// the state predicates those guards rely on plus every happy path.

const pkgPath = "gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v3"

func fundRealm(cur realm) {
	testing.IssueCoins(chain.PackageAddress(pkgPath), chain.NewCoins(chain.NewCoin("ugnot", 50000000)))
}

func send(ugnot int64) {
	testing.SetOriginSend(chain.NewCoins(chain.NewCoin("ugnot", ugnot)))
}

func balance(who address) int64 {
	return banker.NewReadonlyBanker().GetCoin(who, "ugnot")
}

func TestFullLifecycleWithDeposits(cur realm, t *testing.T) {
	fundRealm(cur)
	alice := testutils.TestAddress("alice")
	bob := testutils.TestAddress("bob")

	// Alice creates (deposit 100 ugnot, 7-day rounds), max 2 members.
	testing.SetRealm(testing.NewUserRealm(alice))
	send(100)
	id := CreateCircle(cross(cur), "Lifecycle Chama", 1000000, 2, 100, 7)
	if got := GetCircleSummary(id); !strings.Contains(got, "Forming") {
		t.Fatalf("new circle should be Forming, got %s", got)
	}

	// Bob joins with deposit -> circle auto-starts (full).
	testing.SetRealm(testing.NewUserRealm(bob))
	send(100)
	JoinCircle(cross(cur), id)
	if got := GetCircleSummary(id); !strings.Contains(got, "Active") {
		t.Fatalf("full circle should auto-start, got %s", got)
	}

	// Round 1: both contribute, alice (first in queue) is paid.
	testing.SetRealm(testing.NewUserRealm(alice))
	send(1000000)
	Contribute(cross(cur), id, 1000000)
	if m := GetCircleMembers(id); !strings.Contains(m, alice.String()) || !strings.Contains(m, bob.String()) {
		t.Fatalf("members view wrong: %s", m)
	}
	if flags := GetCircleContributed(id); flags != "1,0" {
		t.Fatalf("contributed flags wrong: %s", flags)
	}
	// Payout guard predicate: not all paid yet, so Payout would panic here.
	if rosca.AllPaid([]bool{true, false}) {
		t.Fatal("guard predicate broken: bob has not paid")
	}
	testing.SetRealm(testing.NewUserRealm(bob))
	send(1000000)
	Contribute(cross(cur), id, 1000000)
	testing.SetRealm(testing.NewUserRealm(alice))
	Payout(cross(cur), id)
	if balance(alice) != 2000000 {
		t.Fatalf("alice should hold the 2 GNOT pot, has %d", balance(alice))
	}
	// JSON views for the frontend/indexer.
	js := GetCircleJSON(id)
	if !strings.Contains(js, "\"state\":\"Active\"") || !strings.Contains(js, "\"round\":2") {
		t.Fatalf("circle JSON wrong: %s", js)
	}
	if all := GetCirclesJSON(); !strings.Contains(all, "Lifecycle Chama") {
		t.Fatalf("circles JSON missing circle: %s", all)
	}
	if stats := GetStatsJSON(); !strings.Contains(stats, "\"active\":1") {
		t.Fatalf("stats JSON wrong: %s", stats)
	}
	if mine := GetUserCirclesJSON(bob.String()); !strings.Contains(mine, strconv.Itoa(id)) {
		t.Fatalf("user circles JSON wrong: %s", mine)
	}
	if detail := Render("circle/" + strconv.Itoa(id)); !strings.Contains(detail, "Recent activity") || !strings.Contains(detail, "received the pot") {
		t.Fatalf("detail render missing activity: %.300s", detail)
	}

	// Round 2: both contribute, bob is paid, circle completes, deposits refund.
	testing.SetRealm(testing.NewUserRealm(alice))
	send(1000000)
	Contribute(cross(cur), id, 1000000)
	testing.SetRealm(testing.NewUserRealm(bob))
	send(1000000)
	Contribute(cross(cur), id, 1000000)
	Payout(cross(cur), id)
	if got := GetCircleSummary(id); !strings.Contains(got, "Completed") {
		t.Fatalf("circle should complete after final payout, got %s", got)
	}
	if balance(bob) != 2000100 {
		t.Fatalf("bob should hold pot + deposit refund (2000100), has %d", balance(bob))
	}
	if balance(alice) != 2000100 {
		t.Fatalf("alice should hold pot + deposit refund (2000100), has %d", balance(alice))
	}
}

func TestManualStartAndCancel(cur realm, t *testing.T) {
	fundRealm(cur)
	alice := testutils.TestAddress("alice2")
	bob := testutils.TestAddress("bob2")

	// Manual start: creator starts a 3-seat circle with 2 members.
	testing.SetRealm(testing.NewUserRealm(alice))
	send(0)
	id := CreateCircle(cross(cur), "Manual Start Chama", 1000000, 3, 0, 7)
	testing.SetRealm(testing.NewUserRealm(bob))
	send(0)
	JoinCircle(cross(cur), id)
	if got := GetCircleSummary(id); !strings.Contains(got, "Forming") {
		t.Fatalf("2 of 3 seats should still be Forming, got %s", got)
	}
	testing.SetRealm(testing.NewUserRealm(alice))
	StartCircle(cross(cur), id)
	if got := GetCircleSummary(id); !strings.Contains(got, "Active") {
		t.Fatalf("manual start should activate, got %s", got)
	}
	// Deadline is in the future: CloseRound guard predicate is false.
	parts := strings.Split(GetCircleSummary(id), "|")
	deadline, err := strconv.ParseInt(parts[11], 10, 64)
	if err != nil || rosca.DeadlinePassed(time.Now().Unix(), deadline) {
		t.Fatalf("fresh round deadline should not have passed (deadline=%d err=%v)", deadline, err)
	}

	// Cancel: creator cancels a forming circle; deposit is refunded.
	carol := testutils.TestAddress("carol2")
	dave := testutils.TestAddress("dave2")
	testing.SetRealm(testing.NewUserRealm(carol))
	send(700)
	cid := CreateCircle(cross(cur), "Cancel Chama", 1000000, 4, 700, 7)
	testing.SetRealm(testing.NewUserRealm(dave))
	send(700)
	JoinCircle(cross(cur), cid)
	testing.SetRealm(testing.NewUserRealm(carol))
	CancelCircle(cross(cur), cid)
	if got := GetCircleSummary(cid); !strings.Contains(got, "Cancelled") {
		t.Fatalf("cancelled circle should report Cancelled, got %s", got)
	}
	if balance(carol) != 700 || balance(dave) != 700 {
		t.Fatalf("deposits should be refunded on cancel (carol=%d dave=%d)", balance(carol), balance(dave))
	}
}

func TestCloseRoundDefaultsAndReputation(cur realm, t *testing.T) {
	fundRealm(cur)
	carol := testutils.TestAddress("carol3")
	dave := testutils.TestAddress("dave3")

	testing.SetRealm(testing.NewUserRealm(carol))
	send(500)
	id := CreateCircle(cross(cur), "Default Chama", 1000000, 2, 500, 1)
	testing.SetRealm(testing.NewUserRealm(dave))
	send(500)
	JoinCircle(cross(cur), id) // auto-starts, 1-day rounds

	testing.SetRealm(testing.NewUserRealm(carol))
	send(1000000)
	Contribute(cross(cur), id, 1000000)

	// Advance block time past the 1-day deadline (20000 heights * 5s > 86400s).
	testing.SkipHeights(20000)

	// Carol (first in queue) receives collected pot + dave's forfeited deposit.
	CloseRound(cross(cur), id)
	if balance(carol) != 1000500 {
		t.Fatalf("carol should receive pot+forfeit 1000500, has %d", balance(carol))
	}
	rep := GetReputation(dave.String())
	if !strings.Contains(rep, "|0|1|0") {
		t.Fatalf("dave reputation should show 1 default, got %s", rep)
	}

	// Finish the circle: both pay round 2, payout completes it.
	testing.SetRealm(testing.NewUserRealm(carol))
	send(1000000)
	Contribute(cross(cur), id, 1000000)
	testing.SetRealm(testing.NewUserRealm(dave))
	send(1000000)
	Contribute(cross(cur), id, 1000000)
	Payout(cross(cur), id)
	if got := GetCircleSummary(id); !strings.Contains(got, "Completed") {
		t.Fatalf("circle should complete, got %s", got)
	}
	// Dave forfeited his deposit: balance is only the round-2 pot (2 GNOT) with
	// NO deposit refund. Carol: round-1 1000500 + her 500 refund at completion.
	if balance(carol) != 1001000 {
		t.Fatalf("carol balance mismatch: %d", balance(carol))
	}
	if balance(dave) != 2000000 {
		t.Fatalf("dave balance mismatch (forfeited deposit): %d", balance(dave))
	}
	repC := GetReputation(carol.String())
	if !strings.Contains(repC, "|2|0|1") {
		t.Fatalf("carol reputation should be 2 on-time / 0 defaults / 1 completed, got %s", repC)
	}

	// Render routes.
	home := Render("")
	// Home lists forming/active circles by name and shows lifecycle counts;
	// completed circles appear in the counts (detail pages link from there).
	if !strings.Contains(home, "Manual Start Chama") || !strings.Contains(home, "completed") {
		t.Fatalf("home render missing content: %.300s", home)
	}
	detail := Render("circle/" + strings.Split(GetCircleSummary(id), "|")[0])
	if !strings.Contains(detail, carol.String()) || !strings.Contains(detail, "Completed") {
		t.Fatalf("detail render missing member/state: %.300s", detail)
	}
	user := Render("user/" + dave.String())
	if !strings.Contains(user, "Rounds defaulted") {
		t.Fatalf("user render missing reputation table: %.300s", user)
	}
}
