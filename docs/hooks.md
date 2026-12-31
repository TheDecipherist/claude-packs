# The hooks

Part of the [claude-packs README](../README.md).

## What happens when Claude writes code

1. **At the prompt.** `making` asks what is being made and what it reuses. `reuse-hint` shows functions the repo already has when the prompt names them, before a line is drafted.
2. **Before the first write.** The step's `making:` line goes in `build.md`: what, which concepts, what it reuses.
3. **At every write.** Hooks judge what the tool call would write, by any route: Write, Edit, a shell redirect, `sed -i`, `cp`, a heredoc, an inline script. A refusal is exit 2 with the reason, and the file never changes.
4. **At the end of the turn.** `making-check` compares what was written with what was said.
5. **Before landing.** The tests the branch's changes reach run on committed work, and `land-branch` merges and pushes. The whole suite runs when you ask for it.

Four kinds of thing do the work:

| Kind | What it is | Lives in |
|---|---|---|
| Rule | A short law, loaded only for the files it applies to | `.claude/rules/` |
| Lesson check | A pattern with a `bad` and a `good` example. It refuses only an edit that adds a match, so old code can be fixed at its own pace | `.claude/checks/` |
| Hook | Code that judges a tool call and can refuse it | `.claude/hooks/` |
| Skill | One job's steps, loaded when the situation fits | `.claude/skills/` |

## Repetition is stopped before it is written

AI writes the same thing over and over, so the kit works on it at three points. `reuse-hint` puts what exists in front of Claude at the prompt. The `making:` line makes it say what it reuses. `template-law` refuses at the write, comparing code with names, numbers and strings stripped, so a copy with other names reads the same:

| What it catches | What the refusal says to make |
|---|---|
| Markup built by hand again (HTML, JSX, Vue, Svelte, template strings) | One component |
| An object filled in field by field again | One factory function |
| A run of statements with one shape, whole or in part | One function, with what differs as parameters |
| A near copy: most of a stretch matches another file, in order, with lines changed | One function |
| One call repeated with other arguments | One table and one loop |
| A function the repo already has, under the same compound name | Call it, or name it for its job |

A refusal names the copies and lists what differs between them, which are the template's parameters. `make-it-a-template` walks the change, with skills of their own for C++, Python, Rust and shell. A real exception says so above it: `one-off: <reason>`.

One language table reads C, C++, Objective-C++, JS, TS, Python, shell, Go, Rust, Java, C#, Scala, Dart, Kotlin, Swift, Ruby, PHP and Lua. A new language is one row in `packs/base/hooks/lib/languages.mts`. A folder of kind `copy`, or a glob in `guards.templates.exclude`, is left alone.

Each language keeps its own sense. In Rust a trait method must repeat, and a method lives in its type, so only a free function can be made again by name. A `match` that does work is good Rust in any number of files, since the compiler holds each to every variant: the lint set denies `_ =>` so it can, and `dispatch-once` refuses only a lookup table written outside its enum.

Anything used more than once is one template, and it is tested once. `test-the-template-once` says how: test the behaviour on one instance, and prove the rest are that template with a read of the table. `one-walk-per-template` refuses a test that presses every instance.

## Code stays small in every direction

`code-shape` refuses a write that adds a line over 120 columns of code, a line with more than two statements, a function over 50 statements or over 6 parameters. `file-size-guard` holds a file to 300 lines. Code that already stands is judged only if it gets worse. Limits are in `layout.json`: `"guards": { "codeShape": { "maxLineChars": 120, "maxStatementsPerLine": 2, "maxFunctionStatements": 50, "maxParameters": 6, "exclude": [] } }` and `"maxFileLines"`.

## The hooks every project gets

