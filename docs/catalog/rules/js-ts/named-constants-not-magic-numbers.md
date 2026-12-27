<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Named constants, not magic numbers

`named-constants-not-magic-numbers`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/named-constants-not-magic-numbers.md)

A bare number hides what it means and in which unit.

Always do:
- Give any number with meaning (a timeout, limit, threshold, retry count, status code) a named constant that says what it is and its unit: `const RETRY_DELAY_MS = 30_000;`.

Never do:
- Write such a number inline: `setTimeout(retry, 30000)`, `if (items.length > 100)`.

## Check
Where the project has ESLint: `@typescript-eslint/no-magic-numbers`, ignoring -1, 0, 1 and 2, array indexes, enums, numeric literal types, readonly class properties and type indexes, off in test files; turn the core `no-magic-numbers` off when it is on.
