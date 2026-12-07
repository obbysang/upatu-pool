# Pitch Script — Upatu Pool

## 3-minute version

**0:00–0:20 Hook**
"In Nakuru, Wanjiru sells produce at the market every morning. Every week she puts the same
amount into a chama with seven other women. When the pot reaches her, school fees get paid.
The whole system runs on one notebook, owned by the treasurer. When the notebook is wrong,
the group fights. When the treasurer is the problem, there is no appeal."

**0:20–0:40 Insight**
"Chamas work because the rules are simple and everyone can check them. The failure is the
record-keeping. So we moved exactly one thing on-chain: the roster, who paid, and who is
next. Nothing else about how a chama works had to change."

**0:40–2:10 Live demo (Demo Path)**
"Here's a circle: Nakuru Market Women 03, one GNOT each, six seats. Wanjiru created it —
she's member one, first in the payout queue. [Join Otieno and Achieng.] See the seats fill.
Now each person contributes — watch the row tick green and the pot bar fill.
[Contribute Otieno, contribute Achieng.] The release button is still locked — the realm
refuses payout until everyone has paid. [Release pot.] Three GNOT goes to Wanjiru, the
round advances, and the queue moves to Otieno. That whole cycle — create, join, pay,
payout — is enforced by four functions in one Gno realm, and every step emitted an event.
And here's the same state rendered by gnoweb straight from the chain: round two, pot zero,
next payout Otieno. No server in the middle."

**2:10–2:35 How it works**
"Contribute checks that the transaction carries exactly the round's ugnot share.
Payout uses the realm-send banker and can only fire at one hundred percent funded.
The recipient is fixed by the queue position — the caller physically cannot redirect it.
A React front-end drives the same state machine in a labelled local demo for judges
without a wallet, and reads live state from the Onyx RPC when deployed. A small Python
indexer exports every circle for treasurers who still think in spreadsheets."

**2:35–2:50 Traction / what's next**
"This is built for the retention criteria by construction: a chama is monthly, multi-user,
and multi-transaction every single round. Next: wallet signing inside the app, mainnet
deployment, and the first real circle of eight people who already trust each other."

**2:50–3:00 Close**
"Pull up a stool. Save together. Get paid in turn — and let the chain hold the notebook."

## 60-second version
"Wanjiru's savings group runs on a paper notebook. Upatu Pool moves the roster, contributions
and payout queue into a Gno realm anyone can verify. Create a circle, members join, everyone
pays the same ugnot share, and when the pot is full anyone can release it — to the next member
in the queue, never to someone the caller chooses. Four realm functions, real coin transfers,
events on every step, and a Python indexer for treasurers. Chamas recur monthly by design,
which is exactly the repeat usage Gnome Tavern rewards."

## 30-second elevator
"Upatu Pool is a chama on Gno.land: rotating savings circles whose roster, payments and payout
order are public realm state. The treasurer's notebook becomes a smart contract — create, join,
contribute, payout — with the pot released only when everyone has paid, and only to the next
person in line."
