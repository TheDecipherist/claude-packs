# What's new in claude-packs

Part of the [claude-packs README](../README.md).

## What's new in 2.0

2.0 makes the hooks fast. In 1.8.2 every tool call started Node again, loaded the hooks, ran them and threw it all away, and Claude waited for that on each call. Now one process per project stays up with every hook loaded, and a small Go program called `hook-proxy` carries each event to it and brings the answer back.

<!-- generated:performance:start -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/perf-dark.svg">
  <img src="docs/perf-light.svg" alt="Bar pairs, 1.8.2 against 2.0: how long the hooks take at the end of a turn, at a prompt and around each tool call, and how long doctor and update take" width="760">
</picture>

| What Claude waits for (median) | 1.8.2 | 2.0 | Faster by |
|---|---|---|---|
| The end of a turn | 943 ms | 44 ms | 21x |
| A prompt | 153 ms | 38 ms | 4.0x |
| A Bash call, before and after | 382 ms | 110 ms | 3.5x |
| A Write, before and after | 185 ms | 87 ms | 2.1x |
| An Edit, before and after | 198 ms | 89 ms | 2.2x |
| A Read, before and after | 140 ms | 39 ms | 3.6x |
| doctor, nothing changed | 10.08 s | 1.42 s | 7.1x |
| update, nothing changed | 9.35 s | 1.69 s | 5.5x |
<!-- generated:performance:end -->

Claude waits through these on every call, so they add up over a session. This is a Node project. A synth project runs many more hooks and gains more: a Write went from 678 ms to 92 ms there. These are four jobs that come up all the time when building a synth, each timed from the prompt to the end of the turn:

<!-- generated:synth-jobs:start -->
| Building a synth, hook time for the whole job (median) | 1.8.2 | 2.0 | Faster by |
|---|---|---|---|
| Write a DSP module: a filter, its header and its test, built and tested (6 calls) | 3.27 s | 0.63 s | 5.2x |
| Build a panel page: a page in C++ with its dials and curve, three edits to the layout, built (6 calls) | 3.57 s | 0.63 s | 5.7x |
| Tune a sound: one constant in a filter, built (3 calls) | 1.88 s | 0.38 s | 4.9x |
| Find and fix a bug: a search, a fix, a changed test, built and tested (6 calls) | 3.14 s | 0.61 s | 5.1x |
<!-- generated:synth-jobs:end -->

That is the time Claude waits for the hooks, and nothing else: compiling and Claude's own thinking come on top. How it was measured, and what did not get better, is in [docs/whats-new-in-2.0.md](whats-new-in-2.0.md).

### Where the time goes when Claude builds a synth

Three of my own synths, built with the 2.0 kit while it was in development, counted from their session records and git history. Collider is an effects unit, so its engines are in the Effects row. V-Synth GT's first days were on another machine and are not in here.

<!-- generated:synth-work:start -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/work-dark.svg">
  <img src="docs/work-light.svg" alt="Hours of agent work for three synths, by kind of work; the table below holds the same numbers" width="760">
</picture>

<details><summary>The same numbers as a table</summary>

| Hours of agent work | V-Synth GT | Supernova 2 Monitor | Collider |
|---|---|---|---|
| Sound engines and oscillators | 23 | 14 | 0 |
| Filters and amp | 9 | 6 | 0 |
| Envelopes, LFOs and modulation | 23 | 7 | 0 |
| Effects | 16 | 27 | 12 |
| Voices, MIDI and routing | 17 | 24 | 1 |
| Parameters and presets | 16 | 7 | 3 |
| Panel and screens | 33 | 28 | 6 |
| Tests | 12 | 25 | 3 |
| Fixing logged bugs | 35 | 23 | under 1 |
| Planning, notes and the rest | 18 | 40 | 13 |

</details>
<!-- generated:synth-work:end -->

It shows where the hours went. None of the three was also built without the kit, so it says nothing about how much the kit saved. A stretch of work goes to what its commit was about, read from the commit's title or else its files; pauses and waiting for other agents are left out. In a checked sample of 45 stretches about 85% sat in the right row, so read the numbers as approximate.

### How the Go proxy works

```
Claude Code --event--> hook-proxy (Go) --socket--> the project's hook process (Node, stays up)
                            |                          runs every hook for the event, side by side
                            |
                            +-- no answer? --> the same hooks in a fresh Node process
```

