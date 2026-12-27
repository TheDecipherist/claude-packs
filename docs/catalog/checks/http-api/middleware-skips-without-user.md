<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# middleware-skips-without-user

`middleware-skips-without-user`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/middleware-skips-without-user.json)

A middleware that passes when there is no user fails open, and a control nobody has seen fire is worse than none.

The rule it holds: [routes-scope-to-the-caller](../../rules/http-api/routes-scope-to-the-caller.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
if\s*\(\s*!req\.user\s*\)\s*\{\s*next\(\)
```

## Refused

```
if (!req.user) {
  next();
  return;
}
```

## Passes

```
if (!req.user) {
  res.status(401).json(body);
  return;
}
```
