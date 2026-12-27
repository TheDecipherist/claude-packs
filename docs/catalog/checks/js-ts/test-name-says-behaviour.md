<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# test-name-says-behaviour

`test-name-says-behaviour`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/test-name-says-behaviour.json)

A test named `works` says nothing when it fails. Name the behaviour.

The rule it holds: [test-names-describe-behavior](../../rules/js-ts/test-names-describe-behavior.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags `i`.

```
\b(?:it|test)\(\s*['"`](?:works?|test\s*\d*|should work|it works|basic|ok|todo)['"`]
```

## Refused

```
it('works', () => {});
```

## Passes

```
it('refuses an expired token', () => {});
```
