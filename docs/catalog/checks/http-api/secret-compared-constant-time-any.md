<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# secret-compared-constant-time-any

`secret-compared-constant-time-any`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/secret-compared-constant-time-any.json)

Timing leaks are the smaller half; a short code with no per-account attempt count falls to a loop.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\b\w*(?:[Ss]ecret|SECRET|[Tt]oken|TOKEN|SERVICE_KEY|[Ss]erviceKey|[Aa]piKey|verificationCode|authHeader|provided)\b\s*[!=]==?\s*(?!\s*(?:undefined|null|''|\"\"))[`\w]
```

## Refused

```
if (provided !== SERVICE_KEY) deny();
if (user.verificationCode !== code) deny();
```

## Passes

```
if (!safeEqual(provided, SERVICE_KEY)) deny();
```
