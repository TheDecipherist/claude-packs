<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# wp-hero-not-lazy

`wp-hero-not-lazy`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/wp-hero-not-lazy.json)

loading="lazy" or fetchpriority="low" on the hero delays the very element LCP measures. Preload it and mark it fetchpriority="high".

The rule it holds: [web-performance](../../rules/web/web-performance.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`.

## The pattern

Flags `i`.

```
fetchpriority=.?low[^>]*hero|hero[^>]*loading=.?lazy
```

## Refused

```
<img class="hero" src="/hero.avif" loading="lazy">
```

## Passes

```
<img class="hero" src="/hero.avif" fetchpriority="high" width="1600" height="900" alt="…">
```
