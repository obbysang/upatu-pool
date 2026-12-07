# Contributing

## Local development

- **Realm (Gno):** inside WSL Ubuntu — `cd realm && gno fmt ./... && gno lint ./... && gno test ./...`
- **Local chain:** `bash scripts/dev.sh` → gnoweb at http://localhost:8888
- **Frontend:** `cd apps/web && npm install && npm run build` (or `npm run dev`)
- **Indexer:** `python tools/indexer.py` (needs a deployed realm; errors cleanly until then)

## Rules

- **Never commit secrets.** No mnemonics, private keys, passwords, or `.env` files.
  Key passwords come from your shell environment (`UPATU_TESTNET_PW`), never from code.
- The browser demo ledger (`apps/web/src/lib/pool.ts`) is a labelled sandbox mirror —
  the realm in `realm/` is the source of truth. Keep them in sync when realm logic changes.
- Keep commits small and descriptive. Run `gno test`, `gno lint`, and the frontend
  build before pushing.

Planning/audit artifacts live in `docs/dev/` (not part of the product surface).
