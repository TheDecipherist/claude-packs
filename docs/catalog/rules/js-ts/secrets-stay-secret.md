<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A secret never reaches a log, a default or Math.random

`secrets-stay-secret`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/secrets-stay-secret.md)

Always do:
- Log what happened, never the body: name the fields you log.
- Make keys and codes with `crypto.randomBytes`.
- Fail at start-up when a secret is missing.

Never do:
- Log a request body, a password or a token.
- Give a secret a default value.
- Use `Math.random` for anything an attacker would like to guess.

## Check
`no-secret-in-log`, `secret-needs-crypto-random`, `secret-has-no-fallback`.
