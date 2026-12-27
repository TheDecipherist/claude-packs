<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# secrets-guard

`secrets-guard`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/secrets-guard.mts)

Refuses a secret in code, or a secret file in git

secrets-guard (PreToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): a secret never lands in git (KWB-33; STEP 3: ".env never committed"). Refused, by every write route (lib/writes.mts) and on `git add`: 1. staging a secret file: `git add` (with -f too) of a .env (.env.example, .sample, .template and .dist are fine), a key file (*.pem, *.key, *.p12, *.pfx, *.jks, *.keystore, id_rsa and its kin) or credentials.json; and `git add -A` / `.` / `--all` / a folder while such a file in the checkout is not ignored; 2. a write that ADDS a literal secret to any file but an ignored .env: a GitHub, Anthropic, OpenAI, AWS, Slack or Stripe key, a private key block, a connection string carrying its password (a ${VAR} or $VAR in its place is fine); 3. writing a .env that git does not ignore (add `.env` to .gitignore first). A token is named on the command that uses it ($PERSONAL_GITHUB_TOKEN), never written. Another project's files are not judged. node secrets-guard.mjs --selftest A judge on the hook contract (typescript order W4). The CLI's scan reads SECRETS and isSecretFile from here (re-exported; the file-name test lives with the patterns, lib/secret-patterns.mts).

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
