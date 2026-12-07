package rosca

import "testing"

func TestValidateParams(t *testing.T) {
	cases := []struct {
		name         string
		contribution int64
		maxMembers   int
		deposit      int64
		roundDays    int
		wantErr      bool
	}{
		{"Valid", 1000000, 6, 0, 7, false},
		{"WithDeposit", 1000000, 2, 500, 1, false},
		{"", 1000000, 6, 0, 7, true},
		{"   ", 1000000, 6, 0, 7, true},
		{"ZeroContribution", 0, 6, 0, 7, true},
		{"NegativeContribution", -5, 6, 0, 7, true},
		{"TooFewMembers", 1000000, 1, 0, 7, true},
		{"TooManyMembers", 1000000, 21, 0, 7, true},
		{"MaxMembers20", 1000000, 20, 0, 7, false},
		{"NegativeDeposit", 1000000, 6, -1, 7, true},
		{"ZeroRoundDays", 1000000, 6, 0, 0, true},
		{"RoundDaysTooLong", 1000000, 6, 0, 366, true},
	}
	for _, tc := range cases {
		got := ValidateParams(tc.name, tc.contribution, tc.maxMembers, tc.deposit, tc.roundDays)
		if tc.wantErr && got == "" {
			t.Fatalf("%s: expected rejection, got valid", tc.name)
		}
		if !tc.wantErr && got != "" {
			t.Fatalf("%s: expected valid, got %q", tc.name, got)
		}
	}
}

func TestPayoutMath(t *testing.T) {
	if !AllPaid([]bool{true, true}) {
		t.Fatal("all paid expected")
	}
	if AllPaid([]bool{true, false}) {
		t.Fatal("one unpaid must not be all paid")
	}
	if AllPaid([]bool{}) {
		t.Fatal("empty must not be all paid")
	}
	if PaidCount([]bool{true, false, true}) != 2 {
		t.Fatal("paid count wrong")
	}
	if PotFor(1000000, 3) != 3000000 {
		t.Fatal("pot wrong")
	}
	if NextRecipient(0, 3) != 0 || NextRecipient(4, 3) != 1 || NextRecipient(0, 0) != -1 {
		t.Fatal("next recipient wrong")
	}
	if !DeadlinePassed(100, 100) || DeadlinePassed(99, 100) || DeadlinePassed(1000, 0) {
		t.Fatal("deadline logic wrong")
	}
	if ProgressBasisPoints(1, 4) != 2500 || ProgressBasisPoints(0, 0) != 0 {
		t.Fatal("progress basis points wrong")
	}
}
