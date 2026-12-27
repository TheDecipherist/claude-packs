<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-express-no-vite

`no-express-no-vite`, a lesson check of the `full-stack` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/full-stack/checks/no-express-no-vite.json)

The stack is Fastify and Next.js. Express and Vite are never imported, depended on or mentioned; a 'ported from Express' comment is how the next Express import gets in.

The rule it holds: [stack-is-fastify-and-nextjs](../../rules/full-stack/stack-is-fastify-and-nextjs.md).

It reads `**/package.json`, leaving out `**/node_modules/**`, `**/dist/**`, `.claude/**`, `**/.claude/**`, `**/*.md`.

## The pattern

Flags `i`.

```
['"](express|vite)['"]\s*:|from\s*['"](express|vite)['"]|require\(\s*['"](express|vite)['"]\s*\)
```

## Refused

```
import express from 'express';
// same as express trust proxy 1
```

## Passes

```
import Fastify from 'fastify';
app.register(helmet);
"vitest": "3.0.0"
The express lane is closed.
```
