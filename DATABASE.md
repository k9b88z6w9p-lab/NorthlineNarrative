# Saving and the database

## On your computer
`bun install`, `bun run build`, `bun run start`, then open http://localhost:3000.
With no `DATABASE_URL`, data is saved in the `.data/` folder.

## Online
1. Create a Postgres database at Neon (or use the one co.new created).
2. Save its connection string as the `DATABASE_URL` secret. Never commit or share it.
3. Run `bun run migrate` once, and again whenever `db/migrations/` changes,
   before publishing. `go-live.sh` does not run it for you.

If your live database already has tables named `workspaces` or `obligations`,
stop and compare them with `db/migrations/0001_init.sql` first.

## Limits
- A workspace belongs to one browser (a cookie). Clearing cookies loses access.
- No sign-in, payments or reminders yet. Do not store sensitive client data.
