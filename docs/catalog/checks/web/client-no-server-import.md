<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# client-no-server-import

`client-no-server-import`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/client-no-server-import.json)

A value import from a server module in a 'use client' file pulls the gateway, env and secrets into the browser bundle. Pass data through props or a route handler; only `import type` is allowed.

The rule it holds: [client-boundaries](../../rules/web/client-boundaries.md).

It reads `**/*.tsx`, `**/*.ts`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`, `**/server/**`, `**/db/**`, `**/lib/db*`.

## The pattern

Flags `m`.

```
^\s*['"]use client['"][\s\S]*?^import\s+(?!type\b)[^;\n]*from\s+['"][^'"\n]*(?:/server/|\.server['"]|/db/|gateway)
```

## Refused

```
'use client';
import { getDb } from '../server/gateway';
```

## Passes

```
'use client';
import type { Session } from '../server/gateway';
import { Button } from '@/components/ui';
```
