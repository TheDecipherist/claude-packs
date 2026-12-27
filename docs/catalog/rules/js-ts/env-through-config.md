<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Environment variables only through one validated config

`env-through-config`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/env-through-config.md)

A missing or malformed variable crashes the boot with a clear message, instead of failing later at the first request.

Always do:
- Read `process.env` in exactly one file, `src/config.ts`.
- Parse it there with Zod at startup, and export a typed, frozen `config` (`Object.freeze(Env.parse(process.env))`). Everything else imports `config`.

Never do:
- Hardcode a secret, key, token or connection string in source, even "temporarily".
- Read `process.env.X` inline in any other file.

## Check
`process-env-only-in-config` and `localhost-default-in-server` refuse an edit that adds the fault. Where the project has ESLint: `n/no-process-env` on, off for `src/config.ts` alone. Secrets: `gitleaks git --pre-commit --staged` in the pre-commit hook.
