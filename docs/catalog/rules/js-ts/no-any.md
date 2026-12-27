<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# No `any`

`no-any`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/no-any.md)

`any` switches the compiler off for everything it touches.

Always do:
- Use `unknown` for data not yet controlled, then narrow it (a Zod parse, `instanceof`, a type guard).
- Use a generic when the type depends on the caller.
- For a third-party type gap, wrap the untyped call once in a typed adapter, put the single `any` there, and give the reason in an eslint-disable comment.

Never do:
- Type anything as `any`: `: any`, `as any`, `<any>`, `any[]`, `Record<…, any>`.

## Example
```ts
function handle(data: unknown) {
  const { id } = IdSchema.parse(data);
  return id;
}
```

## Check
`no-any` refuses new `any` in TypeScript at edit time (tests and `.d.ts` excepted). Where the project has ESLint: `@typescript-eslint/no-explicit-any`, `no-unsafe-assignment` and `no-unsafe-member-access`.
