<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Explicit types on exports

`typed-exports`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/typed-exports.md)

The export is the contract. An inferred return type silently changes when the body changes, and that breaks callers in a different file.

Always do:
- Declare the parameter types and the return type of every exported function and public method: `export function formatUser(user: User): string`.
- Let TypeScript infer local variables inside a function.

Never do:
- Export a function whose parameters or return type are inferred.

## Check
Where the project has ESLint: `@typescript-eslint/explicit-module-boundary-types`.