1. **Claude Code starts `hook-proxy` for an event.** It is a small compiled binary, so it starts in a few milliseconds, where Node needs far longer before it runs a line.
2. **The proxy finds the project's hook process.** The socket's name is made from your user, the project's real path, the installed kit's hash and the Node in use. Two projects never share a process, and an update gets a new one by itself.
3. **The hooks run side by side** in a pool of warm workers that grows when several agents are busy. Every hook is already loaded.
4. **The proxy prints the answer and exits with its code.** To Claude Code it looks exactly like running the hook.

A guard has to fail the right way, so the proxy never lets a call through because something broke on its side. If the process isn't running, hangs or cuts its answer short, the proxy runs the same hooks in a fresh Node process and starts the resident one for next time. The one case it can't cover is a machine where Node itself won't start, and then it says so.

There is nothing to set up. `init` and `update` put the right binary in your cache, one copy shared by all your projects. It is built for macOS and Linux, on Intel and ARM; any other Unix runs the hooks straight from Node, with the same verdicts. **On Windows, use the kit inside WSL**, and keep your projects in the WSL home (`~/projects`), never under `/mnt/c`: every file there goes through a slow bridge to the Windows disk. On my PC, installing the kit's package took 2 minutes there and 22 seconds in the WSL home. A project found there is told at each session start, with the command that moves it. Windows on its own isn't supported, because the hooks start through `sh`. Tested on WSL2 with Ubuntu 26.04, in a real Claude Code session. `daemon status` shows the process with its age and memory, and `daemon stop` ends it.

### Also new

- **Language servers.** With one, Claude asks where a function is defined or who calls it and gets the answer, where it used to search text and open files. Claude Code doesn't tell you when one is missing, and a plugin named in the repo's settings isn't installed on a teammate's machine. Now every session start names the languages that have no working server, `init` installs the plugins, and `lsp install` adds the programs they need. It knows TypeScript, C and C++, Python, Go, Rust, Java, Kotlin, C#, Swift, Ruby, PHP and Lua.
- **A load governor.** Ten agents that each start a build can freeze a machine. Tests, builds, fuzzers and installs now wait for a share of the cores, and 20 % is kept free for you while you're at the machine. With nobody there (no key or mouse for 15 minutes, on macOS), a big build that goes through the kit's build queue may take all of them.
- **Usage counts.** `logs skills` and `logs rules` list what gets used most and what never does, as `logs` does for hooks.
- **A live status line,** and `top`, a full-screen monitor of every project and agent on the machine.
- **TypeScript all the way down.** The kit itself is strict TypeScript now. `init` gives a JavaScript project TypeScript and a strict `tsconfig.json`, and refuses new `.js` files there.
- **Writes are caught by more routes.** A script file that a command runs, a program's arguments and a write no hook could read are judged too.
- **Fewer wrong refusals.** One project's log held 218 refusals of correct work from 74 causes. Each cause is fixed, with a test that the true faults beside it are still refused.

### Everything added since 1.8.2

<!-- generated:new-since:start -->
New since 1.8.2: 39 hooks, 94 rules, 8 lesson checks, 72 skills, and 1 pack (`admiral`).

<details>
<summary><b>39 new hooks</b></summary>

**audio-core**

- `cpu-gate`: Refuses to land a branch that changed audio code without a CPU report for that code, with its worst block inside the budget
- `time-law`: Refuses a timed parameter or DSP block with no row in `design/time.json`, and a rhythm block that never takes its tempo from the one clock
- `time-gate`: Refuses a landing or a release while a rhythm destination has no passing sync probe for its code
- `census-first`: Refuses an edit-layer image prompt until the census (every control, each with its manual page or firmware address) and the pages exist, every quoted label is a census row, and every row is on exactly one page
- `speed-plan-first`: Refuses the first engine source of a rebuild until the speed plan gives every output, input, port, sensor, control, display, storage and background job of the machine its fate in the plug-in (built, not built, value only, stub, on demand) and why
- `crash-gate`: Refuses to land or release a plug-in whose host lifecycle paths were not crash-tested, under sanitizers, for the code as it stands
- `coupling-gate`: Refuses a new stateful element with no coupling-map row, a hand-edited coupling chart, and a step end or landing that does not cite what a touched element reaches
- `release-lock`: Freezes what a saved patch or a DAW song depends on at the first release (ranges, choice order, program numbers); after that only additions pass

**base**

