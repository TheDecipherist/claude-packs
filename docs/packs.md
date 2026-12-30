# Packs, configurations and presets

Part of the [claude-packs README](../README.md).

## Packs

`list` shows every pack and preset, with its version and author. `base`, `writing` and `hook-proof` come with every configuration.

<!-- generated:packs:start -->
| Pack | For | Rules | Checks | Hooks | Skills |
|---|---|---|---|---|---|
| `admiral` | Driving a Claude Code session on another machine through AdmiralMCP: the channel set up and proved, one instruction per message, its events read as data, both sessions kept in step. | 0 | 0 | 0 | 1 |
| `ai` | Code that calls a model: SHA-256 boundaries on untrusted input, explicit keys, model ids from config. | 2 | 4 | 0 | 0 |
| `audio-core` | Any JUCE synth or effect: realtime safety, DSP quality, state, parameters, performance. | 88 | 13 | 11 | 16 |
| `base` | Universal engineering every configuration gets: the git laws, the line limit, the folder and placement laws, the shape law (shape-law, brief-guard, making, making-check), once-only, lesson checks, secrets-guard and the untrusted-content boundary. | 42 | 11 | 48 | 22 |
| `ci` | CI: every language in the repo is built and tested, actions and tools are pinned, and permissions are stated. | 2 | 2 | 0 | 0 |
| `content-site` | Sites that publish: blogs, docs and marketing pages. | 4 | 3 | 0 | 1 |
| `cpp` | Any C++ project: what is repeated becomes a template, in the forms C++ has for it (a factory, a shared header, a table and a loop, a class template), gates and probes share one reader, and the library does the finding. | 14 | 14 | 1 | 2 |
| `docker` | Dockerfiles, Compose and Swarm: exec form, init, non-root, pinned bases, healthchecks, secrets, swarm-safe compose. | 5 | 25 | 0 | 1 |
| `dynamic-data` | Systems driven by definitions: a CMS, an admin generator, a low-code platform. | 10 | 9 | 0 | 1 |
| `fastify` | Fastify servers: security always on, trust config not headers, Zod at every route, streams and hijacks handled. | 6 | 15 | 0 | 0 |
| `full-stack` | The full-stack configuration's stack choice: Fastify and Next.js only (stack-guard). | 1 | 1 | 1 | 0 |
| `go` | Go: errors are handled, wrapped and never discarded on a state change, and context goes first. | 1 | 2 | 0 | 0 |
| `gpu-painter` | GPU-drawn UI on Dawn (Metal on Mac, Direct3D 12 on Windows), drawn natively: no OpenGL, no browser. | 15 | 6 | 1 | 6 |
| `hook-proof` | A hook that should refuse does refuse: exit 2 is the only block, a crash or a swallowed exit lets the call through, and nothing is proved until it is seen red. | 1 | 5 | 0 | 1 |
| `host-agent` | Software that runs as root on machines it does not own: updates are verified, secrets stay off the command line, system files are replaced atomically, and generated config is escaped. | 1 | 7 | 0 | 0 |
| `html-ui` | Server-rendered HTML (template strings, views): every value escaped, no inline style or script, safe links. | 2 | 5 | 0 | 0 |
| `http-api` | Any HTTP server, in any framework: every route ties a record to its caller, guards fail closed, input is validated, secrets are compared and stored safely, and what a route returns gives nothing away. | 9 | 31 | 0 | 2 |
| `instrument-shell` | Instruments: quiet states explain themselves, sessions stay loadable, a collapsed panel keeps every route, and what is painted is what is hit. | 15 | 1 | 0 | 4 |
| `js-ts` | JavaScript and TypeScript: strict types, no any, errors never swallowed, every promise handled, process lifecycle, schemas as the one source of truth, JSON only through one helper. | 28 | 36 | 0 | 0 |
| `midi` | MIDI that is right on the wire and in the audio: clock is a pulse stream, sync is a mode, and a program can be several sysex records that round-trip byte for byte. | 7 | 9 | 0 | 5 |
| `mongo` | MongoDB with the native driver: one client, one gateway, aggregation reads, bulkWrite writes, safe deletes. | 6 | 18 | 0 | 0 |
| `multi-tenant` | One system, many customers: no role crosses a tenant, every query carries the tenant key, and isolation is proved with a second tenant. | 1 | 2 | 0 | 1 |
| `nginx` | NGINX in front of containers: Docker DNS resolver, keepalive, stdout logs, headers with always, CSP, ModSecurity/CRS tuning. | 2 | 7 | 0 | 1 |
| `postgres` | PostgreSQL: migrations that never stop traffic, values always bound, types that say what they hold, and no database wiped by mistake. | 5 | 10 | 1 | 1 |
| `python` | Python projects: what is repeated becomes a template in the forms Python has for it, errors are handled where they can be, resources are closed, subprocess and network calls are safe. | 1 | 11 | 0 | 1 |
| `react` | React: a failed request says so, a slow response never overwrites a newer one, effects are not used for derived state, and controls have names. | 2 | 6 | 0 | 0 |
| `reverse-engineering` | Rebuilding a machine from its firmware, manuals and sound banks: two sources before naming anything, every law carries its source, a negative names what was scanned, every term of a sum is accounted for, and firmware stays out of git. | 16 | 5 | 3 | 43 |
| `rust` | Rust: errors returned, unsafe proved, async never blocks, clippy as the gate. | 5 | 9 | 0 | 3 |
| `shell` | Shell scripts: strict mode, quoted arguments, shared functions in one sourced file, tables and loops, and programs kept out of heredocs. | 2 | 9 | 0 | 1 |
| `shell-hooks` | Shell and Node hooks for Claude Code: portable, anchored, quoted, one prelude, JSON by a tool. | 1 | 4 | 0 | 0 |
| `sound-design` | Sound that is proved by measuring audio: algorithms are data, neutral is exact, the meter is suspected before the engine, and tests sit off the easy point. | 18 | 8 | 0 | 21 |
| `stellix` | Stellix spec laws: the world, determinism, generated reset, no shipped images. | 5 | 5 | 1 | 0 |
| `stored-text` | Text from a database reaches the page through one renderer: line endings normalised, markdown parsed, code highlighted, HTML sanitized. | 1 | 4 | 0 | 1 |
| `synth-creator` | The synth-creator configuration's own laws, installed with it and never by another: the build queue (build-guard), the time watch, the spec lock, frozen fixes, read-only vendored code and copy trees, staging by name, the session watches (idle-wake, user-asks, build-sweep), and the rules and skill a synth build lives by. | 11 | 3 | 12 | 4 |
| `tui` | Terminal UIs (Ink + React or raw-mode Node): alternate screen, resize ordering, width as state, raw mode restored on every exit. | 1 | 5 | 0 | 1 |
| `ui-craft` | Application and page design in any web stack: forms, motion, states, navigation, touch, copy, type and space, the look of generated UI, and a rendered-page gate. | 16 | 24 | 0 | 9 |
| `web` | Web UI (Next.js, HTML, CSS, Tailwind 4): accessibility, one primitives module, styles in stylesheets, performance, production build, client boundaries. | 8 | 22 | 0 | 5 |
| `websocket` | WebSocket services: identity comes from the connection, each message is authorised, and a connection map survives a reconnect. | 1 | 3 | 0 | 0 |
| `writing` | Text that goes public reads like a person wrote it: cadence, voice, stance for replies, structure for posts. | 9 | 11 | 0 | 10 |
| `zod` | Zod 4 schemas written once, in one folder, and imported everywhere (schemas-only), with the environment shaped in one env.ts. | 2 | 0 | 1 | 0 |
<!-- generated:packs:end -->

