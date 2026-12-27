<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# prodbuild-no-dev-flags

`prodbuild-no-dev-flags`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/prodbuild-no-dev-flags.json)

A shipped bundler config with minify off, development mode or browser source maps on un-optimises the production build.

The rule it holds: [production-build](../../rules/web/production-build.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``.

```
\bminify\s*:\s*false|\bswcMinify\s*:\s*false|\bmode\s*:\s*['\"]development['\"]|\bproductionBrowserSourceMaps\s*:\s*true|['\"]style-loader['\"]
```

## Refused

```
export default { productionBrowserSourceMaps: true };
```

## Passes

```
export default { reactStrictMode: true };
```
