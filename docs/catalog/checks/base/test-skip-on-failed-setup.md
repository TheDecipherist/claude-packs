<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# test-skip-on-failed-setup

`test-skip-on-failed-setup`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/test-skip-on-failed-setup.json)

A skip that hides a failed setup reports green on a broken product.

The rule it holds: [a-control-is-seen-to-fire](../../rules/base/a-control-is-seen-to-fire.md).

It reads `**/tests/**/*.ts`, `**/test/**/*.ts`, `**/e2e/**/*.ts`, `**/*.spec.ts`, leaving out `**/node_modules/**`.

## The pattern

Flags ``.

```
test\.skip\(\s*!(?![A-Z_]+\b)\w+
```

## Refused

```
test.skip(!wsId, 'No WS created');
```

## Passes

```
expect(wsId).toBeTruthy();
```
