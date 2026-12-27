<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# test-imports-the-source

`test-imports-the-source`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/test-imports-the-source.json)

A green test that holds its own copy of the logic is worse than no test, because it says the code is proven.

The rule it holds: [tests-can-fail](../../rules/js-ts/tests-can-fail.md).

It reads `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags `m`, mode `needs`.

```
\b(?:describe|it|test)\(
```

## Refused

```
describe('x', () => { function copy() {} it('y', () => {}); });
```

## Passes

```
import { f } from '../src/f';
describe('x', () => {});
```
