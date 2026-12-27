<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pg-bind-values

`pg-bind-values`, a lesson check of the `postgres` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/postgres/checks/pg-bind-values.json)

A value in the SQL text is an injection. Bind it as a parameter: $1, %s, or the driver's own tagged form.

The rule it holds: [postgres-values-are-bound](../../rules/postgres/postgres-values-are-bound.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.py`, `**/*.go`, `**/*.rs`, leaving out `**/node_modules/**`, `**/vendor/**`, `**/target/**`, `**/dist/**`, `**/tests/**`, `**/test/**`, `**/__tests__/**`, `**/migrations/**`, `**/*.test.*`, `**/*.spec.*`, `**/*_test.go`, `**/*_test.py`, `**/test_*.py`.

## The pattern

Flags `im`.

```
^(?![ \t]*(?://|#))(?![^\n]*pg: allow)[^\n]*?(?:(?<!\bsql|\bSQL|\$queryRaw|\$executeRaw|\braw|sql<[^`\n]{0,60}>)`\s*(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b[^`]*?(?:'%?\$\{|(?:=|<|>|LIKE|ILIKE)\s*\$\{|\bIN\s*\(\s*\$\{(?!\w*(?:placeholder|param)))|\bf(?:"""|\'\'\'|"|\')\s*(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b[^\n]*?(?:'%?\{|(?:=|<|>|LIKE|ILIKE)\s*\{|\bIN\s*\(\s*\{(?!\w*(?:placeholder|param)))|Sprintf\(\s*["`]\s*(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b[^\n]*?(?:'%?%[sv]|(?:=|<|>|LIKE|ILIKE)\s*%[sv])|format!\(\s*r?#*"\s*(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b[^\n]*?(?:'%?\{|(?:=|<|>|LIKE|ILIKE)\s*\{|\bIN\s*\(\s*\{(?!\w*(?:placeholder|param))))
```

## Refused

```
await db.query(`SELECT * FROM users WHERE email = '${email}'`);
```

## Passes

```
await pool.query("SELECT * FROM users WHERE email = $1", [email]);
```
