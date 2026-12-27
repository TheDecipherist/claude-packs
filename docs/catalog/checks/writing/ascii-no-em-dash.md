<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ascii-no-em-dash

`ascii-no-em-dash`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/ascii-no-em-dash.json)

The cleanest AI tell there is: em dashes are in 0-0.5% of human posts and 97% of LLM-flagged ones. Use a comma, a parenthetical or a period. Smart quotes and the ellipsis character are not ASCII either.

The rule it holds: [ascii-no-em-dash](../../rules/writing/ascii-no-em-dash.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`.

## The pattern

Flags ``.

```
[\u2013\u2014\u2018\u2019\u201c\u201d\u2026]|\s--\s
```

## Refused

```
It works — most of the time.
It works -- most of the time.
```

## Passes

```
It works, most of the time.
Run `npm test -- a.test.mjs` and see [the docs](https://x.dev/a--b).

```sh
npm test -- a -- b
```
```
