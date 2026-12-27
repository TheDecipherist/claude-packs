<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# process-env-only-in-config

`process-env-only-in-config`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/process-env-only-in-config.json)

process.env read outside the config module is a setting the Zod env schema never sees: a typo is discovered at runtime, not at startup. new Anthropic() with no key does the same silently.

The rule it holds: [env-through-config](../../rules/js-ts/env-through-config.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/env.*`, `**/config.*`, `**/config/**`, `**/*.config.*`, `**/scripts/**`, `**/bin/**`, `**/hooks/**`.

## The pattern

Flags ``.

```
\bprocess\.env\b|\bnew\s+(Anthropic|OpenAI)\s*\(\s*\)
```

## Refused

```
const key = process.env.ANTHROPIC_API_KEY;
const client = new Anthropic();
```

## Passes

```
import { env } from '../env.js';
const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
```
