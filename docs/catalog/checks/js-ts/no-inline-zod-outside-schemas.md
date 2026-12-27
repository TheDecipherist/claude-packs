<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-inline-zod-outside-schemas

`no-inline-zod-outside-schemas`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-inline-zod-outside-schemas.json)

A z.object() in a route, handler, adapter or service is the per-layer copy that drifts, one commit before the second copy appears. Declare it in the schemas module and import it.

The rule it holds: [schema-single-source-of-truth](../../rules/js-ts/schema-single-source-of-truth.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/schemas/**`, `**/schema/**`, `**/*.schema.*`.

## The pattern

Flags ``.

```
\bz\.object\s*\(
```

## Refused

```
const Body = z.object({ name: z.string().max(80) });
```

## Passes

```
import { CreateSessionInput } from '../schemas/index.js';
```
