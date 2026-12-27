<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-secret-in-log

`no-secret-in-log`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-secret-in-log.json)

Passwords in logs reach every log store, backup and support tool, and cannot be recalled.

The rule it holds: [secrets-stay-secret](../../rules/js-ts/secrets-stay-secret.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\b(?:console\.\w+|log(?:ger)?\.\w+)\([^\n]*(?:JSON\.stringify\(\s*(?:req\.body|request\.body|body|credentials|payload)\b|,\s*(?:req\.body|request\.body|body|credentials)\s*[,)]|\b(?:password|passwd|apiKey|api_key|secret|authHeader|authorization)\s*[,)])
```

## Refused

```
console.log('body', JSON.stringify(body));
logger.info('login', password);
```

## Passes

```
console.log('body keys', Object.keys(body).length);
logger.info({ userId }, 'login ok');
```
