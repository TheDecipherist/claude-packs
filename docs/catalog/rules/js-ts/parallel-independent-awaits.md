<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Independent async work runs in parallel

`parallel-independent-awaits`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/parallel-independent-awaits.md)

Awaits that do not depend on each other cost a round trip each when run in sequence.

Always do:
- Start awaits that do not depend on each other together with `Promise.all`, or `Promise.allSettled` when partial failure is acceptable: `const [user, orders] = await Promise.all([getUser(id), getOrders(id)])`.
- Use a bounded-concurrency helper on purpose where order matters or a rate limit applies, and say so in a comment.
- Use one `bulkWrite` for many MongoDB writes.

Never do:
- `await` inside a loop over independent items.
- Run N parallel `insertOne` calls where one `bulkWrite` would do.

## Check
Where the project has ESLint: `no-await-in-loop`.
