<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# json-only-through-helper

`json-only-through-helper`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/json-only-through-helper.json)

JSON.stringify throws on circular references, BigInt and throwing toJSON, and turns Error into {}; JSON.parse throws on any bad input. One helper (lib/json.ts: toJson / parseJson) handles all of it once; a logger uses pino. A raw call is a crash waiting for the one value that triggers it.

The rule it holds: [json-only-through-one-helper](../../rules/js-ts/json-only-through-one-helper.md).

, leaving out `**/lib/json.*`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/*.test.*`, `**/*.spec.*`, `**/tests/**`, `**/test/**`, `**/*.config.*`, `.claude/**`, `**/.claude/**`, `**/scripts/**`, `**/hooks/**`.

## The pattern

Flags ``.

```
\bJSON\s*\.\s*parse\s*\(|\bJSON\s*\.\s*stringify\s*\((?!\s*\{)
```

## Refused

```
const data = JSON.parse(raw);
const text = JSON.stringify(row);
```

## Passes

```
import { toJson, parseJson } from '../lib/json';
request.log.warn({ jobId, err }, 'job retry');
const body = toJson(payload);
const cfg = parseJson(text, ConfigSchema);
// JSON.stringify is only called in lib/json.ts
const s = 'JSON.parse(x) in a string is not a call';
```
