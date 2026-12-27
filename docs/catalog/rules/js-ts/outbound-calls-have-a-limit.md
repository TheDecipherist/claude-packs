<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every outbound call has a deadline, and a server stops cleanly

`outbound-calls-have-a-limit`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/outbound-calls-have-a-limit.md)

Always do:
- Pass `signal: AbortSignal.timeout(ms)` to `fetch`, and a timeout to every client.
- Give the work the deadline, so it stops when the wait does.
- Await `server.close()` before exit.

Never do:
- Use `Promise.race` as a timeout: it ends the wait, not the work.

## Check
`fetch-needs-timeout`, `race-leaves-work-running`, `server-close-awaited`.
