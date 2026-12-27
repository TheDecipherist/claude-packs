<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-inline-client-script

`no-inline-client-script`, a lesson check of the `html-ui` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/html-ui/checks/no-inline-client-script.json)

Browser JavaScript inside a .ts template string is untyped, unlinted and untested, and every edit risks the CSP nonce. Serve a static client file.

The rule it holds: [server-html-escapes-everything](../../rules/html-ui/server-html-escapes-everything.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/test/**`.

## The pattern

Flags ``.

```
<script\b(?![^>]*\b(?:src=|type=["']application/(?:ld\+)?json))[^>]*>[\s\S]{300,}?</script>
```

## Refused

```
<script>a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()x<y;a()</script>
```

## Passes

```
<script src="/app.js" nonce="${nonce}"></script>
<script>boot();</script>
```
