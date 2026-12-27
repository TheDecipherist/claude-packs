<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# db-wipe-guard

`db-wipe-guard`, a hook of the `postgres` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/postgres/hooks/db-wipe-guard.mts)

db-wipe-guard (PreToolUse, Bash): a command that wipes a database runs only against a database this machine holds. Two public reports of an agent running a forced reset against a live database lost 60 and 87 tables; in the second, .env pointed at production. A reset is ordinary work on a local database, so the guard judges the target, in this order: the host named in the command, then DATABASE_URL or POSTGRES_URL in the checkout's .env files. A target it cannot find is refused, because a guard that cannot judge must not pass a wipe: name a local host in the command and it can. Only the host is read and shown, never a password. `--selftest` proves it.

## When it runs

- PreToolUse, on `Bash`
