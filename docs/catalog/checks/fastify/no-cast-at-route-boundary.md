<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-cast-at-route-boundary

`no-cast-at-route-boundary`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/no-cast-at-route-boundary.json)

`req.body as {…}` and String(body.x) are not validation: a missing or malformed field reaches the handler as undefined or 'undefined'. safeParse with the entity schema, 400 on failure.

The rule it holds: [trust-config-not-headers](../../rules/fastify/trust-config-not-headers.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\b(?:req|request)\.(?:body|query|params)\s+as\b|\b(?:String|Number|Boolean)\(\s*(?:req|request)?\.?(?:body|query|params)\b[\w.]*\s*[)?]
```

## Refused

```
const body = req.body as { name: string };
const page = Number(query.page);
```

## Passes

```
const parsed = LoginInput.safeParse(req.body);
if (!parsed.success) return reply.code(400).send(badRequest(parsed.error));
```
