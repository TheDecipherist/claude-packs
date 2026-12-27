<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# tsconfig-flags

`tsconfig-flags`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/tsconfig-flags.json)

strict, noUncheckedIndexedAccess and verbatimModuleSyntax are the three flags that cost hours when turned on late and nothing when turned on first. A tsconfig that carries compilerOptions carries all three.

The rule it holds: [tsconfig-strict](../../rules/js-ts/tsconfig-strict.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags ``, mode `needs`.

```
^(?![\s\S]*\"extends\")[\s\S]*\"compilerOptions\"
```

## Refused

```
{ "compilerOptions": { "strict": true, "target": "ES2023" } }
```

## Passes

```
{ "compilerOptions": { "strict": true, "noUncheckedIndexedAccess": true, "verbatimModuleSyntax": true, "target": "ES2023" } }
{ "extends": "./tsconfig.base.json", "include": ["src"] }
```