- `toolchain-ready`: Refuses every write and command, but the install itself (`machine install`), while this machine lacks Go or a language server the project's languages need; reads still work
- `stay-inside`: Stops the session (`continue: false`, the call denied) when a call writes outside the project and outside every other git repository: /tmp and loose folders are work that left the kit's laws; another project (the kit, the reference library) is updating it and passes
- `library-first`: Refuses a chip page, a data sheet or a circuit report kept as a copy in a project, a chip filed again in the reference library under another maker's number or a package suffix (the library's own resolver answers), and a factory bank written into the library; a delete passes
- `check-before-doing`: Before a task starts (a `making:` line written into `build.md`, an Agent brief), searches the same index and prints the closest past bugs with their fixes and prevention, and which the installed kit already holds or only a newer kit does; quiet when the step or brief already cites `checked: ...` or nothing scores past the threshold
- `brief-guard-count`: Logs each brief the brief guard refused
- `parallel-waits`: Refuses a write that adds work waiting in turn where nothing makes it wait (an await or blocking call in a loop over items, two independent ones in a row, a Go test with no t.Parallel()) in JavaScript, TypeScript, Python, Go or shell, and a test or build command run one job at a time, unless an `in turn: <why>` comment says why
- `agent-model`: Opt-in. Refuses an agent spawn that names no model, and Opus with no listed `OPUS BECAUSE:` reason; a fork and an agent type with its own model pass
- `agent-ledger`: Logs every agent's model, brief, run time and tokens in `.claude/logs/agents.jsonl`; refuses nothing
- `governor-route`: Puts a heavy command (a build, a test run, a fuzzer, an install, the soak) through `governed`, which waits for the load governor's grant and runs it with the cores it was granted; holds a governor slot for each agent started
- `kit-fresh`: Says when the project runs a kit older than npm's, with the update command, and holds a run with nobody there until it is updated; in the kit's own repo, names newer work and refuses a commit until it is merged; offline, says what it could not check
- `no-polling`: Refuses a `while` or `until` loop that sleeps and a sleep over 5 seconds: a long job runs in the background with its output in a file in the project
- `ends-by-itself`: Refuses a command that never ends by itself and has no timer, in the foreground or as a background job and wherever it runs: `tail -f`, `journalctl -f`, `docker logs -f`, `watch`, `yes`, `ping` with no count, `less +F`, `sleep infinity`, a dev server or a watch mode. `timeout N` in front, or the end a tool gives itself (`tail --pid`, `ping -c`), lets it pass
- `rules-reach-the-shell`: Gives a rule scoped by `paths:` to a session that reads or writes its files through the shell, once per session, and logs it, since Claude Code's own path matching for Bash is not dependable; refuses nothing
- `no-zsh-only`: Refuses a zsh-only parameter expansion (`${(f)...}`, `${=VAR}`), which Claude Code's safety check cannot parse and stops for the user's approval on, stalling an unattended run; names the portable form
- `ledger-ids`: Refuses a `git commit` or `git merge` that leaves one ledger ID (`bugs.md`, `workflow-bugs.md`) on two rows: a merge reviving a stale row, two branches on one number
- `making-check-count`: Counts the times a turn was sent back, so a repeat is known
- `refusals-judged`: Opt-in. Refuses the end of a turn while a refusal this session met has no verdict (`logs mark <id> right|wrong`); its own send-backs left out, and a turn already sent back ends
- `run-keeps-going`: Opt-in. Refuses the end of a turn in a session with nobody there while its work order (`CLAUDE_PACKS_ORDER`) has no DONE; a turn already sent back that recorded nothing new in progress.md ends
- `skill-log`: Writes one line per skill used to `.claude/logs/skills.jsonl`, for `logs skills`; refuses nothing
- `once-only-index`: Adds the written code to the copy index, only for a write that went through
- `learn-as-you-go`: When a new entry lands in a bug log, searches the index of past bugs and fixes and says when it repeats an earlier one: with that entry's prevention, and, when the kit already holds the fix, that the project's installed kit has it (never apply it again) or is older than it (update the kit). Quiet when nothing scores past the threshold (`docs/bug-index.md`)
- `rule-log`: Writes one line per rule file loaded into the context to `.claude/logs/rules.jsonl`, for `logs rules`; refuses nothing
- `refusal-watch`: Once a session says which mistake was refused 3 or more times in 7 days and what fix it calls for, which hooks were judged wrong with no log entry, and how many refusals wait for a verdict, with the command that marks them
- `lsp-ready`: Says which of the project's languages have no working language server on this machine, and the one command that installs what is missing; it refuses nothing
- `wsl-home`: Under WSL, says when the project is on a Windows drive (`/mnt/c`), where everything runs far slower, with the command that moves it to the WSL home; silent everywhere else

**reverse-engineering**

