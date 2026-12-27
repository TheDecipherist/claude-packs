<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# stack-guard

`stack-guard`, a hook of the `full-stack` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/full-stack/hooks/stack-guard.mts)

stack-guard (PreToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): the full-stack configuration's stack is Fastify and Next.js, and Zod 4 (STEP 3 item 4). Refused, by every write route (lib/writes.mjs) and on an install command: - express or vite added to a package.json (dependencies of any kind) or installed (`npm i`, `pnpm add`, `yarn add`, `bun add`); - an import or require of express or vite (or one of their subpaths, @vitejs/*) added to a JS or TS file; - zod pinned below 4 in a package.json, or installed as zod@3. The API is Fastify (routes, inject() tests, its own plugins: @fastify/helmet, @fastify/rate-limit); the web app is Next.js, which builds itself. Another project's files are not judged. node stack-guard.mjs --selftest

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
