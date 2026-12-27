<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# model-id-from-config

`model-id-from-config`, a lesson check of the `ai` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ai/checks/model-id-from-config.json)

A model id, max_tokens or beta flag as a literal at the call site is a setting nobody can change without a deploy. They live in one MODELS table in config.

The rule it holds: [ai-input-sha-boundary](../../rules/ai/ai-input-sha-boundary.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/config.*`, `**/config/**`, `**/env.*`, `**/models.*`.

## The pattern

Flags ``.

```
['\"](?:claude|gpt|o[134]|gemini)-[a-z0-9.-]+['\"]
```

## Refused

```
const MODEL = 'claude-opus-5-5';
model: 'claude-opus-5-5',
```

## Passes

```
import { MODELS } from '../config.js';
model: MODELS.critic.id,
```
