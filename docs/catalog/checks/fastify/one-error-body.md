<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# one-error-body

`one-error-body`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/one-error-body.json)

A route that builds its own 404/400 body diverges from the error handler's contract (here: an empty correlation_id). One notFound()/badRequest() builder, used everywhere.

The rule it holds: [security-one-switch](../../rules/fastify/security-one-switch.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/app.ts`, `**/errors.*`.

## The pattern

Flags ``.

```
code\s*:\s*['\"](?:NOT_FOUND|BAD_REQUEST|INTERNAL|UNAUTHORIZED|FORBIDDEN)['\"]
```

## Refused

```
return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'not found', correlation_id: '' } });
```

## Passes

```
return notFound(reply);
```
