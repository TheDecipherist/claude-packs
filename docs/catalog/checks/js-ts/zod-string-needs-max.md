<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# zod-string-needs-max

`zod-string-needs-max`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/zod-string-needs-max.json)

An unbounded z.string() accepts a 16 MB value into the document and the $jsonSchema derived from it has no maxLength either. Every string carries .max().

The rule it holds: [schema-single-source-of-truth](../../rules/js-ts/schema-single-source-of-truth.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
(?<!\bz\.record\(\s*)(?<!\w_id:\s{0,4})(?<!\b_id:\s{0,4})\bz\.string\(\)(?:\.(?!(?:max|length|regex|uuid|datetime|email|url|ip|enum)\b)\w+\([^()]*\))*\s*[,)\]}]
```

## Refused

```
cwd: z.string().min(1),
host: z.string(),
```

## Passes

```
cwd: z.string().min(1).max(4096),
host: z.string().max(253),
hex: z.string().regex(HEX),
_id: z.string(),
session_id: z.string(),
facts: z.record(z.string(), z.unknown()),
```
