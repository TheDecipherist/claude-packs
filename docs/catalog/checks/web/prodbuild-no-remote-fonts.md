<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# prodbuild-no-remote-fonts

`prodbuild-no-remote-fonts`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/prodbuild-no-remote-fonts.json)

A third-party font host is an extra DNS + TLS round trip on the critical path, a privacy leak and an availability dependency. Self-host: next/font or @fontsource, woff2, font-display: swap.

The rule it holds: [production-build](../../rules/web/production-build.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``.

```
fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|use\.fontawesome\.com|fonts\.bunny\.net
```

## Refused

```
<link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet">
```

## Passes

```
import { Inter } from 'next/font/google';
```