<!-- generated:base-hooks:start -->
| Hook | When | What it does |
|---|---|---|
| `heartbeat` | Every call | Records what each agent did last and when, for the status line; refuses nothing |
| `toolchain-ready` | Write, Bash | Refuses every write and command, but the install itself (`machine install`), while this machine lacks Go or a language server the project's languages need; reads still work |
| `stay-inside` | Write, Bash | Stops the session (`continue: false`, the call denied) when a call writes outside the project and outside every other git repository: /tmp and loose folders are work that left the kit's laws; another project (the kit, the reference library) is updating it and passes |
| `library-first` | Write, Bash | Refuses a chip page, a data sheet or a circuit report kept as a copy in a project, a chip filed again in the reference library under another maker's number or a package suffix (the library's own resolver answers), and a factory bank written into the library; a delete passes |
| `check-before-doing` | Write, Bash, Agent | Before a task starts (a `making:` line written into `build.md`, an Agent brief), searches the same index and prints the closest past bugs with their fixes and prevention, and which the installed kit already holds or only a newer kit does; quiet when the step or brief already cites `checked: ...` or nothing scores past the threshold |
| `inside-the-project` | Write, Bash, Agent | Refuses work for the project done outside it: a worktree added or moved beside the project, and any write, `cd` or `git -C` into a checkout of the same repo kept outside it, where no other hook can see |
| `lesson-checks` | Write, Bash | Runs the installed lesson checks on what a write adds |
| `file-size-guard` | Write, Bash | Refuses a source file past its line limit |
| `placement-law` | Write, Bash | Refuses a kind of thing in the wrong folder |
| `folder-law` | Write, Bash | Refuses a new source file outside the layout |
| `shape-law` | Write, Bash | Refuses a literal instance of a many concept |
| `brief-guard` | Write, Bash, Agent | Refuses a brief that names a fixed instance |
| `brief-guard-count` | Write, Bash, Agent | Logs each brief the brief guard refused |
| `once-only` | Write, Bash | Refuses a duplicate of code as written |
| `secrets-guard` | Write, Bash | Refuses a secret in code, or a secret file in git |
| `untrusted-boundary` | Write, Bash | Refuses a model call with outside text and no per-call boundary |
| `parallel-waits` | Write, Bash | Refuses added work that waits in turn where nothing makes it wait (an await or blocking call per item, two independent in a row, a Go test with no t.Parallel()) in JS, TS, Python, Go or shell, and a test or build run one job at a time, unless `in turn: <why>` says why |
| `dispatch-once` | Write, Bash | Refuses a `switch` on a kind already switched on in another file. In Rust, a second lookup table on an enum, outside the enum |
| `template-law` | Write, Bash | Refuses a copy, a near copy or a function made again |
| `code-shape` | Write, Bash | Refuses wide lines, packed lines, long functions, long parameter lists |
| `look-gate` | Write, Bash, After Bash | Names the reference looks a branch's code changed after a build, and refuses to land the branch without a passing look report for each; names changed C++ panel code no look covers |
| `agent-model` | Agent | Opt-in. Refuses an agent spawn that names no model, and Opus with no listed `OPUS BECAUSE:` reason; a fork and an agent type with its own model pass |
| `agent-ledger` | Agent, After Agent, Every call | Logs every agent's model, brief, run time and tokens in `.claude/logs/agents.jsonl`; refuses nothing |
| `governor-route` | Agent, Bash, Every call | Puts a heavy command (a build, a test run, a fuzzer, an install, the soak) through `governed`, which waits for the load governor's grant and runs it with the cores it was granted; holds a governor slot for each agent started |
| `git-guard` | Bash, Stop | Refuses a token in git config, and the git laws: stage by name, no rebase or force, branches from the fetched trunk. A new install has them; an older project adds `"enable": ["guards/git-house"]` |
| `kit-fresh` | Bash, Session start | Says when the project runs a kit older than npm's, with the update command, and holds a run with nobody there until it is updated; in the kit's own repo, names newer work and refuses a commit until it is merged; offline, says what it could not check |
| `suite-once` | Bash | Refuses the whole test suite unless the user's prompt asks for a full run |
| `no-find` | Bash | Refuses `find`, `bfs`, `fd`, `locate` and `mdfind` unless the user's prompt asks for one: every location is named in the order and the layout |
| `no-polling` | Bash | Refuses a `while` or `until` loop that sleeps and a sleep over 5 seconds: a long job runs in the background with its output in a file in the project |
| `ends-by-itself` | Bash | Refuses a command that never ends by itself and has no timer, in the foreground or as a background job and wherever it runs: `tail -f`, `journalctl -f`, `docker logs -f`, `watch`, `yes`, `ping` with no count, `less +F`, `sleep infinity`, a dev server or a watch mode. `timeout N` in front, or the end a tool gives itself (`tail --pid`, `ping -c`), lets it pass |
| `rules-reach-the-shell` | Bash | Gives a rule scoped by `paths:` to a session that reads or writes its files through the shell, once per session, and logs it, since Claude Code's own path matching for Bash is not dependable; refuses nothing |
| `no-zsh-only` | Bash | Refuses a zsh-only parameter expansion (`${(f)...}`, `${=VAR}`), which Claude Code's safety check cannot parse and stops for the user's approval on, stalling an unattended run; names the portable form |
| `repo-litter` | Bash | Refuses `git add` of a big file, a working screenshot in the root, or a debug dump |
| `ledger-ids` | Bash | Refuses a `git commit` or `git merge` that leaves one ledger ID (`bugs.md`, `workflow-bugs.md`) on two rows: a merge reviving a stale row, two branches on one number |
| `skill-first` | Read, Bash | Refuses a read of a schematic, a service manual, a data sheet or a design reference until its skill is loaded, where that skill is installed |
| `agents-held` | Stop | Refuses the end of a turn while agents started in the background are still running: with nobody there (`claude -p`, a work order's runner) always, since the session's end would stop them mid-work; with someone there until a job that wakes the session within half an hour is scheduled, since they may have left |
| `making-check` | Stop | Sends a turn back when what it wrote is not what it said |
| `making-check-count` | Stop | Counts the times a turn was sent back, so a repeat is known |
| `refusals-judged` | Stop | Opt-in. Refuses the end of a turn while a refusal this session met has no verdict (`logs mark <id> right\|wrong`); its own send-backs left out, and a turn already sent back ends |
| `run-keeps-going` | Stop | Opt-in. Refuses the end of a turn in a session with nobody there while its work order (`CLAUDE_PACKS_ORDER`) has no DONE; a turn already sent back that recorded nothing new in progress.md ends |
| `making` | Prompt | Asks what is being made and what it reuses |
| `reuse-hint` | Prompt | Shows functions the repo already has when the prompt names them |
| `skill-log` | Prompt, After Skill | Writes one line per skill used to `.claude/logs/skills.jsonl`, for `logs skills`; refuses nothing |
| `once-only-index` | After Write, After Bash | Adds the written code to the copy index, only for a write that went through |
| `learn-as-you-go` | After Write, After Bash | When a new entry lands in a bug log, searches the index of past bugs and fixes and says when it repeats an earlier one: with that entry's prevention, and, when the kit already holds the fix, that the project's installed kit has it (never apply it again) or is older than it (update the kit). Quiet when nothing scores past the threshold (`docs/bug-index.md`) |
| `rule-log` | Every call | Writes one line per rule file loaded into the context to `.claude/logs/rules.jsonl`, for `logs rules`; refuses nothing |
| `refusal-watch` | Session start | Once a session says which mistake was refused 3 or more times in 7 days and what fix it calls for, which hooks were judged wrong with no log entry, and how many refusals wait for a verdict, with the command that marks them |
| `lsp-ready` | Session start | Says which of the project's languages have no working language server on this machine, and the one command that installs what is missing; it refuses nothing |
| `wsl-home` | Session start | Under WSL, says when the project is on a Windows drive (`/mnt/c`), where everything runs far slower, with the command that moves it to the WSL home; silent everywhere else |
<!-- generated:base-hooks:end -->

Packs add their own: `time-law`, `time-gate`, `realtime-guard`, `param-id-lock`, `cpu-gate`, `release-lock`, `settings-layer`, `crash-gate`, `coupling-gate`, `speed-plan-first` and `census-first` (`audio-core`; `census-first` refuses an edit-layer image prompt written before its control census; every plugin has a settings layer with the standard settings, and its standalone no JUCE Options button), `compile-cache` (`cpp`), `stack-guard` (`full-stack`), `schemas-only` (`zod`), `firmware-out-of-git`, `recordings-guard` (a capture or emulator run lives in one folder outside the repo), `emulator-in-the-library` (an emulator or interpreter written in a project, or briefed for one there, is refused; the library holds it) and the opt-in `catalog-entry-exists` (`reverse-engineering`), `db-wipe-guard` (`postgres`), `browser-guard` (`gpu-painter`), `no-shipped-images` (`stellix`), and the `synth-creator` set: `build-guard`, `time-guard`, `spec-lock`, `frozen-files`, `protect-vendor`, `stage-guard`, `chart-first`, `app-proof`, `fast-form-owed` (a run past five minutes owes a bug entry with its fast form), and the opt-in `build-sweep`, `idle-wake`, `user-asks` and `fault-logged`.

Every hook is timed to `.claude/hooks.log`, and `doctor` holds each event and each hook to a budget (a Bash call's hooks 100 ms at the median, one hook 10 ms, with a higher limit for the few that read more). Nothing is ever cleared: a log past 1 MB moves to `.claude/logs/` under a dated name (`"guards": { "logs": { "maxKb": 1024 } }`). A hook that crashes refuses that one call and says so, `doctor` is red for it, and the `hook-proof` pack holds hooks to exit 2. All the hooks of an event run in the resident runner, or in one Node process through `run-hooks.mjs` where it is not running.

## Instruments, proved in the audio

Four packs carry what rebuilding classic machines from firmware taught, and most of it is about failures that pass every test: units deaf to the transport, presets silently on defaults, a list of algorithms behind one DSP path.

`reverse-engineering` starts from the machine's own names: `names-sweep` searches an image for what the manual prints, in the forms a display uses and through every wrapping met so far, and reports the record size, the order, the pools and the tables; `menu-map` joins every parameter to the page that reaches it. It needs two sources before anything is named, a source tag on every law and a debt ledger for what was tuned by ear, and it keeps firmware out of git. A schematic, a service manual or a data sheet is read through `read-a-circuit-diagram`, and `skill-first` refuses a read of one until that skill is loaded. A picture of the machine's own screen, from an owner's manual or a test-mode page, is read through `read-a-screen-image`: every string exactly, its font, colour and position, and the gesture that reaches it. `midi` holds the law of clock and sync, and treats a program as records that round-trip byte for byte. `sound-design` proves sound by measuring audio, `vst3host` bounces any VST3 with no DAW or audio device, so a plugin can be measured from a script (`bounce-a-plugin` says how), and `compare-to-the-machine` sets a build beside a recording of the real thing, matching each patch by the name on its display. `instrument-shell` keeps sessions loadable and panels reachable, and holds a menu system as one route table: `route-table.mjs check` finds a press with two outcomes, a page nothing reaches, a page with no way back, an input that silently does nothing and a window that never closes, and `route-table.mjs mermaid` draws each branch of the menu from the table. What a layer hides does no work: under an opaque settings page or pop-up nothing is drawn, ticked or animated, while the sound goes on, and `prove-hidden-is-idle` counts it. `init synth-rebuild` takes them all.

A project says what it is, in `"guards": { "instrument": { "kind": "reproduction" } }` or `"original"`, because the laws differ: on a reproduction the machine is the spec, aliasing and all.

## Published text is not code

A content folder (`articles/`, `blog/`, `posts/`, `content/`, `tutorials/`, `examples/`, `samples/`) holds text and samples. The writing laws read it. The code laws, `template-law`, `code-shape`, `once-only` and `file-size-guard` leave it alone, and `scan` lists what it finds there apart, so a tutorial's compose file is never a project fault and a sample key never heads the report. Under a code root the word means nothing: `src/app/blog/page.tsx` is code. `"guards": { "content": ["<glob>"] }` adds a project's own.

Dates are facts in an article. The `no-time-or-date` check is opt-in, for an author who wants none in posts, and even then it leaves articles alone.

## Where things apply

- **`.claude/layout.json` is the one source of truth.** It names every folder and concept, and what goes where. Move a folder there, run `update`, and every rule follows.
- **Rules** declare their concepts (`# concepts: dsp, world`); their `paths:` are generated from the layout.
- **Lesson checks** resolve their concepts from the same file. `whenDep` limits a check to a dependency's major version.
- **CLAUDE.md** gets a generated "Project layout" section between `<!-- claude-packs:start -->` markers.
- **Skills** for one area go into that folder's nested `.claude/skills/`, so they only appear once Claude works there.
- **Hooks judge only this project's files**, and a file in a git worktree by that worktree.
- **`doctor --strict`** fails on a rule that matches no file and a source file no rule covers.
- **`doctor`** fails on a live rule whose Check names a test nothing answers to (in a project from before that law it's a note, until `layout.json` has `"ruleTests": {}`). A test answers with `proves: <rule>` in it, or `layout.json` `"ruleTests"` points the rule at a file or declines it with `"none: <reason>"`. At the end of an install this is a note.

## It never overwrites your work

- Your own files in `.claude/` are left alone. If a pack file has the same name, the pack's version goes beside it as `<file>.pack-new`.
- A pack file you edited is kept on every update, with the new version beside it. `--force` replaces edited pack files, never your own files.
- In `CLAUDE.md`, only the marked section is written. In `settings.json`, only this package's own entries change: its hooks, its status line where you have none, the language server plugins, and the folders you list under `siblings`. A malformed `settings.json` stops the run before anything changes.
- `layout.json` keeps your edits, and the keys a project owns survive every update.
- `CLAUDE.md`, `settings.json`, `layout.json` and the lock are backed up to `.claude/.claude-packs-backup/` before every run.
- Files that leave a pack are removed only if you never edited them.

## What an update switches on

A hook or a check refuses work, so a new one should not surprise you in the middle of a project.

- `init` and `add` bring every hook and check of the packs named, except the opt-in ones.
- `update` holds back a hook or check that is new to the project until `.claude/layout.json` `"enable"` names it, as in `"enable": ["hooks/template-law.mjs"]`.
- A short list in `base` comes on everywhere, because the rest leans on it: the recorders and notices, which refuse nothing (`rule-log`, `lsp-ready`, `wsl-home`), and a few guards such as `stay-inside`, `toolchain-ready`, `no-polling` and `ledger-ids`. They are `onByDefault` in `packs/base/pack.json`.
- `update` prints what is switching on and what is held back before it changes anything. `"disable"` takes out any of them.

## Language servers

`lsp` says which of the project's languages have no working language server on this machine, and `lsp install` installs what is missing: the Claude Code plugin, for this project, and the program it starts. A language counts once the project has five files of it.

```
$ npx --no-install @thedecipherist/claude-packs lsp
This project has no working language server for Go, so finding a definition or a caller is done by searching text.
  Go (35 files): missing the plugin gopls-lsp@claude-plugins-official and the program gopls (go install golang.org/x/tools/gopls@latest)
```

`init` and `update` install all of it, with Go: `machine install`, which they run, gets Go's latest stable release from go.dev into `~/.local/go` (its SHA-256 checked, no sudo), puts Go's folders on PATH through one marked block in the shell profiles, installs the plugins and their programs, and proves each one: a new login shell and a new interactive one find every program by PATH alone, Go builds a module, and the hook proxy passes its selftest. `machine` alone says what this machine lacks. A machine that lacks something is held: the `toolchain-ready` hook refuses every write and command but the install until it is done, so a session cannot note "Go is missing" and work on without it. A program that needs `sudo` (clangd on Linux) is the user's to install. `CLAUDE_PACKS_MACHINE=off` in the environment Claude Code starts in (a build machine) leaves the machine alone and the hook off; a project turns the hook off with `"disable": ["hooks/toolchain-ready.mjs"]`.

## Every hook

<!-- generated:all-hooks:start -->
83 hooks in 10 packs.

**audio-core**

- [`realtime-guard`](catalog/hooks/audio-core/realtime-guard.md): 
- [`settings-layer`](catalog/hooks/audio-core/settings-layer.md): 
- [`cpu-gate`](catalog/hooks/audio-core/cpu-gate.md): Refuses to land a branch that changed audio code without a CPU report for that code, with its worst block inside the budget
- [`time-law`](catalog/hooks/audio-core/time-law.md): Refuses a timed parameter or DSP block with no row in `design/time.json`, and a rhythm block that never takes its tempo from the one clock
- [`time-gate`](catalog/hooks/audio-core/time-gate.md): Refuses a landing or a release while a rhythm destination has no passing sync probe for its code
- [`census-first`](catalog/hooks/audio-core/census-first.md): Refuses an edit-layer image prompt until the census (every control, each with its manual page or firmware address) and the pages exist, every quoted label is a census row, and every row is on exactly one page
- [`speed-plan-first`](catalog/hooks/audio-core/speed-plan-first.md): Refuses the first engine source of a rebuild until the speed plan gives every output, input, port, sensor, control, display, storage and background job of the machine its fate in the plug-in (built, not built, value only, stub, on demand) and why
- [`crash-gate`](catalog/hooks/audio-core/crash-gate.md): Refuses to land or release a plug-in whose host lifecycle paths were not crash-tested, under sanitizers, for the code as it stands
- [`coupling-gate`](catalog/hooks/audio-core/coupling-gate.md): Refuses a new stateful element with no coupling-map row, a hand-edited coupling chart, and a step end or landing that does not cite what a touched element reaches
- [`param-id-lock`](catalog/hooks/audio-core/param-id-lock.md): 
- [`release-lock`](catalog/hooks/audio-core/release-lock.md): Freezes what a saved patch or a DAW song depends on at the first release (ranges, choice order, program numbers); after that only additions pass

**base**

- [`heartbeat`](catalog/hooks/base/heartbeat.md): Records what each agent did last and when, for the status line; refuses nothing
- [`toolchain-ready`](catalog/hooks/base/toolchain-ready.md): Refuses every write and command, but the install itself (`machine install`), while this machine lacks Go or a language server the project's languages need; reads still work
- [`stay-inside`](catalog/hooks/base/stay-inside.md): Stops the session (`continue: false`, the call denied) when a call writes outside the project and outside every other git repository: /tmp and loose folders are work that left the kit's laws; another project (the kit, the reference library) is updating it and passes
- [`library-first`](catalog/hooks/base/library-first.md): Refuses a chip page, a data sheet or a circuit report kept as a copy in a project, a chip filed again in the reference library under another maker's number or a package suffix (the library's own resolver answers), and a factory bank written into the library; a delete passes
- [`check-before-doing`](catalog/hooks/base/check-before-doing.md): Before a task starts (a `making:` line written into `build.md`, an Agent brief), searches the same index and prints the closest past bugs with their fixes and prevention, and which the installed kit already holds or only a newer kit does; quiet when the step or brief already cites `checked: ...` or nothing scores past the threshold
- [`inside-the-project`](catalog/hooks/base/inside-the-project.md): Refuses work for the project done outside it: a worktree added or moved beside the project, and any write, `cd` or `git -C` into a checkout of the same repo kept outside it, where no other hook can see
- [`lesson-checks`](catalog/hooks/base/lesson-checks.md): Runs the installed lesson checks on what a write adds
- [`file-size-guard`](catalog/hooks/base/file-size-guard.md): Refuses a source file past its line limit
- [`placement-law`](catalog/hooks/base/placement-law.md): Refuses a kind of thing in the wrong folder
- [`folder-law`](catalog/hooks/base/folder-law.md): Refuses a new source file outside the layout
- [`shape-law`](catalog/hooks/base/shape-law.md): Refuses a literal instance of a many concept
- [`brief-guard`](catalog/hooks/base/brief-guard.md): Refuses a brief that names a fixed instance
- [`brief-guard-count`](catalog/hooks/base/brief-guard-count.md): Logs each brief the brief guard refused
- [`once-only`](catalog/hooks/base/once-only.md): Refuses a duplicate of code as written
- [`secrets-guard`](catalog/hooks/base/secrets-guard.md): Refuses a secret in code, or a secret file in git
- [`untrusted-boundary`](catalog/hooks/base/untrusted-boundary.md): Refuses a model call with outside text and no per-call boundary
- [`parallel-waits`](catalog/hooks/base/parallel-waits.md): Refuses a write that adds work waiting in turn where nothing makes it wait (an await or blocking call in a loop over items, two independent ones in a row, a Go test with no t.Parallel()) in JavaScript, TypeScript, Python, Go or shell, and a test or build command run one job at a time, unless an `in turn: <why>` comment says why
- [`dispatch-once`](catalog/hooks/base/dispatch-once.md): Refuses a `switch` on a kind already switched on in another file. In Rust, a second lookup table on an enum, outside the enum
- [`template-law`](catalog/hooks/base/template-law.md): Refuses a copy, a near copy or a function made again
- [`code-shape`](catalog/hooks/base/code-shape.md): Refuses wide lines, packed lines, long functions, long parameter lists
- [`look-gate`](catalog/hooks/base/look-gate.md): Names the reference looks a branch's code changed after a build, and refuses to land the branch without a passing look report for each; names changed C++ panel code no look covers
- [`agent-model`](catalog/hooks/base/agent-model.md): Opt-in. Refuses an agent spawn that names no model, and Opus with no listed `OPUS BECAUSE:` reason; a fork and an agent type with its own model pass
- [`agent-ledger`](catalog/hooks/base/agent-ledger.md): Logs every agent's model, brief, run time and tokens in `.claude/logs/agents.jsonl`; refuses nothing
- [`governor-route`](catalog/hooks/base/governor-route.md): Puts a heavy command (a build, a test run, a fuzzer, an install, the soak) through `governed`, which waits for the load governor's grant and runs it with the cores it was granted; holds a governor slot for each agent started
- [`git-guard`](catalog/hooks/base/git-guard.md): Refuses a token in git config, and the git laws: stage by name, no rebase or force, branches from the fetched trunk. A new install has them; an older project adds `"enable": ["guards/git-house"]`
- [`kit-fresh`](catalog/hooks/base/kit-fresh.md): Says when the project runs a kit older than npm's, with the update command, and holds a run with nobody there until it is updated; in the kit's own repo, names newer work and refuses a commit until it is merged; offline, says what it could not check
- [`suite-once`](catalog/hooks/base/suite-once.md): Refuses the whole test suite unless the user's prompt asks for a full run
- [`no-find`](catalog/hooks/base/no-find.md): Refuses `find`, `bfs`, `fd`, `locate` and `mdfind` unless the user's prompt asks for one: every location is named in the order and the layout
- [`no-polling`](catalog/hooks/base/no-polling.md): Refuses a `while` or `until` loop that sleeps and a sleep over 5 seconds: a long job runs in the background with its output in a file in the project
- [`ends-by-itself`](catalog/hooks/base/ends-by-itself.md): Refuses a command that never ends by itself and has no timer, in the foreground or as a background job and wherever it runs: `tail -f`, `journalctl -f`, `docker logs -f`, `watch`, `yes`, `ping` with no count, `less +F`, `sleep infinity`, a dev server or a watch mode. `timeout N` in front, or the end a tool gives itself (`tail --pid`, `ping -c`), lets it pass
- [`rules-reach-the-shell`](catalog/hooks/base/rules-reach-the-shell.md): Gives a rule scoped by `paths:` to a session that reads or writes its files through the shell, once per session, and logs it, since Claude Code's own path matching for Bash is not dependable; refuses nothing
- [`no-zsh-only`](catalog/hooks/base/no-zsh-only.md): Refuses a zsh-only parameter expansion (`${(f)...}`, `${=VAR}`), which Claude Code's safety check cannot parse and stops for the user's approval on, stalling an unattended run; names the portable form
- [`repo-litter`](catalog/hooks/base/repo-litter.md): Refuses `git add` of a big file, a working screenshot in the root, or a debug dump
- [`ledger-ids`](catalog/hooks/base/ledger-ids.md): Refuses a `git commit` or `git merge` that leaves one ledger ID (`bugs.md`, `workflow-bugs.md`) on two rows: a merge reviving a stale row, two branches on one number
- [`skill-first`](catalog/hooks/base/skill-first.md): Refuses a read of a schematic, a service manual, a data sheet or a design reference until its skill is loaded, where that skill is installed
- [`agents-held`](catalog/hooks/base/agents-held.md): Refuses the end of a turn while agents started in the background are still running: with nobody there (`claude -p`, a work order's runner) always, since the session's end would stop them mid-work; with someone there until a job that wakes the session within half an hour is scheduled, since they may have left
- [`making-check`](catalog/hooks/base/making-check.md): Sends a turn back when what it wrote is not what it said
- [`making-check-count`](catalog/hooks/base/making-check-count.md): Counts the times a turn was sent back, so a repeat is known
- [`refusals-judged`](catalog/hooks/base/refusals-judged.md): Opt-in. Refuses the end of a turn while a refusal this session met has no verdict (`logs mark <id> right|wrong`); its own send-backs left out, and a turn already sent back ends
- [`run-keeps-going`](catalog/hooks/base/run-keeps-going.md): Opt-in. Refuses the end of a turn in a session with nobody there while its work order (`CLAUDE_PACKS_ORDER`) has no DONE; a turn already sent back that recorded nothing new in progress.md ends
- [`making`](catalog/hooks/base/making.md): Asks what is being made and what it reuses
- [`reuse-hint`](catalog/hooks/base/reuse-hint.md): Shows functions the repo already has when the prompt names them
- [`skill-log`](catalog/hooks/base/skill-log.md): Writes one line per skill used to `.claude/logs/skills.jsonl`, for `logs skills`; refuses nothing
- [`once-only-index`](catalog/hooks/base/once-only-index.md): Adds the written code to the copy index, only for a write that went through
- [`learn-as-you-go`](catalog/hooks/base/learn-as-you-go.md): When a new entry lands in a bug log, searches the index of past bugs and fixes and says when it repeats an earlier one: with that entry's prevention, and, when the kit already holds the fix, that the project's installed kit has it (never apply it again) or is older than it (update the kit). Quiet when nothing scores past the threshold (`docs/bug-index.md`)
- [`rule-log`](catalog/hooks/base/rule-log.md): Writes one line per rule file loaded into the context to `.claude/logs/rules.jsonl`, for `logs rules`; refuses nothing
- [`refusal-watch`](catalog/hooks/base/refusal-watch.md): Once a session says which mistake was refused 3 or more times in 7 days and what fix it calls for, which hooks were judged wrong with no log entry, and how many refusals wait for a verdict, with the command that marks them
- [`lsp-ready`](catalog/hooks/base/lsp-ready.md): Says which of the project's languages have no working language server on this machine, and the one command that installs what is missing; it refuses nothing
- [`wsl-home`](catalog/hooks/base/wsl-home.md): Under WSL, says when the project is on a Windows drive (`/mnt/c`), where everything runs far slower, with the command that moves it to the WSL home; silent everywhere else

**cpp**

- [`compile-cache`](catalog/hooks/cpp/compile-cache.md): 

**full-stack**

- [`stack-guard`](catalog/hooks/full-stack/stack-guard.md): 

**gpu-painter**

- [`browser-guard`](catalog/hooks/gpu-painter/browser-guard.md): Refuses to start a browser for a natively drawn app; its pictures come from the app itself, drawn off-screen

**postgres**

- [`db-wipe-guard`](catalog/hooks/postgres/db-wipe-guard.md): 

**reverse-engineering**

- [`recordings-guard`](catalog/hooks/reverse-engineering/recordings-guard.md): Refuses a capture or emulator run written into a scratch or build folder, and a brief or record pointing into one inside a worktree; recordings live in one folder outside the repo
- [`emulator-in-the-library`](catalog/hooks/reverse-engineering/emulator-in-the-library.md): Refuses an emulator or interpreter written in a project's tools or tests, and a brief that asks for one there; the reference library holds it
- [`catalog-entry-exists`](catalog/hooks/reverse-engineering/catalog-entry-exists.md): Refuses to tick a step that names a reverse-engineered module until the module has its catalog entry
- [`firmware-out-of-git`](catalog/hooks/reverse-engineering/firmware-out-of-git.md): 

**stellix**

- [`no-shipped-images`](catalog/hooks/stellix/no-shipped-images.md): 

**synth-creator**

- [`frozen-files`](catalog/hooks/synth-creator/frozen-files.md): 
- [`protect-vendor`](catalog/hooks/synth-creator/protect-vendor.md): 
- [`spec-lock`](catalog/hooks/synth-creator/spec-lock.md): 
- [`chart-first`](catalog/hooks/synth-creator/chart-first.md): 
- [`app-proof`](catalog/hooks/synth-creator/app-proof.md): Refuses to tick, finish or land a synth step that changed the app until fresh proofs exist from the app the user opens
- [`stage-guard`](catalog/hooks/synth-creator/stage-guard.md): 
- [`build-guard`](catalog/hooks/synth-creator/build-guard.md): 
- [`time-guard`](catalog/hooks/synth-creator/time-guard.md): 
- [`idle-wake`](catalog/hooks/synth-creator/idle-wake.md): 
- [`fast-form-owed`](catalog/hooks/synth-creator/fast-form-owed.md): Sends a turn back once when a run past five minutes, or a measurement over unchanged inputs, has no bug entry naming its fast form or cache key
- [`fault-logged`](catalog/hooks/synth-creator/fault-logged.md): Sends a turn back once when its reply admits a fault that no bug log entry records
- [`user-asks`](catalog/hooks/synth-creator/user-asks.md): 
- [`build-sweep`](catalog/hooks/synth-creator/build-sweep.md): 

**zod**

- [`schemas-only`](catalog/hooks/zod/schemas-only.md): 
<!-- generated:all-hooks:end -->
