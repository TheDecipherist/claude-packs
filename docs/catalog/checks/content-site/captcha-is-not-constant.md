<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# captcha-is-not-constant

`captcha-is-not-constant`, a lesson check of the `content-site` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/content-site/checks/captcha-is-not-constant.json)

A constant captcha answer is passed by any script that has seen it once.

The rule it holds: [public-forms-are-defended](../../rules/content-site/public-forms-are-defended.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\b\w*CAPTCHA\w*ANSWER\w*\s*=\s*['\"`]|\b(?:captcha|challenge)\w*[Aa]nswer\s*=\s*['\"`]
```

## Refused

```
const CAPTCHA_ANSWER = 'K';
```

## Passes

```
const answer = await newChallenge(session);
```