- `recordings-guard`: Refuses a capture or emulator run written into a scratch or build folder, and a brief or record pointing into one inside a worktree; recordings live in one folder outside the repo
- `emulator-in-the-library`: Refuses an emulator or interpreter written in a project's tools or tests, and a brief that asks for one there; the reference library holds it
- `catalog-entry-exists`: Refuses to tick a step that names a reverse-engineered module until the module has its catalog entry

**synth-creator**

- `app-proof`: Refuses to tick, finish or land a synth step that changed the app until fresh proofs exist from the app the user opens
- `fast-form-owed`: Sends a turn back once when a run past five minutes, or a measurement over unchanged inputs, has no bug entry naming its fast form or cache key
- `fault-logged`: Sends a turn back once when its reply admits a fault that no bug log entry records

</details>

<details>
<summary><b>94 new rules</b></summary>

**audio-core**

- `a-control-that-does-nothing-is-dimmed`: A control that does nothing in the current patch is dimmed, and follows the patch at once
- `asset-format-and-reader`: Changing an asset format is two changes: the files and the reader
- `build-only-what-the-plugin-plays`: Build only what the plug-in plays: every part of the machine gets its fate before the engine is written
- `builds-are-signed-stably`: A macOS build is signed with one stable local identity, never ad-hoc
- `census-before-the-prompt`: An edit-layer prompt prints only census text: sourced rows, every label a row, every row on one page
- `column-names`: Each functional block is a column, named at its foot
- `crash-test-the-host-lifecycle`: Before a release the plug-in is crash-tested on every path a host drives it through
- `curve-screen-drags`: A drag on a drawn curve uses one model and one time axis
- `display-echo`: The primary display echoes every touched control
- `display-expands-to-a-layer`: Every display can expand into a full-window layer for easy editing
- `displays-carry-their-scale`: Every display shows its scale, its handles and, where it fits, an assignable morph point
- `editor-gate-runs-in-a-fresh-process`: The editor gate runs each case in a fresh process
- `every-control-is-in-the-coupling-map`: Every stateful element has a coupling row: what a change reaches is read before it is made
- `host-parameter-names`: A parameter is named for the host as its design names it
- `instance-grid`: Instances of one thing sit in a selector grid, told apart by header or cell
- `interfaces-refuse-mismatches`: A shared oscillator, filter or control interface refuses a mismatch
- `keys-belong-to-the-keyboard`: The computer keyboard plays notes, and nothing else takes it, outside a text field the user opened
- `knob-gestures`: Every knob answers the same gestures
- `main-volume-knob`: Every plugin has a main volume knob, and it is never hidden
- `modulated-controls-show-it`: A modulated or automated control shows the applied value on its own ring, and the knob stays put
- `modulation-by-drag-and-drop`: Modulation is made by dragging a source onto a knob
- `modulation-overview-page`: Every synth has a modulation page in settings that shows every route
- `no-maker-name-printed`: A product never prints the hardware maker's name, logo or trademark
- `one-route-one-expression`: A route two controls can express is stored once
- `output-guard-last-stage`: Every unit's last stage is an output guard that mutes a runaway, says so, and offers a way back
- `pan-and-mix-equal-power`: On an original, pan and dry/wet are equal power
- `panel-colour-safe`: On an original, no state shows by colour alone
- `panel-icons`: The icons of a plugin panel use standard metaphors, one stroke weight, dim at rest
- `panel-surfaces`: A panel is three surface levels, no more
- `panel-tabs`: Tabs sit in one row under the panel's title, the active one in orange
- `patch-display-steps-and-opens`: The edit layer's patch display has previous and next arrows, and a click on it opens the presets page
- `release-lock`: At the first release, what a saved patch or a song depends on is locked, and only additions pass
- `section-header-and-lamp`: A sub-section starts with a header bar, and its lamp is its kill switch
- `signal-reads-left-to-right`: On an original, a panel's layout follows the signal
- `the-header-is-the-same-on-every-page`: Every page and layer has the same header, with volume, octave, patch display, FAV, SAVE and EDIT
- `ui-is-16-9-resizable`: The editor is designed on a 16:9 canvas and resizes at that fixed aspect
- `values-shown-by-their-law`: A control shows its value by its parameter's display law, and a centred control's ring starts at its zero
- `voices-spread-over-cores`: A machine one core cannot hold renders its voices on a worker pool, inside the block

**base**

