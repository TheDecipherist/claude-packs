<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# password-needs-slow-hash

`password-needs-slow-hash`, a lesson check of the `fastify` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/fastify/checks/password-needs-slow-hash.json)

A fast digest (md5, sha1, sha256) of a password falls to offline brute force at billions of guesses per second. argon2id or bcrypt (cost >= 12) with the library's own salt.

The rule it holds: [credentials-and-input](../../rules/fastify/credentials-and-input.md).

It reads `**/auth/**`, `**/handlers/**`, `**/users*`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags `i`.

```
createHash\s*\(\s*['\"](?:md5|sha1|sha256|sha512)['\"]\s*\)[^;\n]*(?:password|passwd|pwd)|(?:password|passwd)[^;\n]*createHash\s*\(\s*['\"](?:md5|sha1|sha256|sha512)['\"]
```

## Refused

```
const hash = createHash('sha256').update(password + salt).digest('hex');
```

## Passes

```
const hash = await argon2.hash(password, { type: argon2.argon2id });
```
