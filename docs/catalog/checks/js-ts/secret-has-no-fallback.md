<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# secret-has-no-fallback

`secret-has-no-fallback`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/secret-has-no-fallback.json)

A default secret is public in the source, and a deployment with a missing variable then runs with it and looks healthy.

The rule it holds: [secrets-stay-secret](../../rules/js-ts/secrets-stay-secret.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
process\.env\.\w*(?:SECRET|TOKEN|PASSWORD|PASSWD|API_KEY|PRIVATE_KEY|SERVICE_KEY|CREDENTIAL)\w*(?:\s*(?:\|\||\?\?)\s*process\.env\.\w+)*\s*(?:\|\||\?\?)\s*['\"`]
```

## Refused

```
const s = process.env.TOKEN_SECRET || process.env.OTHER_SECRET || 'dev-secret';
const k = process.env.WEBHOOK_SECRET ?? '';
```

## Passes

```
const s = requireEnv('TOKEN_SECRET');
```
