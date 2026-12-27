<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A failed request says so, and a slow response never overwrites a newer one

`react-state-and-effects`, a rule of the `react` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/react/rules/react-state-and-effects.md)

Always do:
- Give every request three states on screen: loading, failed, done.
- Cancel an effect's request in its cleanup with `AbortController`, or ignore a stale response by id.
- Derive a value during render when it comes from props or state.
- Use a data library's cache where the project has one, not a `useEffect` per fetch.

Never do:
- Catch a failed request and render nothing.
- Copy props into state with an effect.
- Branch on `res.ok` with no `else`.

## Check
`ui-failed-fetch-says-so`, `ui-ok-branch-has-an-else`, `effect-not-for-derived-state`.
