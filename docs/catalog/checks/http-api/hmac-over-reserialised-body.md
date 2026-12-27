<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# hmac-over-reserialised-body

`hmac-over-reserialised-body`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/hmac-over-reserialised-body.json)

A signature covers bytes, and JSON.stringify of the parsed body is not those bytes.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
(?:[Hh]mac|[Ss]ignature)[\s\S]{0,200}JSON\.stringify\(\s*req(?:uest)?\.body\s*\)|JSON\.stringify\(\s*req(?:uest)?\.body\s*\)[\s\S]{0,200}(?:[Hh]mac|[Ss]ignature)
```

## Refused

```
const rawBody = JSON.stringify(req.body);
const sig = createHmac('sha256', key).update(rawBody).digest('hex');
```

## Passes

```
const sig = createHmac('sha256', key).update(req.rawBody).digest('hex');
```
