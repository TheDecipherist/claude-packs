<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# secret-in-job-record

`secret-in-job-record`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/secret-in-job-record.json)

A job record is logged, listed and retained, so it carries a reference, never the secret.

The rule it holds: [credentials-handled-safely](../../rules/http-api/credentials-handled-safely.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags `i`.

```
\b(?:enqueue\w*|insertOne)\([^;]*?\b(?:key_pem|private_?key|password|secret_value)\b|\bconnection_string:\s*connStr\b
```

## Refused

```
await enqueueCommand(c, h, 'docker.secret-create', { data: Buffer.from(key_pem).toString('base64') }, who);
```

## Passes

```
await enqueueCommand(c, h, 'docker.secret-create', { secret_ref: refId }, who);
```