- `a-closed-bug-names-its-prevention`: A closed bug names its prevention, or says why there is none
- `a-command-that-never-ends-has-a-timer`: A command that does not end by itself carries a timer
- `a-gate-measures-the-real-thing`: A gate opens, names and counts what it measures, so it cannot pass on nothing
- `a-step-cites-what-it-was-shown`: A step or a brief cites the past bugs it was shown
- `agent-model`: Every agent names its model, and Opus names its reason
- `ask-the-language-server`: A definition or a caller is asked of the language server, not searched for as text
- `chips-are-filed-once`: A chip is filed once, in the reference library; a later machine only records itself on its page
- `comment-goes-after-the-code`: A comment goes at the end of its line, after the code, never in the middle of it
- `commit-says-why`: A commit says what changed, the evidence with numbers, and the failed attempt
- `debt-gates-fail-on-rise`: A count-of-debts gate keeps a floor, fails only on a rise, names its exemptions
- `depth-is-designed`: Depth is designed once: one light, a few levels as tokens, shadows and borders from the ground
- `gates-never-move-the-cursor`: A gate never moves the user's cursor or posts input to the desktop
- `independent-work-runs-at-once`: Work that does not depend on what it waits for runs at once
- `no-elided-code`: Write every line of the code: never leave a placeholder for the rest
- `read-why-before-paying`: Before filling a gap an audit finds, read why it is there
- `repeats-become-templates`: Anything repeated becomes a template: pick the form that fits the repeat
- `second-time-is-a-tool`: The second time a step is done by hand, make it a tool or a skill before going on

**cpp**

- `cpp-a-plant-compiles-only-its-file`: A test plant compiles only the file its fault lives in
- `cpp-generators-declare-their-inputs`: A code generator runs when an input changed, and only then
- `cpp-names-are-unique-in-the-tree`: A name that several units share is prefixed with its unit
- `cpp-no-pointer-into-growing-container`: Never keep a pointer into a container that can grow

**instrument-shell**

- `a-scope-is-honest`: A scope shows the signal at a fixed scale, triggered by the engine
- `build-stamp-on-the-panel`: Every plugin shows which build it is, on its panel
- `caps-are-one-limit`: A pool's cap, its grid and its counter type are one number, and overflow is refused aloud
- `effects-have-an-audition-source`: An effects unit can be heard with no DAW: it carries its own audition source
- `maker-mark-after-the-name`: Every synth's panel and full-window layers carry the maker's mark on one line after the synth's name
- `one-owner-of-the-notes`: One owner holds the notes: exclusion between note sources lives in the state
- `patch-inspector`: A patch inspector shows the stored, live and previous value of every parameter
- `selection-never-dangles`: A selection clears when what it points at is deleted or reshaped
- `window-opens-from-the-display`: The editor opens at a size computed from the display, by one function

**js-ts**

- `ts-source-stays-plain`: TypeScript source stays plain: static imports, short lines, no embedded binaries, one sleep
- `typescript-only`: A TypeScript project gets no new .js, .mjs or .cjs source file

**midi**

- `arp-follows-the-machine`: An arpeggiator's semantics are read from the machine, never assumed
- `nrpn-and-packed-values`: An NRPN number or a packed value is decoded and written back exactly

**reverse-engineering**

- `a-field-may-be-an-index`: Before a field is read as a value, test whether it is an index, and from which base
- `catalog-entry-exists`: A step naming a reverse-engineered module is not ticked until its catalog entry exists
- `decode-from-a-proven-boundary`: A listing counts only from an address a vector or a call target reached
- `factory-banks-are-records`: A factory bank lives in the archive, and the library keeps its record: never its bytes, never its names
- `house-tools-live-in-the-library`: A disassembler or an emulator is written once, in the reference library, never inside one project
- `layout-closes-on-itself`: A layout is proved by arithmetic that closes and was not used to fit it
- `recordings-in-one-folder`: Recordings live in one folder outside the repo, never in a build or a worktree

**shell**

- `kill-only-your-own`: A script stops only the processes it started

**sound-design**

- `counter-oscillators-quantise`: A counter-clocked oscillator's pitch is an integer divisor, and the model rounds it
- `full-matrix-first`: The engine carries the machine's whole modulation matrix the day its offsets land
- `gate-both-faults`: A fix to a detector is gated against the opposite fault too
- `generator-owns-its-output`: A generator removes its own stale output
- `measure-the-placement`: A feature gets the control travel its measured audibility earns
- `measurements-are-cached-by-input`: A measuring tool does not repeat unchanged work
- `model-the-mechanism`: Model the machine's own mechanism, not a generic stand-in
- `no-unit-session-while-the-user-is-at-it`: No hardware session runs while the user is at the device, unless the conversation asks for it
- `reference-presets-are-statistics-only`: Other makers' presets are read for aggregates only
- `reset-before-apply`: The engine resets as the machine does, before every patch and at startup
- `seeds-are-hashed`: A generator derives each item's seed by hashing the run seed with the item's index

