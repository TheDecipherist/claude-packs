<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# One pool per process, in one place

`postgres-one-pool-per-process`, a rule of the `postgres` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/postgres/rules/postgres-one-pool-per-process.md)

Always do:
- Make one pool per process, in one module, and hand it to everything that needs it.
- Size it so every process together stays under `max_connections`, with room for a migration.
- Give back every client you take, on every path.
- Keep a transaction short, and do no network call inside one.

Never do:
- Open a connection per request.
- Use session state (`SET`, `LISTEN`, session advisory locks, `PREPARE`) through PgBouncer in transaction mode.
