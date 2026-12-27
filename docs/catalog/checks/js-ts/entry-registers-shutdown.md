<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# entry-registers-shutdown

`entry-registers-shutdown`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/entry-registers-shutdown.json)

An entry file that listens or connects must shut down on purpose: SIGTERM and SIGINT close the server then the database; uncaughtException and unhandledRejection do the same and exit non-zero. Missing any one of the four leaves the pool open on that path.

The rule it holds: [process-lifecycle](../../rules/js-ts/process-lifecycle.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``, mode `needs`.

```
\.listen\s*\(|\bcreateServer\s*\(|\bconnectGateway\s*\(|\bconnectDb\s*\(|\bmongoClient\s*\(\s*\)\s*\.connect
```

## Refused

```
const app = Fastify();
await app.listen({ port: env.PORT, host: '0.0.0.0' });
```

## Passes

```
import { installLifecycle } from './lifecycle.js';
installLifecycle(app);
await app.listen({ port: env.PORT, host: '0.0.0.0' });
```