**synth-creator**

- `docs-are-current`: The generated machine documents are current, or the build fails
- `edits-paced-like-the-panel`: A unit that runs the machine's real firmware feeds it edits at its own panel's rate: newest only, in time
- `the-launched-app-proves-the-step`: A step that touches sound or UI is proved on the app the user opens, by six gates every synth has

</details>

<details>
<summary><b>8 new lesson checks</b></summary>

**audio-core**

- `processor-ends-through-the-guard`: This processor defines processBlock and names no output guard

**base**

- `a-closed-bug-names-its-prevention`: A bug closed with a cause and a fix and no word on what prevents it comes back in the next project, and the index of past bugs cannot say the kit already holds the fix (KWB-448)
- `gate-never-moves-the-cursor`: A gate that warps the system cursor or posts an OS input event takes the user's mouse while they work
- `no-elided-code`: Written source with an elided part (rest of code, existing code, implement here, a bare ..

**docker**

- `compose-restart-has-a-limit`: This restart_policy has no max_attempts, and Docker's default is unlimited retries

**js-ts**

- `typescript-only`: A project that holds typescript and the language server is read through types

**reverse-engineering**

- `disassembler-in-the-library`: A disassembler serves every machine with its processor

**sound-design**

- `reset-before-apply`: A patch applied over what the last one left carries state the machine would have cleared

</details>

<details>
<summary><b>72 new skills</b></summary>

**admiral**

- `drive-a-session-through-admiral`: Use when a Claude Code session on another machine must be driven, watched or kept in step through AdmiralMCP, when that machine's channel will not connect, or before sending it an instruction

**audio-core**

- `audit-the-panel`: Use when a panel is built or rebuilt and every control must be accounted for, or before a panel is called complete, or when a page looks finished but some controls may do nothing
- `crash-test`: Use when a plug-in nears a release or a landing crash-gate refused, when a host crashed with the plug-in (duplicate, reload, close), or when its lifecycle gate is built
- `design-the-edit-layer`: Use when designing a synth's edit layer (an editor that shows every parameter) or writing the AI image prompts for its pages, before the first prompt is written
- `mockup-studio`: Use when making a synth's edit-layer or web-page mock-ups with an image model, or when the user asks for the mock-up studio or for edit-page pictures through OpenArt
- `plan-for-speed`: Use when a hardware rebuild writes its first engine source (speed-plan-first asks for the plan) or first measures its CPU
- `review-a-panel`: Use when a panel is finished and about to be called done, at the closing review of a rebuild or a plugin, or when a brief sends a run to the house's list for a panel
- `spread-voices-over-cores`: Use when one core cannot hold a synth's worst block (cpu-gate refuses, or the CPU benchmark is over budget on one thread), or when voices, chips or parts are to render on worker threads
- `trace-couplings`: Use when a select, lamp, screen, tab, switch, list or page is added or changed, when a display shows stale state, or when a project has no coupling map yet

**base**

- `chip-search`: Use when a chip, a processor, a part number, a data sheet or a manual comes up, before reading or converting one, or when asked what a part does, where it is used, or which parts are like it
- `find-the-cause`: Use when something is broken, failing, flaky or slow and the cause is not yet known, or when a second fix for the same symptom is about to be tried
- `latest-versions`: Use when starting a new project, or adding, choosing, pinning or upgrading any library, tool, compiler, runtime, SDK, GitHub Action or container image
- `learn-as-you-go`: Use when a bug or fault was just logged and the hook says it looks like a repeat of an earlier entry, when a mistake repeats, or before closing a bug that needs a prevention
- `load`: Use when about to start a test run, a build, a fuzzer, an install or an agent, or a wave of agents, or when the machine is slow, the load is high, or a brief says to ask before a heavy command
- `parallelize-the-wait`: Use when a run, a test suite, a build or a judge takes long, when cores sit idle while work waits, when parallel-waits refuses a write or a command, or before marking a wait `in turn:`
- `workflow-bugs`: Use when something in the way the work is done goes wrong (an agent, a brief, a hook, the build queue, a test run, a tool), before fixing it
- `write-an-image-prompt`: Use when writing or revising a prompt for an AI image model

**gpu-painter**

- `painter-hover-state`: Use when a control, handle, tab, list row, key or button is added or changed in a drawn UI, when a user says something does not react under the mouse, or when a hover gate is written or fails

**instrument-shell**

- `join-the-rack`: Use when a plugin's standalone is built and ready for the owner to open, when can-the-user-open-it passes, or when a unit's rack row is missing, out of date or opens the wrong app

**midi**

- `find-the-division-table`: Use when a machine's note divisions (1/4, 1/8T, dotted) must be found in its firmware or read from its manual, and put in the right order
- `midi-from-firmware`: Use when a machine's MIDI manual or chart is missing or doubted and its firmware is open, to find which MIDI messages it honours from its receive handler
- `vendor-sysex`: Use when a machine's sysex dump, patch file or request message is read, written or sent, or a checksum, address or nibble-split value does not decode

**reverse-engineering**

- `absolute-scale-from-firmware`: Use when register words or table entries must become Hz, seconds or dB with no ear to judge, or when a firmware equate (A4 = 440), a printed range or a delay maximum is found
- `attribute-the-record`: Use when a stored patch's bytes are to be mapped to the running parameters, when a sysex spec, receive or bulk-dump handler or packer is found, or before a stored offset is named
- `boards-from-photos`: Use when a machine has no public service manual, schematic or parts list, when the search for one came back empty, or when its chips, crystals, converters or output stage have to be found without one
- `byte-reach`: Use when a patch decode needs a progress number, or when asking how much of a stored record is still unmapped
- `carve-a-bank`: Use when factory banks are to be cut out of a flash or ROM image whose record layout is known or guessed, before any bank count is stated
- `decode-a-tape`: Use when a factory bank or program exists only as cassette audio (a digitised tape, a WAV of a tape dump), before any byte of it is read
- `diff-the-revisions`: Use when more than one build, version or revision of one machine's firmware is in hand, before disassembly, or when a version label may be wrong
- `file-a-factory-bank`: Use when a factory bank, a sysex dump of presets, a patch library or a sound set arrives for a machine, or when a project needs a machine's factory sounds, before the file is read or copied anywhere
- `file-a-service-manual`: Use when a service manual, service notes, a schematic set or a parts list arrives for a machine, before its sheets or chips are read, or to ask which of its chips the library holds
- `file-into-the-catalog`: Use when a reverse-engineered oscillator, filter, envelope, LFO or effect is finished, before its step is ticked, and the project's layout.json names a synth catalog
- `find-a-sequence`: Use when stored music (a pattern, a demo song, a sequencer ROM) must be found in an image and proven
- `find-a-table`: Use when a table of values (a curve, a rate list, a pointer array, a tuning table) must be located in a firmware image and only its values, its shape or its size are known
- `find-the-base`: Use when the load address of an image, bank or blob is unknown, when jump targets and strings do not line up, or when a bank is relocated, mirrored or banked
- `find-the-checksum`: Use when a disk, tape or container carries a check value whose algorithm is unknown, before any record is called valid or any check is guessed
- `find-the-init-patch`: Use when a rebuild needs its INIT (initial, default, basic) patch, when the manual names a key combination that loads one, or before a new-patch default is written for a reproduction
- `find-the-reset`: Use when a rebuild's engine is to load patches, when a recalled patch carries state from the last one (an LFO phase, a glide), or before an engine's reset-before-apply is written
- `find-the-timer`: Use when a stored time, rate, delay or LFO speed must be given a unit, when a crystal, timer reload, counter chip or interrupt vector is found in firmware, or before any time law is fitted
- `identify-the-cpu`: Use when an image's processor is not yet proved, when a vendor name or board photo is the only evidence for the CPU, when a listing looks plausible but wrong, or before a disassembler is chosen
- `manual-is-fully-covered`: Use when the firmware pass is done and the build is about to be called complete, to check that every parameter, page and message the manual names is accounted for
- `map-the-io`: Use when a firmware's writes to unknown addresses must be named, a chip select or port map is unclear, or a hardware register has no documentation
- `place-a-bit-field`: Use when a field's byte or bit position in a record is not settled by the documents, when two readings of a layout both look plausible, or when a field's width seems to change
- `profile-the-bank`: Use when a carved bank of patch records is about to have its offsets attributed, when a record stride or count is unknown, or when an attribution needs checking against the corpus
- `prove-a-disassembler`: Use when a house disassembler has been written from a CPU manual, when a disassembler's opcode table changes, or before its listing is trusted for a naming or a law
- `re-toolchain`: Use when a work order or a reverse engineering of firmware starts, when its processors are named, or before a disassembler, an interpreter, an emulator or an oracle is written or chosen
- `read-a-floppy-image`: Use when a synth OS or bank arrives as a floppy disk image, before its files are listed or any file is read
- `read-a-fuse-map`: Use when a PAL or GAL fuse map (a JEDEC file) is in hand and the logic it holds is to be read, before any equation is written
- `read-a-patch-book`: Use when a printed patch book (a chart of drawn knobs per program) is the only or the checking source for a bank, before its settings are turned into values
- `read-a-plugin-preset`: Use when another plugin's preset file or bank format is to be decoded as a source of patches, before any field is named
- `read-an-analog-host`: Use when the firmware belongs to an analog-voice synth whose CPU (Z80 class) only streams control voltages to a DAC, and the sound's laws are not in any DSP code
- `read-the-dsp-program`: Use when a DSP program must be found, carved or read, when a host-interface register block or program-download loop appears in the firmware, or when an effect structure is decided
- `read-the-formatter`: Use when a parameter's unit, range or curve must be chosen, a display routine is found, or a manual screenshot shows a value to match
- `sample-roms`: Use when a machine has sample or wave ROMs to assemble and decode
- `trace-the-builders`: Use when a record's fields have to become engine coefficients, when a parameter's law, slot or scaling is unknown, or when the factory restore, builders or task table must be found
- `triage-the-dump`: Use when a .bin, EPROM dump, flash image, OS update or sample ROM is opened for the first time, before any name search or disassembly, or when an image repeats or is half blank

**sound-design**

- `bank-coverage`: Use when a bank is generated or finished, or when a control may never be varied across the bank's programs
- `categorise-a-factory-bank`: Use when a decoded factory bank has no categories of its own, when its programs must be filed as Pad, Bass, Lead and so on, or when a bank's Other share is large
- `compare-a-bank-on-the-unit`: Use when the user owns the real instrument and it is connected to this machine, and every voice of a bank has to be played on it and in the plug-in the same way, logged per voice and fixed by cause
- `derive-preset-values`: Use when a bank's values are to be filled and the firmware may not hold them, when a decode shows 0 percent wet across a bank, or when values come from a manual's names and keywords
- `generate-a-recipe`: Use when a new patch recipe for a kind of sound is to be generated from statistics of real patches, or when a generated bank sounds alike, repeats itself or drifts from what real patches do
- `identify-a-parameter`: Use when a stored byte or a parameter's meaning is unknown and its audible effect is to be found by rendering, before it is named in a table
- `measure-a-filter`: Use when a filter's corner, slope or resonance is to be fitted or checked from renders of an emulator, a recording or the rebuild
- `measure-a-modulation-effect`: Use when the delay, the modulation or the width of a chorus, flanger, phaser or ensemble is to be read from its audio, or when such an effect is compared with a recording
- `measure-an-envelope`: Use when an envelope's stages, a filter sweep's timing or a note's onset are to be read from renders, or when an arp's onsets are counted
- `measure-unison-detune`: Use when the detune of a unison or super saw stack is to be read from a render or a recording, or when a fitted detune comes out as zero
- `prove-choices-differ`: Use when a choice control (a waveform, a mode, an algorithm or a curve selector) is added or its options change
- `read-the-bank-for-a-missing-term`: Use when a rebuilt bank sounds dark, bright or alike though each probe passes, or when a stored byte that is zero at rest may hide a term the engine lacks
- `set-the-level-for-a-unit-run`: Use when a unit is about to be recorded in a run, or the gain, volume or chain has changed
- `set-up-a-unit-for-measuring`: Use when the user asks for a real hardware unit to be measured or recorded, or a run needs one, before the first take and again when the cables, ports, rate or interface settings change

**synth-creator**

- `can-the-user-open-it`: Use when a visible change is about to be called done, when the user is to open or launch the plugin or app, or when a build did not seem to change what runs
- `generate-the-machine-docs`: Use when a synth's reference documents (parameters, modules, routes, diagrams) are to be written, or when one drifted from the engine

</details>
<!-- generated:new-since:end -->

### Moving to 2.0

```
npm i -D @thedecipherist/claude-packs@2
npx --no-install @thedecipherist/claude-packs update
npx --no-install @thedecipherist/claude-packs doctor --strict
```

Files you edited are kept, and your own hooks are left alone. `update` prints what it switches on and what it holds back before it changes anything. Then restart Claude Code, since a session reads its hooks when it starts.
