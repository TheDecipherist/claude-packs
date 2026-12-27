<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# secrets-compared-constant-time

`secrets-compared-constant-time`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/secrets-compared-constant-time.json)

=== on a token or secret leaks its length and prefix through timing. crypto.timingSafeEqual (or the hash library's verify for passwords).

The rule it holds: [credentials-and-input](../../rules/fastify/credentials-and-input.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\b(?:token|secret|signature|apiKey|api_key|bearer|otp)\b\s*[!=]==?\s*(?!\s*(?:undefined|null|''|\"\"|``))[\w'\"`]
```

## Refused

```
if (token === expected) return next();
```

## Passes

```
if (timingSafeEqual(Buffer.from(token), Buffer.from(expected))) return next();
if (token === undefined) return reply.code(401).send(unauthorized);
```
