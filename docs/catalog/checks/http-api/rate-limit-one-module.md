<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rate-limit-one-module

`rate-limit-one-module`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/rate-limit-one-module.json)

Per-process limits multiply by replica count and vanish on restart, and six copies means six places to fix.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\b(?:rateLimit\w*|rateStore)\s*(?::[^=\n]+)?=\s*new Map\b
```

## Refused

```
const rateStore = new Map();
```

## Passes

```
import { rateLimit } from './rate-limit';
```
