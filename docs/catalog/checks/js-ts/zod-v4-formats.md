<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# zod-v4-formats

`zod-v4-formats`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/zod-v4-formats.json)

z.string().email()/.uuid()/.url()/.datetime()/.ip() are the deprecated Zod 3 spellings. Zod 4 has z.email(), z.uuid(), z.url(), z.iso.datetime(), z.ipv4().

The rule it holds: [schema-single-source-of-truth](../../rules/js-ts/schema-single-source-of-truth.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``.

```
\bz\.string\(\)\s*\.(email|uuid|url|datetime|date|time|ip|ipv4|ipv6|emoji|cuid|ulid|base64)\s*\(
```

## Refused

```
at: z.string().datetime(),
mail: z.string().email(),
```

## Passes

```
at: z.iso.datetime(),
mail: z.email(),
```
