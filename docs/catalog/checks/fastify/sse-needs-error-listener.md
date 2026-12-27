<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# sse-needs-error-listener

`sse-needs-error-listener`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/sse-needs-error-listener.json)

A keepalive write on an errored socket emits 'error' on the ServerResponse; with no listener that is an uncaught exception. Register raw.on('error', stop) before the first write.

The rule it holds: [streams-and-hijacks](../../rules/fastify/streams-and-hijacks.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``, mode `needs`.

```
text/event-stream
```

## Refused

```
raw.writeHead(200, { 'content-type': 'text/event-stream' });
raw.on('close', stop);
```

## Passes

```
raw.writeHead(200, { 'content-type': 'text/event-stream' });
raw.on('error', stop);
raw.on('close', stop);
```