## APIs are versioned, in any framework

`http-api` holds every route under `/api/v<N>/`: `api-path-versioned` reads mounts and routes in any framework, `next-api-route-versioned` reads Next.js route files, and `client-calls-a-version` reads the calls. `apis-are-versioned` says what a version promises: a published version only grows, and a breaking change is a new one with the old kept working behind `Deprecation` and `Sunset` headers. `change-an-api` walks a change. `/health`, auth callbacks and webhooks are left out, since the platform or the provider owns those paths.

## Configurations

A project is one configuration: a kind of project, as data in `configurations/<name>/config.json`. It holds its packs (`always` and `default`; what else you can choose comes from each pack's `fits`), the folder template `init` creates, what doctor counts as source, and the house rules of its CLAUDE.md block. `.claude/layout.json` `"configuration"` names the project's. With none named, the install takes the configuration that has a chosen pack by default.

<!-- generated:configurations:start -->
| Configuration | For | `init` adds by default |
|---|---|---|
| `base` | Universal engineering only: the git laws, the line limit, the folder and placement laws, the shape law, once-only, making, secrets and the untrusted-content boundary. | nothing |
| `cpp` | Any C++ project that is not a synth: universal engineering and the cpp pack, with what is repeated made one template. | `cpp` |
| `full-stack` | A web service: a Fastify API and a Next.js web app in one repo, Zod 4 schemas in one shared folder, one database gateway, one error contract. | `js-ts`, `stored-text`, `ui-craft` |
| `go` | Go projects: universal engineering and the go pack. | `go` |
| `node` | A Node.js or TypeScript service, web app, CLI, library, MCP server or edge proxy: base, plus the packs its stack needs (js-ts, mongo, fastify, ai, docker, shell-hooks, html-ui, web, tui, nginx). | `js-ts` |
| `python` | Python projects: universal engineering and the python pack. | `python` |
| `rust` | Rust projects: universal engineering and the rust pack. | `rust` |
| `synth-creator` | JUCE synths and effects units: realtime audio, the sound engines, the Dawn GPU painter, Stellix. | `cpp`, `audio-core` |
<!-- generated:configurations:end -->

```
npx --no-install @thedecipherist/claude-packs configs                     list them: packs, counts, folder template
npx --no-install @thedecipherist/claude-packs init --config <name>        install one
npx --no-install @thedecipherist/claude-packs config <name> [--dry-run]   switch; prints what changes first
```

## Presets

`init <preset>` installs the packs a stack needs.

<!-- generated:presets:start -->
| Preset | Packs |
|---|---|
| `node-api` | `js-ts`, `http-api`, `mongo`, `fastify`, `ai`, `docker` |
| `node-ui` | `js-ts`, `http-api`, `mongo`, `fastify`, `html-ui`, `stored-text`, `ui-craft`, `docker` |
| `next-app` | `js-ts`, `http-api`, `react`, `mongo`, `web`, `stored-text`, `ui-craft`, `ai`, `docker` |
| `mcp-server` | `js-ts`, `mongo`, `ai`, `shell-hooks` |
| `node-cli` | `js-ts`, `tui` |
| `node-lib` | `js-ts` |
| `edge` | `nginx`, `docker` |
| `synth` | `cpp`, `audio-core` |
| `synth-rebuild` | `cpp`, `audio-core`, `reverse-engineering`, `midi`, `sound-design`, `instrument-shell` |
| `python-app` | `python`, `shell`, `docker` |
| `shell-tools` | `shell` |
| `go-app` | `go`, `shell`, `docker`, `ci` |
| `rust-app` | `rust`, `shell`, `docker`, `ci` |
<!-- generated:presets:end -->

## Custom packs: share your own with your team

```
npx --no-install @thedecipherist/claude-packs new-pack acme-internal --repo git@git.acme.example:team/acme-internal.git
# edit packs/acme-internal/, push it, then in any project:
npx --no-install @thedecipherist/claude-packs add acme-internal --from git@git.acme.example:team/acme-internal.git
```

A pack is rules, checks, hooks and skills in a folder, in a repository of your own. `update` pulls the newest, and the lock records the commit, so teammates get the same pack. Hooks from a custom pack stay off until `"enable"` names them.

A `pack.json` is a manifest like a `package.json`. `version`, `description`, `type`, `author`, `license` and `repository.url` are required, `name` has to match the pack's folder, and `type` is `stock` for the packs in this package and `custom` for anyone else's:

```json
{
  "name": "acme-internal",
  "version": "1.2.0",
  "description": "What it is for.",
  "type": "custom",
  "author": "Acme Platform Team <platform@acme.example>",
  "license": "UNLICENSED",
  "repository": { "type": "git", "url": "git@git.acme.example:platform/claude-packs-acme.git" }
}
```

## Add your own rule

Found a mistake Claude keeps making? Start in the project.

**1. Write the rule.** A short file in `.claude/rules/`, and `paths:` says when it loads:

```markdown
---
paths:
  - "src/billing/**"
---

# Money is integer cents

<constraints>
Always do:
- Store and pass money as `i64` cents.

Never do:
- Use `f32` or `f64` for an amount.
</constraints>
```

**2. Enforce it, if you want a refusal.** A rule tells Claude. A lesson check stops the write. Add `.claude/checks/money-no-float.json`, with an example of each side, which `doctor` proves:

```json
{
  "id": "money-no-float",
  "why": "A float cannot hold 0.10 exactly, so amounts drift.",
  "rule": ".claude/rules/money-is-integer-cents.md",
  "globs": ["src/billing/**"],
  "pattern": "\\b(?:amount|price|total)\\s*:\\s*f(?:32|64)\\b",
  "bad": "pub struct Line { price: f64 }",
  "good": "pub struct Line { price_cents: i64 }"
}
```

**3. Share it when it applies everywhere.** Your own files survive every `update`. When a rule holds for every project you have, move it into [a pack of your own](#custom-packs-share-your-own-with-your-team).
