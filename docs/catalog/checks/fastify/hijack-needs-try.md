<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# hijack-needs-try

`hijack-needs-try`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/hijack-needs-try.json)

After reply.hijack() Fastify's error handler cannot answer; a throw leaves the socket open forever. Wrap what follows in try/catch that ends the raw response.

The rule it holds: [streams-and-hijacks](../../rules/fastify/streams-and-hijacks.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``, mode `needs`.

```
\.hijack\s*\(\s*\)
```

## Refused

```
reply.hijack();
const stop = await streamChanges(raw, session._id);
```

## Passes

```
reply.hijack();
try { await streamChanges(raw, session._id); } catch (err: unknown) { log.error({ err }, 'sse failed'); raw.end(); }
```
