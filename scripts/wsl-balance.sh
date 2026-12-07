#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
ADDR=g1j47f345e824pd9w2veqnlfx45p37lqw2ln893z
echo "balance of $ADDR:"
gnokey query bank/balances/$ADDR -remote https://rpc.latest.testnets.gno.land:443 2>&1 | head -10
