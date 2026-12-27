<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# prodbuild-no-cdn-runtime-deps

`prodbuild-no-cdn-runtime-deps`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/prodbuild-no-cdn-runtime-deps.json)

A CDN script bypasses the bundler (no tree shaking, no dedup) and adds an origin. Bundle it or vendor the file.

The rule it holds: [production-build](../../rules/web/production-build.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``.

```
(?:src|href)=[\"']https?://(?:unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)
```

## Refused

```
<script src="https://unpkg.com/htmx.org@2.0.4"></script>
```

## Passes

```
import 'htmx.org';
```
