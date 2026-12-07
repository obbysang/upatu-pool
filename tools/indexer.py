#!/usr/bin/env python3
"""Upatu Pool indexer (stdlib only).

Reads the live realm over the Onyx testnet RPC and exports every circle to
circles.json for treasurers/auditors. No API keys, no third-party packages.

Usage:
    python tools/indexer.py [--rpc https://rpc.latest.testnets.gno.land:443]
                            [--realm gno.land/r/<addr>/upatu] [--out circles.json]

How it works:
  1. vm/qeval  -> GetCircleCount()            (how many circles exist)
  2. vm/qeval  -> GetCircleSummary(<id>)      (one pipe-delimited line each)
  3. vm/qrender -> Render()                   (human-readable gnoweb text)

If the realm is not deployed at the path yet, the RPC errors are reported
cleanly and the exit code is 2 - run scripts/deploy.* first.
"""

from __future__ import annotations

import argparse
import base64
import json
import sys
import urllib.request

DEFAULT_RPC = "https://rpc.latest.testnets.gno.land:443"
DEFAULT_REALM = "gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v2"


def abci_query(rpc: str, path: str, data: str) -> str:
    """POST one ABCIQuery and return the decoded string value."""
    payload = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "abci_query",
        # TM2 JSON-RPC carries query data as base64 (not hex).
        "params": {"path": path, "data": base64.b64encode(data.encode()).decode(), "prove": False},
    }
    req = urllib.request.Request(
        rpc,
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:  # noqa: S310 - operator-chosen RPC
        body = json.load(resp)
    if body.get("error"):
        raise RuntimeError(f"RPC error: {body['error']}")
    response = body.get("result", {}).get("response", {})
    # TM2 nests the payload under response.ResponseBase.{Data,Log}.
    base = response.get("ResponseBase", response)
    log = base.get("Log") or response.get("log") or ""
    if log:
        raise RuntimeError(str(log)[:300])
    value_b64 = base.get("Data") or response.get("Value") or response.get("value") or ""
    if not value_b64:
        return ""
    try:
        return base64.b64decode(value_b64).decode("utf-8", "replace")
    except Exception:
        return bytes.fromhex(value_b64).decode("utf-8", "replace")


def qeval(rpc: str, expr: str) -> str:
    return abci_query(rpc, "vm/qeval", expr).strip()


def parse_summary(line: str) -> dict:
    # id | name (may contain pipes) | creator | contribution | members | max |
    # pot | round | next | state | deposit | deadlineUnix
    parts = line.split("|")
    if len(parts) < 12:
        return {"raw": line}
    tail = parts[-10:]
    out = {
        "id": int(parts[0]),
        "name": "|".join(parts[1:-10]),
        "creator": tail[0],
        "contributionUgnot": int(tail[1]),
        "members": int(tail[2]),
        "maxMembers": int(tail[3]),
        "roundPotUgnot": int(tail[4]),
        "round": int(tail[5]),
        "nextRecipient": tail[6],
        "state": tail[7],
        "depositUgnot": int(tail[8]),
        "roundDeadlineUnix": int(tail[9]),
    }
    return out


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="Export Upatu Pool circles from the live realm.")
    ap.add_argument("--rpc", default=DEFAULT_RPC)
    ap.add_argument("--realm", default=DEFAULT_REALM)
    ap.add_argument("--out", default="circles.json")
    args = ap.parse_args()

    print(f"Realm : {args.realm}")
    print(f"RPC   : {args.rpc}")
    try:
        count_raw = qeval(args.rpc, f"{args.realm}.GetCircleCount()")
        if not count_raw:
            raise RuntimeError("empty qeval response - realm is not deployed at this path yet")
        # qeval prints e.g. "(2 int)" - keep the first integer token.
        count = int("".join(ch for ch in count_raw.split()[0] if ch.isdigit() or ch == "-"))
        circles = []
        for cid in range(1, count + 1):
            line = qeval(args.rpc, f"{args.realm}.GetCircleSummary({cid})")
            # qeval wraps strings as ("..." string) - unwrap between first/last quote.
            s = line.strip()
            a, b = s.find('"'), s.rfind('"')
            if a >= 0 and b > a:
                line = s[a + 1 : b]
            circles.append(parse_summary(line))
        render = abci_query(args.rpc, "vm/qrender", f"{args.realm}:")
    except Exception as exc:  # noqa: BLE001 - CLI tool: report and exit cleanly
        print(f"\nCould not read the realm: {exc}", file=sys.stderr)
        print("Is it deployed yet? See scripts/deploy.ps1 / deploy.sh in the repo.", file=sys.stderr)
        return 2

    export = {"realm": args.realm, "rpc": args.rpc, "circleCount": count, "circles": circles}
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(export, fh, indent=2)
    print(f"\nWrote {len(circles)} circle(s) to {args.out}")
    print("\n--- Render() as served by gnoweb ---\n")
    print(render)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
