package upatu

import (
	"strings"
	"testing"

	"chain"
	"gno.land/p/nt/testutils/v0"
)

// NOTE: testing.SetRealm is frame-local, so it is called directly in the test
// body (as in the official minisocial tutorial), never behind a helper.

func TestCreateJoinContributePayout(cur realm, t *testing.T) {
	alice := testutils.TestAddress("alice")
	bob := testutils.TestAddress("bob")

	// Alice creates a circle (contribution 1 GNOT = 1000000 ugnot, max 3).
	testing.SetRealm(testing.NewUserRealm(alice))
	id := CreateCircle(cross(cur), "Test Chama", 1000000, 3)
	if id != 1 {
		t.Fatalf("expected circle id 1, got %d", id)
	}

	// Bob joins.
	testing.SetRealm(testing.NewUserRealm(bob))
	JoinCircle(cross(cur), id)

	// Both contribute this round.
	testing.SetRealm(testing.NewUserRealm(alice))
	testing.SetOriginSend(chain.NewCoins(chain.NewCoin("ugnot", 1000000)))
	Contribute(cross(cur), id, 1000000)

	testing.SetRealm(testing.NewUserRealm(bob))
	testing.SetOriginSend(chain.NewCoins(chain.NewCoin("ugnot", 1000000)))
	Contribute(cross(cur), id, 1000000)

	// Fund the realm in the test harness so the payout transfer can settle.
	// The banker debits the realm's package address; fund that directly.
	testing.IssueCoins(cur.Address(), chain.NewCoins(chain.NewCoin("ugnot", 2000000)))
	testing.IssueCoins(
		chain.PackageAddress("gno.land/r/g1j47f345e824pd9w2veqnlfx45p37lqw2ln893z/upatu"),
		chain.NewCoins(chain.NewCoin("ugnot", 2000000)),
	)

	// Anyone may trigger the payout; queue sends the pot to Alice (member #1).
	testing.SetRealm(testing.NewUserRealm(bob))
	Payout(cross(cur), id)

	got := Render("")
	if !strings.Contains(got, "Test Chama") {
		t.Fatalf("render should list the circle, got: %s", got)
	}
	detail := Render("1")
	if !strings.Contains(detail, alice.String()) || !strings.Contains(detail, bob.String()) {
		t.Fatalf("detail render should list members, got: %s", detail)
	}
	// After payout the queue must have advanced: Bob is next.
	if !strings.Contains(detail, bob.String()+" — awaiting contribution ⬅ next payout") {
		t.Fatalf("queue should advance to bob after payout, got: %s", detail)
	}
	if GetCircleCount() != 1 {
		t.Fatalf("expected 1 circle, got %d", GetCircleCount())
	}
	summary := GetCircleSummary(1)
	if !strings.Contains(summary, "Test Chama") || !strings.Contains(summary, "1000000") {
		t.Fatalf("unexpected summary: %s", summary)
	}
}
