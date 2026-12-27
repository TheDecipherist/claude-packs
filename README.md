<p align="center">
  <img src="docs/hero.webp" alt="Claude Packs: a glowing Viking smith forges a page of code on an anvil, between shields marked Rules, Hooks, Skills and Checks and a synthesizer built as a longship, with an opened circuit board on the bench" width="100%">
</p>

# @thedecipherist/claude-packs

[![npm version](https://img.shields.io/npm/v/@thedecipherist/claude-packs)](https://www.npmjs.com/package/@thedecipherist/claude-packs) [View on npm](https://www.npmjs.com/package/@thedecipherist/claude-packs) | [GitHub](https://github.com/TheDecipherist/claude-packs) | [Releases](https://github.com/TheDecipherist/claude-packs/releases)

**Jump to:** [What's new in 2.0](#whats-new-in-20) | [The mock-up studio](#featured-the-mock-up-studio) | [Start here](#start-here) | [Synths built with it](#synths-built-with-claude-packs) | [Commands](#commands) | [See what gets used](#see-which-hooks-rules-and-skills-get-used) | [Packs](#packs) | [Hooks](#the-hooks-every-project-gets) | [Questions](#questions)

AI coding agents make the same small mistakes again and again, and every fix costs a turn and tokens. claude-packs installs guardrails into a project's `.claude/` folder: **rules** that tell Claude Code how this kind of project is done, and **hooks** that refuse a bad write before it reaches the disk.

You install once. From then on Claude Code reads the rules and meets the hooks in every session, with nothing to run or remember. The files live in the repo, so the whole team gets them.

It works on a project in any language, on macOS, on Linux, and on Windows inside WSL (tested on WSL2 with Ubuntu 26.04). The machine needs Node 22, because the hooks run on it, and the project itself can be Rust, Python, Go, C++ or anything else.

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

That is the time Claude waits for the hooks, and nothing else: compiling and Claude's own thinking come on top. How it was measured, and what did not get better, is in [docs/whats-new-in-2.0.md](docs/whats-new-in-2.0.md).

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
New since 1.8.2: 30 hooks, 82 rules, 8 lesson checks, 68 skills, and 1 pack (`admiral`).

<details>
<summary><b>30 new hooks</b></summary>

**audio-core**

- `cpu-gate`: Refuses to land a branch that changed audio code without a CPU report for that code, with its worst block inside the budget
- `census-first`: Refuses an edit-layer image prompt until the census (every control, each with its manual page or firmware address) and the pages exist, every quoted label is a census row, and every row is on exactly one page
- `release-lock`: Freezes what a saved patch or a DAW song depends on at the first release (ranges, choice order, program numbers); after that only additions pass

**base**

- `toolchain-ready`: Refuses every write and command, but the install itself (`machine install`), while this machine lacks Go or a language server the project's languages need; reads still work
- `stay-inside`: Stops the session (`continue: false`, the call denied) when a call writes outside the project and outside every other git repository: /tmp and loose folders are work that left the kit's laws; another project (the kit, the reference library) is updating it and passes
- `library-first`: Refuses a chip page, a data sheet or a circuit report kept as a copy in a project, a chip filed again in the reference library under another maker's number or a package suffix (the library's own resolver answers), and a factory bank written into the library; a delete passes
- `check-before-doing`: Before a task starts (a `making:` line written into `build.md`, an Agent brief), searches the same index and prints the closest past bugs with their fixes and prevention, and which the installed kit already holds or only a newer kit does; quiet when the step or brief already cites `checked: ...` or nothing scores past the threshold
- `brief-guard-count`: Logs each brief the brief guard refused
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
- `lsp-ready`: Says which of the project's languages have no working language server on this machine, and the one command that installs what is missing; it refuses nothing
- `wsl-home`: Under WSL, says when the project is on a Windows drive (`/mnt/c`), where everything runs far slower, with the command that moves it to the WSL home; silent everywhere else

**reverse-engineering**

- `emulator-in-the-library`: Refuses an emulator or interpreter written in a project's tools or tests, and a brief that asks for one there; the reference library holds it
- `catalog-entry-exists`: Refuses to tick a step that names a reverse-engineered module until the module has its catalog entry

**synth-creator**

- `app-proof`: Refuses to tick, finish or land a synth step that changed the app until fresh proofs exist from the app the user opens
- `fault-logged`: Sends a turn back once when its reply admits a fault that no bug log entry records

</details>

<details>
<summary><b>82 new rules</b></summary>

**audio-core**

- `a-control-that-does-nothing-is-dimmed`: A control that does nothing in the current patch is dimmed, and follows the patch at once
- `asset-format-and-reader`: Changing an asset format is two changes: the files and the reader
- `census-before-the-prompt`: An edit-layer prompt prints only census text: sourced rows, every label a row, every row on one page
- `column-names`: Each functional block is a column, named at its foot
- `curve-screen-drags`: A drag on a drawn curve uses one model and one time axis
- `display-echo`: The primary display echoes every touched control
- `display-expands-to-a-layer`: Every display can expand into a full-window layer for easy editing
- `displays-carry-their-scale`: Every display shows its scale, its handles and, where it fits, an assignable morph point
- `editor-gate-runs-in-a-fresh-process`: The editor gate runs each case in a fresh process
- `host-parameter-names`: A parameter is named for the host as its design names it
- `instance-grid`: Instances of one thing sit in a selector grid, told apart by header or cell
- `interfaces-refuse-mismatches`: A shared oscillator, filter or control interface refuses a mismatch
- `keys-belong-to-the-keyboard`: The computer keyboard plays notes, and nothing else takes it, outside a text field the user opened
- `knob-gestures`: Every knob answers the same gestures
- `main-volume-knob`: Every plugin has a main volume knob, and it is never hidden
- `modulation-by-drag-and-drop`: Modulation is made by dragging a source onto a knob
- `modulation-overview-page`: Every synth has a modulation page in settings that shows every route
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
- `no-elided-code`: Write every line of the code: never leave a placeholder for the rest
- `read-why-before-paying`: Before filling a gap an audit finds, read why it is there
- `repeats-become-templates`: Anything repeated becomes a template: pick the form that fits the repeat
- `second-time-is-a-tool`: The second time a step is done by hand, make it a tool or a skill before going on

**cpp**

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
<summary><b>68 new skills</b></summary>

**admiral**

- `drive-a-session-through-admiral`: Use when a Claude Code session on another machine must be driven, watched or kept in step through AdmiralMCP, when that machine's channel will not connect, or before sending it an instruction

**audio-core**

- `audit-the-panel`: Use when a panel is built or rebuilt and every control must be accounted for, or before a panel is called complete, or when a page looks finished but some controls may do nothing
- `design-the-edit-layer`: Use when designing a synth's edit layer (an editor that shows every parameter) or writing the AI image prompts for its pages, before the first prompt is written
- `mockup-studio`: Use when making a synth's edit-layer or web-page mock-ups with an image model, or when the user asks for the mock-up studio or for edit-page pictures through OpenArt
- `review-a-panel`: Use when a panel is finished and about to be called done, at the closing review of a rebuild or a plugin, or when a brief sends a run to the house's list for a panel
- `spread-voices-over-cores`: Use when one core cannot hold a synth's worst block (cpu-gate refuses, or the CPU benchmark is over budget on one thread), or when voices, chips or parts are to render on worker threads

**base**

- `chip-search`: Use when a chip, a processor, a part number, a data sheet or a manual comes up, before reading or converting one, or when asked what a part does, where it is used, or which parts are like it
- `find-the-cause`: Use when something is broken, failing, flaky or slow and the cause is not yet known, or when a second fix for the same symptom is about to be tried
- `latest-versions`: Use when starting a new project, or adding, choosing, pinning or upgrading any library, tool, compiler, runtime, SDK, GitHub Action or container image
- `learn-as-you-go`: Use when a bug or fault was just logged and the hook says it looks like a repeat of an earlier entry, when a mistake repeats, or before closing a bug that needs a prevention
- `load`: Use when about to start a test run, a build, a fuzzer, an install or an agent, or a wave of agents, or when the machine is slow, the load is high, or a brief says to ask before a heavy command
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

## Synths built with claude-packs

Six of my own instruments and effects, each built by Claude Code inside a project the kit was installed in. Every picture is drawn by the plugin's own code, not a mock-up. Some are still in development, and their repos are private for now. Most open on the machine's own front panel, and an Edit layer on top of it shows every parameter on pages.

### Matrix-12

The Oberheim Matrix-12. The firmware of the main CPU and of the voice board is ported to C++ and checked byte for byte against a 6809 emulator running the real ROMs. The analogue voice is modelled from the schematics and the chips' data sheets. The Edit layer has six tabs, a modulation matrix of twenty routes you can draw as wires, and a rack of 30 kinds of effect.

<p align="center"><img src="docs/synths/matrix12/panel.webp" alt="Matrix-12: the front panel drawn in code, with the two displays, the page select diagrams and the keyboard" width="100%"></p>

| | |
|---|---|
| <img src="docs/synths/matrix12/edit-sound.webp" alt="Matrix-12 Edit layer, SOUND: two oscillators, the filter with its fifteen modes, envelopes, LFOs, tracking and ramps"> | <img src="docs/synths/matrix12/edit-matrix-flow.webp" alt="Matrix-12 Edit layer, MATRIX in flow view: modulation sources wired to oscillators, filter and amplifier"> |
| <img src="docs/synths/matrix12/edit-effects.webp" alt="Matrix-12 Edit layer, EFFECTS: a rack with chorus, delay, EQ and reverb, and the list of effects to add"> | <img src="docs/synths/matrix12/edit-presets.webp" alt="Matrix-12 Edit layer, PRESETS: the bank browser with categories, tags and a preview of the patch"> |

### V-Synth GT

The Roland V-Synth GT, from its OS 2.00 firmware. The firmware was read twice, first with the project's own tools and then in Ghidra, and each pass checked the other. The touch screen on the panel is the machine's own, drawn from that firmware. The Edit layer has eight pages with 604 controls over the 6,630 parameters a patch stores.

Ten instances of it open and playing at the same time in Ableton Live use only 30% CPU: [watch the video](https://www.facebook.com/share/v/1CkbGste9d/).

<p align="center"><img src="docs/synths/vsynthgt/panel.webp" alt="V-Synth GT: the front panel with the touch screen showing patch 001, the D Beam, the pad and the keyboard" width="100%"></p>

| | |
|---|---|
| <img src="docs/synths/vsynthgt/edit-sound.webp" alt="V-Synth GT Edit layer, SOUND: oscillator, modulator, COSM filter and amplifier of one tone"> | <img src="docs/synths/vsynthgt/edit-modulation.webp" alt="V-Synth GT Edit layer, MODULATION: the matrix control and the multi step modulator"> |
| <img src="docs/synths/vsynthgt/edit-effects.webp" alt="V-Synth GT Edit layer, EFFECTS: the routing, tone effect, chorus and reverb"> | <img src="docs/synths/vsynthgt/edit-presets.webp" alt="V-Synth GT Edit layer, PRESETS: the patch list and the tone list with their categories"> |

### Supernova II

The Novation Supernova II Pro-X rack. The voice and effects code is ported from the Rack OS V2.0 firmware one instruction at a time, and checked against an oracle. The Edit layer has eight pages that place all 455 parameters on 637 controls.

A couple of its sounds playing in Ableton Live: [watch the video](https://www.facebook.com/share/v/1GoKtLVDE4/).

<p align="center"><img src="docs/synths/supernova2/panel.webp" alt="Supernova II: the rack's front panel with its display and the oscillator, filter, LFO, envelope and effects sections" width="100%"></p>

| | |
|---|---|
| <img src="docs/synths/supernova2/edit-sound.webp" alt="Supernova II Edit layer, SOUND: oscillators, filter, envelopes and LFOs"> | <img src="docs/synths/supernova2/edit-matrix.webp" alt="Supernova II Edit layer, MATRIX: every modulation depth in one grid"> |
| <img src="docs/synths/supernova2/edit-effects.webp" alt="Supernova II Edit layer, EFFECTS: distortion, EQ, comb filter, routing, chorus, delay, reverb and pan"> | <img src="docs/synths/supernova2/edit-arp.webp" alt="Supernova II Edit layer, ARP: play settings, the sixteen steps of a pattern and the note options"> |

### Collider

The Source Audio Collider delay and reverb pedal, with five delays and seven reverbs. A translator turns the firmware's own DSP programs into C++ when the plugin is built, and a test holds that C++ to an interpreter of the same programs: 144 of 144 traces match with 0 samples different.

| | |
|---|---|
| <img src="docs/synths/collider/editor.webp" alt="Collider: the pedal's face with its six knobs, the engine selector and the two footswitches"> | <img src="docs/synths/collider/edit.webp" alt="Collider Edit layer, SOUND: slot A with a delay, slot B with a reverb, and the routing between them"> |
| <img src="docs/synths/collider/edit-presets.webp" alt="Collider Edit layer, PRESETS: the bank of 128 presets, the selected preset and the slot presets"> | |

### Bandwarp

My own design, not a copy of any hardware: a stereo filter effect. The sound goes through a drive section into one of five filters with up to five resonant peaks, then into a rack of 30 kinds of effect. Six LFOs, six envelopes, an envelope follower and pitch tracking move it.

<p align="center"><img src="docs/synths/bandwarp/panel.webp" alt="Bandwarp: the main panel with the twelve LFOs on the left, the filter curve in the middle, and the body and output cards on the right" width="100%"></p>

| | |
|---|---|
| <img src="docs/synths/bandwarp/effects.webp" alt="Bandwarp, EFFECTS: a rack with reverb, chorus and compressor, and the list of effects to add"> | <img src="docs/synths/bandwarp/routing.webp" alt="Bandwarp settings, ROUTING: the signal flow as blocks in lanes that can be dragged"> |
| <img src="docs/synths/bandwarp/modulation.webp" alt="Bandwarp settings, MODULATION: every LFO and envelope in one table with its destinations"> | <img src="docs/synths/bandwarp/morph.webp" alt="Bandwarp settings, MORPH: a pad that moves four controls at once, each with its own range"> |

### Sub 37

The Moog Sub 37, built from its OS 1.1.0 firmware. Where the owner's manual and the MIDI charts say which way a control goes, the firmware settles the law behind it. I also worked from photographs of my own Sub 37 and from oscilloscope measurements of its sound. It has 88 parameters, and the panel is measured off Moog's front-panel artwork. It has no Edit layer: like the machine, everything is on the panel.

<p align="center"><img src="docs/synths/sub37/panel.webp" alt="Sub 37: the front panel with the arpeggiator, two modulation buses, oscillators, mixer, filter and envelopes" width="100%"></p>

The names of the machines belong to their makers. None of these projects is affiliated with or endorsed by Oberheim, Roland, Novation, Source Audio or Moog.

## Featured: the mock-up studio

An image model draws an editor page for a synth, and it gets small things wrong. A label is spelled another way, a row grows an extra knob, a control the machine really has is missing. The mock-up studio is a small web page that runs on your own machine and keeps that in check. It reads the synth project's own census (every control the machine has) and its page plan, writes the image prompt for each editor page from them, checks the prompt, and generates the picture through the OpenArt MCP.

It is the skill `mockup-studio` in the `audio-core` pack, so every synth project that has the pack has it (the `synth-creator` configuration includes it). It is for anyone building a synth or an effects unit with Claude Code who wants edit-page pictures that match the machine, and who has an OpenArt account, because every picture costs OpenArt credits.

I built it for two reasons:

- **The prompt and the picture are held against the real controls.** Every control on a page is a row with its label, range, start value and manual source, and the prompt checks refuse a printed word that is no census name, section, setting or tab.
- **A fix touches one section.** Once a picture is approved and made the base, a change is an edit of that picture for ONE section with everything else kept pixel for pixel, so you stop re-rolling the whole page to fix one knob.

### Set it up

1. **Have the pack.** A project made with the `synth-creator` configuration has `audio-core`. Any other project takes it with `add audio-core`.
2. **Add the OpenArt MCP to Claude Code:**

   ```
   claude mcp add --transport http openart https://mcp.openart.ai/mcp
   ```

3. **Sign in.** Run `/mcp` in Claude Code, pick `openart`, and sign in. OpenArt asks for your account in the browser (OAuth). There is no key to copy and no environment variable, unless the server itself asks for one.
4. **Load the tools.** Restart the session, or reconnect the server in `/mcp`, so the `openart_*` tools show up.
5. **Open the studio.** In the synth project, run `/mockup-studio`.

At the start the skill looks for five tools: `openart_generate_image`, `openart_model_list`, `openart_model_form_get`, `openart_model_cost` and `openart_creation_wait`. If they are deferred it searches for them. If they are missing it says so in one line, with the `claude mcp add` command, the sign-in and the restart. The studio still runs without them: the census, the prompts and the checks work, and generation waits until the tools are there.

The studio needs the census first. It reads `docs/editor/census.md` and `docs/editor/pages.md` (steps 1 to 3 of `design-the-edit-layer`), `design/shape.json` for how many of each instance a page has, and `data/params.csv` for which controls are mapped. The census may carry the optional columns `label`, `start` and `param`. Each of these places can be moved under `"mockup"` in `.claude/layout.json`.

Then Claude runs `node .claude/tools/mockup.mjs start` and gives you the address it prints, with its token in it. Open that in a browser.

Before your first click, Claude posts OpenArt's own lists to the studio: `openart_model_list`, then `openart_model_form_get` for each Nano Banana model (and any model you name). That spends no credits. The studio offers only models, aspects, sizes and qualities that came from those lists, and it refuses a setting the model does not have.

### What you see

**The pages.** The left side lists every page from the page plan, plus any web page you add. Each shows how many controls it has, how many you have marked as seen in a picture, how many prompt checks fail, and how many pictures are approved or waiting for you.

**The control table.** Each page lists its controls by section, one row each:

- the label as it will be printed, and the census name
- the kind, the range and where the control should start
- the source, the manual page or table the row came from
- mapped or not, from `data/params.csv` (by name, or by the census's `param` column)
- whether the approved picture shows it: you mark each control as shown, missing or wrong

**The prompt, in sections.** A page prompt is built from six parts: the main style (the medium, the colours as measured `#RRGGBB` values, the materials), the header, the tabs, the main part (the sections and their controls), the footer, and the hard rules. The style, header and hard rules are shared by every page, and one page can override them. The tabs, main and footer belong to the page. The first version of each is written from the census. Every save you make is a new version with a note, and none is lost. The assembled prompt sits next to its checks, and the studio also writes the prompt to `docs/editor/prompts/mockup/<page>.md` before it shows it.

**The checks.** Built in: `colours`, `invented-label`, `full-name`, `label-length`, `repeated-label`, `uncounted-row`, `value-box`, `gloss`, `arrows`, `negation`, `dash`, `missing-control`, `section-missing` and, for an edit, `edit-scope`. A project can use its own checker instead (`"mockup": { "check": "<command>" }`, given the prompt in `$MOCKUP_PROMPT_FILE` and the page in `$MOCKUP_PAGE`), or switch a built-in one off with `"off"`, with the reason written in its decisions. When a check fails you fix the prompt.

**Web pages.** "Add a web page" makes a page with its own parts, drawn as a tall 9:16 full-page capture.

### How a click reaches OpenArt

An MCP tool can only be called by Claude in the session, never by a web server. So the page does not call OpenArt. A click queues a job, and the Claude session works the queue:

1. Claude runs `node .claude/tools/mockup.mjs watch` as a background job. It ends the moment the page queues a job (or says `idle` when its timeout runs out, 3000 seconds by default), and prints the job.
2. Claude does what the job says with the OpenArt tools and posts the answer back with `mockup.mjs done`, or `mockup.mjs fail` with the reason, which the page then shows.
3. Claude starts `watch` again.

**Every generation shows its cost first.** A click asks for the cost: Claude calls `openart_model_cost` for that model, aspect, size and quality, and the page says "This spends about N OpenArt credits" and waits. Only a confirmation of that number queues the picture. The server refuses a generation whose cost it does not know, or whose confirmation names another number, so your credits are spent only on your click.

**The reference picture is attached for you.** A page prompt attaches the one approved picture you marked "Use as style picture", alone. Until there is one, the first picture is made from the words alone. An edit attaches the page's approved base. Claude sends the job's prompt exactly as written, with OpenArt's prompt enhancer off.

**Approve, decline, regenerate.** Each picture shows its model, aspect, size, quality and credits, and the exact prompt it was made from. Approve or decline it, or regenerate it with the same prompt and settings. An approved picture can be made the page's base ("Make base") or the style picture.

**Edits of one section.** With a base, the edit form takes a section and the change. It writes the edit prompt ("Change ONLY the section headed ..., everything else stays pixel for pixel"), checks it, and then goes through the same cost and confirmation.

**The defaults.** An edit page is 16:9 at 4K on the newest Nano Banana model OpenArt lists (the model's own id, from the list, never one written into the kit). A web page is 9:16 at 2K. If a model has no 4K, the studio takes the nearest size it does have. You can change the model, aspect, size and quality of any picture, from OpenArt's own lists.

### What is saved where

- **In git:** the state file `docs/editor/mockup.json` (every version of every part, and each picture's exact prompt, settings, references, credits and verdict) and the prompt documents in `docs/editor/prompts/mockup/`. Commit them by name after a session of work.
- **Out of git:** the pictures, in `design/reference/mockup/`. Keep that folder in `.gitignore`.

The studio listens on 127.0.0.1 only. Every call needs the token from the address that `start` printed, and a request whose Host is not this machine is refused, so no other page open in your browser can drive it.

### The commands

`node .claude/tools/mockup.mjs <command>`, with `--dir <project>` when you are not in the project:

| Command | What it does |
|---|---|
| `start [--port N]` | Starts the studio in the background and prints its address |
| `stop`, `status` | Stops it (the state is saved), or says whether it runs |
| `watch [--timeout S]` | Waits for the next job and prints it |
| `done <job> --credits N` | Answers a cost job |
| `done <job> --url U` | Answers a generation with each picture's address, or `--file F [--url U]` for files already on disk |
| `fail <job> "<why>"` | Marks a job failed, with the reason shown on the page |
| `models <file>` | Posts OpenArt's models, sizes and qualities |
| `style <picture> [--url U]` | Uses a picture on disk as the style picture |

You will mostly not type these. Claude runs them, and you work in the browser.

## Getting started

Claude Code on its own is fast, and it forgets. Each session starts cold, the same mistakes come back, code gets written twice, and "done" means it says it's done. The kit gives a project what a good team has:

- **Mistakes stop at the write.** A hook refuses a bad write before it reaches the disk, and says why. You don't find it in review, because it never landed.
- **Nothing gets written twice.** Copies, near copies and functions made again are refused, with what differs between them, so repetition turns into one template.
- **The project remembers.** The plan, the bugs and the decisions live in plain files in the repo, so a new session picks up where the last one stopped.
- **Every bug makes it stronger.** A bug starts with a test that fails for it, and the fix can become a check that refuses that mistake from then on.
- **"Done" gets measured.** A step finishes on a test or a number. A gate is seen to fail on a planted fault before anyone trusts it.
- **You can see what works.** Every call and refusal is logged, so you can tell which hooks earn their place.
- **It can build on its own.** Give it a work order and it runs session after session with nobody there, deciding as it goes and writing down every choice. A whole plugin, firmware map to finished panel, was rebuilt this way overnight.

There are three ways in:

| You have | Do this |
|---|---|
| A brand new idea | `new <name>` sets up the folders, the plan, the bug logs, git and the kit |
| An existing repo | `suggest`, then `init --auto`, then `scan` and `fix` for what is already wrong |
| A big job to hand over | `workorder <name>`, write the steps, and [let it build on its own](#let-it-build-on-its-own) |

The commands are in [Start here](#start-here).

### From an idea to a finished app

Write the plan first, then the design, then hand both to Claude Code.

1. **Add the planner to claude.ai, once.** `npx @thedecipherist/claude-packs planner-skills --zip dist/` writes one zip per skill: `workorder-writer` (the interview), `start-a-build` (the hand-over), `ui-mockup` (the design pictures), and `design-a-preset` and `synth-cost` from their packs, as the build has them. Upload each in claude.ai ([Installing the skills in claude.ai](#installing-the-skills-in-claudeai)). The planning half lives in claude.ai; no project installs these three.
2. **Write the work order in claude.ai, with Fable on High.** Say "I want to build a synth". The interview goes in nine stages, shown at every step: what you are making, what it does, what you have, how it looks, how it is built, the steps, the pictures, the check, the set-up. Every question is one of two: what are you making, and what makes it done. It researches between questions, recommends with every choice, turns the sounds you want into what the synth needs (`design-a-preset`), keeps a running cost against the CPU budget (`synth-cost`), starts from the kit's template (`plugin`, `rebuild` or `generic`) and writes the order's install block. Plan in claude.ai, not Claude Code: claude.ai is great at research, and Claude Code is eager to start coding.
3. **Make the design once the order is complete.** `ui-mockup` writes the prompt for each screen in bands, renders it with the OpenArt connector when claude.ai has it (else you take the prompt to [openart.ai](https://openart.ai)), with Nano Banana Pro, every picture 16:9, iterated until you like it, and approves a render only when it passes six checks: counts, depth, alignment, readability, live parts, clutter. The panel is never prototyped in HTML: the picture is the design, and the build draws it in code.
4. **Hand it to Claude Code.** `start-a-build` prints every command filled in: `new <name> --from <order>` (the kit installed from the order's install block), `workorder <name> --template <t>` for the runner files, the order saved over `docs/workorders/<name>/workorder.md`, the pictures in `design/reference/`, and `workorder check <name>`, which refuses an order that cannot finish. Then type `Run docs/workorders/<name>/PROMPT.md` in Claude Code, or [let it run on its own](#let-it-build-on-its-own).

## See it work

A new Rust crate, and one command (the install prints more; this is the line that counts):

```
$ npx @thedecipherist/claude-packs init --auto
Packs: base, rust. 367 files managed, 34 rule paths refreshed.

$ git status --short
?? .claude/
?? .gitignore
?? CLAUDE.md
?? bugs.md
?? build.md
?? clippy.toml
?? docs/
?? workflow-bugs.md
```

Then Claude tries to write this into `src/parser.rs`:

```rust
pub fn parse(text: &str) -> u32 {
    text.parse::<u32>().unwrap()
}
```

The hook refuses it, and the file is never written. Claude gets this back:

```
BLOCKED by lesson-checks in src/parser.rs: this edit brings back a known bug.
  [rust-unwrap-in-library] A failure the caller could handle becomes a panic with no reason. Return it with `?`, or say why it cannot happen with `.expect("...")`.
      text.parse::<u32>().unwrap()
      see .claude/rules/rust-errors-are-returned.md
```

Claude reads the reason, returns a `Result`, and the write goes through. Nobody had to catch it in review.

## How you use it

**1. Install, once.** One command writes the rules and hooks into `.claude/`. The npm package is only the installer and updater: what does the work is the files it leaves in your project.

**2. Work as usual.** Use Claude Code the way you already do. It reads `.claude/` at the start of every session, and the hooks run on every write.

When a new version comes out, `update` brings it in. A new law waits until you [switch it on](#what-an-update-switches-on).

## Start here

In a Node project, add the kit as a dev dependency, so the team gets the same version:

```
npm i -D @thedecipherist/claude-packs
npx --no-install @thedecipherist/claude-packs suggest      # which packs this project needs, and why
npx --no-install @thedecipherist/claude-packs init --auto  # install exactly that
npx --no-install @thedecipherist/claude-packs scan         # everything already wrong, on a copy of the project
npx --no-install @thedecipherist/claude-packs fix          # the scan as a work order: .claude/fix-plan.md
```

In any other project there is no `package.json` to add it to, so leave out `--no-install` and npx fetches the kit:

```
npx @thedecipherist/claude-packs suggest
npx @thedecipherist/claude-packs init --auto
```

Then tell Claude to work through `.claude/fix-plan.md`. The `fix-from-scan` skill says how.

A brand new project starts with `new <name>`: the house files, a git repo and the kit in one step. On an existing repo, the install adds the top-level folders your source is in to the layout, so the rules reach your code wherever it lives, and `folder-law` keeps new code inside those folders from then on.

`scan` is safe to run before installing anything: it works on a copy in a temp folder and never writes to the project. `suggest` only reads: file names, dependency and config files, and the README and docs of a project with no code yet.

## Install one pack

You don't have to take what `suggest` finds. Name the pack yourself:

| You want | Command |
|---|---|
| One pack, in a project with nothing installed yet | `init mongo` |
| Several packs at once | `init rust docker ci` |
| One more pack, in a project that already has the kit | `add docker` |
| A pack out again | `remove docker` |
| A stack's whole set | `init rust-app` (see [Presets](#presets)) |
| To see what there is | `list` |

Each of these goes after `npx @thedecipherist/claude-packs`, or `npx --no-install @thedecipherist/claude-packs` where the kit is a dev dependency.

A few things are worth knowing:

- **`base` always comes too.** It holds the hooks that run every pack's checks, so no pack works alone. `writing` and `hook-proof` come with every configuration as well.
- **A pack has to fit the project's configuration.** `add` refuses one that doesn't, and lists what fits. `config <name>` switches.
- **In a folder with no code yet,** name the configuration, or the kit has to guess it from the pack: `init mongo --config node`. In a project with code, `init <pack>` uses the configuration `suggest` finds.

## What is whose

Some of what you will see in `.claude/` is Claude Code's own, and some only works through the kit's hooks:

| Part | Whose | What it does |
|---|---|---|
| `CLAUDE.md` | Claude Code | Read at the start of every session |
| `.claude/rules/` | Claude Code | Short laws. One with `paths:` loads only when Claude touches a matching file |
| `.claude/skills/` | Claude Code | Steps for one job. The description is always loaded, the body when it is needed |
| `.claude/settings.json` | Claude Code | Registers the hooks |
| `.claude/hooks/` | The kit | The scripts Claude Code runs on a tool call |
| `.claude/checks/` | The kit | Patterns the `lesson-checks` hook reads |
| `.claude/layout.json` | The kit | Which folder holds what |
| `.claude/tools/` | The kit | Helpers its skills and gates run |
| `.claude/claude-packs.lock.json` | The kit | What is installed, with a hash per file |

## What a project keeps

Claude forgets between sessions, so everything worth keeping lives in files. `new <name>` starts them, and the rules keep them true:

| File | What it holds | Why it helps |
|---|---|---|
| `CLAUDE.md` | How this project works, read at every session's start | Claude starts each session knowing the layout and the laws |
| `build.md` | The plan: what is in progress, each step's `making:` line, and a log of what landed | Work resumes from the file, and a step is ticked only when it was measured |
| `bugs.md` | Every bug, logged before it is fixed, then closed with its cause, its fix and the test that now catches it | The same bug can't quietly come back |
| `workflow-bugs.md` | Faults in the process itself: a hook, a tool, a test run | The workflow improves too, with the evidence written down |
| `docs/versions.md` | Each dependency, with its latest version and when that was checked | No pinned version comes from memory |
| `design/shape.json` | Each concept, as one or many | "Slot 2" never gets hard-coded where there are four slots |
| `.claude/hooks.log` | Each hook's time on every call | `doctor` goes red for a hook that got slow |
| `.claude/logs/events.jsonl` | Every tool call and what each hook said | `logs` shows which hooks earn their place |
| `.claude/logs/refusals.jsonl` | Every refusal with its reason, then a verdict: right or wrong, and why | Wrong refusals get found and fixed, so the laws improve on evidence |
| `.claude/logs/crashes.jsonl` | Every hook that crashed | A broken guard can't fail quietly |

Logs are never cleared: a full one moves to `.claude/logs/` under a dated name. So the project keeps its own history, and a lesson from one bug can become a [lesson check](#add-your-own-rule) that holds for good.

## How it is tested

The kit is strict about what counts as proof:

- **A bug fix starts red.** Write the smallest test that shows the bug and see it fail for that reason, then fix the code (`bug-fix-starts-red`).
- **A test has to be able to fail.** A gate is shown red on a planted fault, a mistake put in on purpose. A test that can't fail proves nothing.
- **Anything used twice is tested once.** Behaviour is tested on the template, with one quick pass proving every instance really is that template (`test-the-template-once`).
- **While working, run only what the change reaches.** The `pick-tests` skill picks them, so a small change never costs a full run.
- **The gate before landing is the tests the branch's changes reach; the whole suite runs only when the user asks.** `suite-once` refuses a whole-suite run otherwise, so it can't be run again and again in place of thinking.
- **Finished work lands.** Green work is merged to the trunk and pushed in the same turn (`land-branch`), and it isn't called landed until the remote agrees.
- **The guards are tested too.** Every hook has a `--selftest`, every lesson check proves its `bad` and `good` example, and `doctor` runs them all.

## The status line

Every project with the kit shows, under the prompt, what is working and where it is:

```
claude-packs 2.1.6 | opus md | CTX 41% (1.0M) | 5h 38% | 7d 81%
⎇ work/panel ✱3 ↑1↓0 | Edit src/ui/Panel.cpp | $ npm run test:changed
BANDWARP               ███████████░░░░░░░░░  55%  34 of 76 items left · W3b The cluster · 4 agents  ⚙ 30 proc · 3.6 cpu · 1.8G ram
```

The first field is the kit version the project runs. Then the model and its effort (red if a fallback swapped it from the one you pinned), the context used, and the 5h and 7d quotas on a subscription or the session's cost on API billing. The second line is the branch, the last tool and the last shell command.

Below them is one row for every project with an unattended run on the machine: its progress, the step the lead is on, how many agents it has, and the processes, cores and memory they use together. A project's percent counts each agent's own progress, so it moves with every item an agent finishes, not only when the lead merges.

The agents themselves are in `status` and in `top`, the full-screen monitor. Each has a row there that says:

| Symbol | What it says |
|---|---|
| `♥ 12s` | its last heartbeat: the hooks record every tool call the agent makes, before and after, so this is how long ago its last one was. `♡` means the project's install has no heartbeat hook yet |
| `⚙ 13 proc · 1.3 cpu · 322M ram` | what really runs in its worktree now: processes, cores, memory. `queued`: its build waits for a slot of the build queue. `⚙ 0 proc`: nothing runs there, it is thinking or reading |
| `READ`, `WRITE`, `RUN`, `AGENT` | its last action and what it worked on; `⟳` while that call still runs |

An agent turns red when it is stuck by the evidence: no tool call for 5 minutes, or a call that still runs with nothing working in its worktree. The runs are checked in the background every 30 seconds, so the bar never waits.

`init` and `update` wire it into `.claude/settings.json`, served by the Go proxy (or by `.claude/tools/statusline.mjs` with the proxy off), where the project has no status line; one you already have is kept. `"disable": ["tools/statusline.mjs"]` in `layout.json` takes it out.

A run on another machine shows here too. List the machines in `~/.config/claude-packs/remotes.json`:

```json
{ "remotes": [ { "name": "mac", "ssh": "mac", "dir": "~/projects/shop" } ] }
```

`ssh` is the host as your `~/.ssh/config` names it, with a key, since nothing waits for a password. `dir` is a project on that machine whose kit answers. Each refresh asks every machine for its `status --json`, so its processes, cores and memory are measured there, and its rows read `MAC: SHOP`. A machine that cannot be reached gets a red row that says so.

## Let it build on its own

A work order is a written brief that a project can build from with nobody there. It suits anything that takes many sessions: a new product, a port, a big migration, a rebuild from a spec.

```
npx @thedecipherist/claude-packs workorder billing
```

That writes three files to `docs/workorders/billing/`:

| File | What it is |
|---|---|
| `workorder.md` | The steps. This is the part you write |
| `PROMPT.md` | How to run: take the recommended choice, never stop to ask, record every decision, resume from `progress.md` |
| `run.sh` | Starts session after session until the work is done |

`--template` picks the steps it starts from: `generic` (the blank ones, and the default), `plugin` (a new synth or effect, with the house's decisions written in: the stack, the gates and the chart first, the parameter table before any DSP, one step per sound part, the panel from the approved render, presets, the audit, a named list of hosts) or `rebuild`. The template is a choice, never read from the project's configuration, since a new synth and a rebuild share one. `workorder <name> --template rebuild` writes the steps of a hardware instrument rebuilt as a plugin: the sources, the firmware map, a blind second pass in Ghidra, the firmware run as the oracle, the parameter layer, the engine, the panel drawn in code, the gates and a report. Four rebuilds taught it, and its `[if ...]` steps fit an analogue voice, a digital engine or a real unit you can record.

Write the steps with Claude, and the `write-a-workorder` skill keeps them honest. What makes one work:

- **Say what finished looks like,** and what is known and not known, so no report claims more than the work shows.
- **List every source by path.** A run can't ask where something is.
- **Put proof before what depends on it:** find out, prove it, then build on it.
- **End every step with "Done when:"** and a number or a test. "Works" can't be measured, so it can't finish.

```markdown
## W2. The import

1. Read every record in `data/orders.csv` into the schema of W1.
2. Reject a bad row by name, with its line number. Never skip one silently.

**Done when:** all 41,206 rows of the sample load, the 12 known bad rows are each rejected with the right reason, and a planted bad row turns the test red.
```

Before it runs, `workorder check billing` reads the order the way the run will and refuses what would stop it halfway, naming each: a placeholder left in angle brackets, a step whose "Done when" holds no number and no path to a test, a skill it names that the project has not installed (with the pack that brings it), and a red `doctor --strict`. An order with no install block gets a warning. `run.sh` and `PROMPT.md` run it before the first session and start nothing on a refusal.

`status` shows where each run stands, every so many minutes with `--watch 15`:

```
BANDWARP                 [█████████░░░░░░░░░░░]  47%   40 of 76 items left, 4 agents
  > dsp        > W3b The cluster          [████░░░░░░]  40%   SPACING modes against the reference
  > panel      > W8 The main panel        [██░░░░░░░░]  20%   the screen markers
```

The unit is the item: a step's numbered items plus one for its Done when. A run keeps `status.json` beside its order and each agent keeps `agents/<name>.json` in its own worktree, as `PROMPT.md` tells them; an order without them is counted from its `progress.md` lines.

An order carries its own set-up as one fenced block with the info string `claude-packs`, in the kit's own keys: `configuration` and `packs` as `init` takes them, and the layout keys a project owns (`enable`, `looks`, `guards`, `commands`, ...). `init --from docs/workorders/billing/workorder.md` installs from it: the configuration and packs, then those keys written into `.claude/layout.json`, then an update. `new <name> --from <order>` does the same for a new project. A key the kit does not read is refused by name, and nothing is installed.

````markdown
```claude-packs
configuration: synth-creator
packs: cpp, audio-core, instrument-shell, midi, sound-design
looks:
  - name: panel
    reference: design/reference/panel.png
    code: ["src/ui/**"]
```
````

To run it, type `Run docs/workorders/billing/PROMPT.md` in Claude Code and watch, or leave it going with `bash docs/workorders/billing/run.sh`. Everything lands in files as it goes: `progress.md` line by line, `decisions.md` with each choice so you can overturn it, `bugs.md`, and a report with counts at the end. If a session ends, the next one picks up from `progress.md`, and it stops on a `DONE` file.

**Read `run.sh` before you use it.** It runs Claude with permission prompts off, because nobody is there to answer. The hooks still judge every write, but use it only on a project you trust, in a repo you can roll back.

The `run-a-workorder` skill holds the run's half: the check before the first session, how to start it and leave it, what to watch, and how to change it. To change a run in progress, edit its `PROMPT.md` and commit it. A run won't act on an instruction it can't trace to its order or to you, so a file dropped beside it is ignored on purpose.

## Installing the skills in claude.ai

```
npx @thedecipherist/claude-packs planner-skills --zip dist/
```

writes `dist/<skill>.zip` for each of the five skills, each its `SKILL.md` and its reference files and nothing else. In claude.ai, upload each zip as a skill (Settings, then the skills section; the place varies by plan, so follow the app). Start a chat and type "I want to build a synth". If `workorder-writer` does not start the interview, its description did not match; open an issue with the sentence you typed.

`planner-skills` with no flag prints them, and the project-layout skill per configuration; `--out <dir>` writes those. The planner's skills live in the kit's `planner/` folder, and the two pack skills come from their packs as they are, so a law changed in its pack is the planner's at the next bundle.

## Questions

**Do I need a Node project?** No. Node 22 has to be on the machine, and that's all. The kit has configurations for C++, Go, Python, Rust and Node, and `base` for anything else.

**Which Claude apps does it work in?** Claude Code, in the terminal and the IDE extensions. Hooks and rules don't work in Claude Desktop or a normal Claude chat: neither reads a project's `.claude/` folder.

**What does it cost in tokens?** A Rust install loads about 5,400 tokens when a session starts (an estimate, at four characters a token): the `CLAUDE.md` block, 13 rules with no `paths:` and 34 skill descriptions. The `making` hook adds about 107 tokens to each prompt, and `doctor` prints that figure for your project. Rules with `paths:` and full skills load only when they are needed. The other hooks run outside the model, so they cost nothing unless they refuse.

**Global or per project?** Per project. Claude Code also reads `~/.claude` for every project and `CLAUDE.md` from parent folders, and the project's own files are the most specific. The kit writes to `~/.claude` only if you run `global add`, which installs [three shell pieces](#the-global-part-exactly-three-pieces).

**Is it for one person or a team?** Both. The files live in the repo, a dev dependency pins the version, and a team can keep [its own packs](#custom-packs-share-your-own-with-your-team) in its own git repo.

**Can I turn a check off?** Yes: name it in `layout.json` `"disable"`, as in `"disable": ["checks/rust-unwrap-in-library.json"]`, and run `update`.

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

## Words

| Word | What it means |
|---|---|
| Pack | A folder of rules, checks, hooks and skills for one subject: `rust`, `mongo`, `docker` |
| Configuration | A kind of project: which packs fit it, its folders, and what counts as source. A project has one |
| Preset | A named list of packs, so `init rust-app` installs four at once |
| Profile | A ready-made `layout.json` for a known project shape, taken with `init --profile` |
| Layout | `.claude/layout.json`: which folder holds what, and which rules apply where |
| Rule | A short law in `.claude/rules/`. It tells Claude, and refuses nothing |
| Lesson check | A pattern with a `bad` and a `good` example. It refuses an edit that adds a match |
| Hook | A script Claude Code runs on a tool call. It can refuse the call |
| Skill | The steps for one job, loaded when the job comes up |
| Plant | A fault put in on purpose, to prove a hook or a gate catches it |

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

## Packs

`list` shows every pack and preset, with its version and author. `base`, `writing` and `hook-proof` come with every configuration.

<!-- generated:packs:start -->
| Pack | For | Rules | Checks | Hooks | Skills |
|---|---|---|---|---|---|
| `admiral` | Driving a Claude Code session on another machine through AdmiralMCP: the channel set up and proved, one instruction per message, its events read as data, both sessions kept in step. | 0 | 0 | 0 | 1 |
| `ai` | Code that calls a model: SHA-256 boundaries on untrusted input, explicit keys, model ids from config. | 2 | 4 | 0 | 0 |
| `audio-core` | Any JUCE synth or effect: realtime safety, DSP quality, state, parameters, performance. | 81 | 13 | 6 | 13 |
| `base` | Universal engineering every configuration gets: the git laws, the line limit, the folder and placement laws, the shape law (shape-law, brief-guard, making, making-check), once-only, lesson checks, secrets-guard and the untrusted-content boundary. | 42 | 11 | 47 | 22 |
| `ci` | CI: every language in the repo is built and tested, actions and tools are pinned, and permissions are stated. | 2 | 2 | 0 | 0 |
| `content-site` | Sites that publish: blogs, docs and marketing pages. | 4 | 3 | 0 | 1 |
| `cpp` | Any C++ project: what is repeated becomes a template, in the forms C++ has for it (a factory, a shared header, a table and a loop, a class template), gates and probes share one reader, and the library does the finding. | 12 | 14 | 1 | 2 |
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
| `synth-creator` | The synth-creator configuration's own laws, installed with it and never by another: the build queue (build-guard), the time watch, the spec lock, frozen fixes, read-only vendored code and copy trees, staging by name, the session watches (idle-wake, user-asks, build-sweep), and the rules and skill a synth build lives by. | 10 | 3 | 12 | 4 |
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

## Commands

Each is `npx @thedecipherist/claude-packs <command>`, or `npx --no-install @thedecipherist/claude-packs <command>` with the kit as a dev dependency. `--dir <project>` runs it on another folder.

<!-- generated:commands:start -->
### Set up a project

| Command | What it does |
|---|---|
| `suggest` | Which configuration and packs this project needs, read from its own files, with the evidence |
| `init [pack...]` | Install packs or presets (e.g. init node-api; list shows them); base always comes too; it also makes the layout's folders |
| `new <name>` | A new project in `<dir>`/`<name>`: the house files (CLAUDE.md, build.md, bugs.md, workflow-bugs.md, docs/versions.md), a git repo on a work/ branch, the kit installed |
| `add <pack...>` | Add packs to an existing install |
| `remove <pack...>` | Remove packs (files you edited are kept) |
| `list` | Show available packs |
| `configs` | List the configurations: what each installs, its packs and its folder template |
| `config <name>` | Switch this project to another configuration; prints what changes first |
| `lsp [install]` | The language servers this project's languages need, and what this machine lacks of them; install adds the plugins and their programs |
| `machine [install]` | What this machine lacks for the project: Go (always) and a working language server per language; install gets Go's latest stable from go.dev into ~/.local/go, puts it on PATH in the shell profiles, installs the servers and proves each in a new shell (init and update run it) |
| `survey` | Print the prompt that makes Claude write docs/project.md for tailoring |

### Keep it up to date

| Command | What it does |
|---|---|
| `update` | Re-sync installed packs from this package version, in the project's configuration |
| `update-all <dir...>` | Update every listed project that already has claude-packs (e.g. update-all ~/projects/*); folders without it are skipped |
| `doctor [--strict] [--fresh]` | Verify the install (paths, folders, hooks, checks' own examples); a hook's selftest that passed is not run again until the hook changes (--fresh runs them all); --strict also fails when a rule matches no file or a source file is covered by no rule |

### Find and fix what is wrong

| Command | What it does |
|---|---|
| `scan [--out <file>]` | Before installing anything: on a copy of the project, what to install and every issue the checks find; the project is never touched. scan --prompt prints the review brief for what checks cannot see |
| `fix [--from <scan.json>] [--out <file>]` | The last scan as a work order for Claude, .claude/fix-plan.md; scans first if there is none |
| `dup scan` | Every duplicated block (jscpd, the once-only hook's detector), listed by file |
| `shape scan` | Every instance literal in the repo (code, tests, docs, briefs), by file and concept, with a count, against design/shape.json; exit 1 when any |
| `symmetry gen --cmake <out.cmake> \| --list` | The generated gate shape_symmetry: one test per many concept in design/shape.json (add_test lines a CMakeLists includes at configure time, or plain lines) |
| `symmetry run <concept>` | That gate for one concept: every instance the same members, every pair swaps the same |

### See what gets used

| Command | What it does |
|---|---|
| `logs` | Every hook: how often it was called and refused, its verdicts right or wrong, its crashes and its speed |
| `logs skills` | Every skill used, most used first, and the installed ones never used |
| `logs rules` | Every rule loaded for Claude, most loaded first, and the installed ones never loaded |
| `logs refusals [--hook <h>] [--open \| --verdict right\|wrong]` | What was refused and why, with the id each verdict takes |
| `logs mark <id> right\|wrong "<why>"` | Say whether a refusal was right |
| `logs crashes` | The hooks that crashed, and on what |
| `logs clear <hook>\|all fixed\|superseded "<why>"` | Close crashes that are over, so doctor is green again |

### Let it build on its own

| Command | What it does |
|---|---|
| `workorder <name>` | A work order in docs/workorders/`<name>`: the steps, the prompt that runs them with nobody there, and a runner that starts session after session |
| `workorder check <name>` | Before a run: refuses a placeholder left, a step whose Done when has no number or test path, a skill named that is not installed (with the pack to add), and a red doctor --strict |
| `workorder compile <name> <step>[.<item>]` | One task as the prompt a fresh session runs: the task's text, then one `<constraints>` block with the order's own Always/Never lines and every Always/Never line of the skills on the step's Skills: line; logged to .claude/logs/compiled.jsonl. skillInvocation: user in the layout or install block installs every skill user-invocable only |
| `status` | Every unattended run alive on this machine: each project with a progress bar, each agent with its step and its bar, and how much is left; --dir `<project>` [--order `<name>`] for one project, running or not; --watch `<minutes>` to print it again every so many minutes |
| `top [--once] [project...]` | The terminal monitor: the governor's load and grants, every project with a live run, its lead and each agent (step, model, worktree, CPU, memory, processes, time since its last event, its last action); q quits, arrows move, enter opens a project or an agent (its last 20 actions), enter, q or escape goes back |
| `planner-skills [--out <dir>]` | One project-layout skill body per configuration, from its layout template (printed, or written to `<dir>`/`<configuration>`/project-layout/SKILL.md), and the claude.ai skills |

### Add your own rules

| Command | What it does |
|---|---|
| `add-lesson-check <id> --why <reason> --rule <rule.md> --globs <a,b> --pattern <regex> --bad <code> --good <code>` | One lesson check from the template: fills exclude and kind (--kind), proves that bad is caught and good passes, and names the check in its rule; into .claude/ of --dir, or packs/`<name>`/ with --pack `<name>` |
| `new-pack <name> [--repo <git-url>] [--hook]` | A new repository for a team's own pack, from the kit's template, ready to edit and push; --hook adds an example hook on the hook contract, with its selftest and its worktree case |

### The machine

| Command | What it does |
|---|---|
| `load ask\|take\|free\|jobs [--for test\|build\|fuzz\|agent\|install] [--want N] [--priority P] [--json]` | The machine's load governor, asked before every heavy job: how many cores it may use now and the settings to start it with at that priority (0 to 1: the most of the budget it may hold), or wait and why; take reserves (a grant id), free returns it; 20 % of the cores is kept free (a whole build through buildq may take them with nobody at the machine) |
| `daemon status\|stop` | The project's resident hook runner, from its pid file: pid, age, kit hash, events served, memory; stop ends it |
| `worktree add <name> --branch <b> --from <ref> \| worktree link <name>` | A worktree at .claude/worktrees/`<name>` on a new branch, with each look's git-ignored reference picture linked to the main checkout's copy (link: the same for a worktree already made) |
| `global add\|remove\|doctor` | The global part, exactly three pieces: latest-versions (skill and version-pin-guard), gnu-shell, shell-traps, in ~/.claude (never overwrites; --home `<dir>` to target another home) |
| `toolchain <processor>... [--out <file>]` | For reverse engineering: what this machine has for each processor (a disassembler, an emulator, a Ghidra module, the manuals) and what is missing |

### Working on the kit itself

| Command | What it does |
|---|---|
| `lock status\|take [--branch <b>]\|release [--force]` | The claude-packs repo's kit lock, a lease, in each checkout: who holds it, since when, last seen, live or stale (30 min without renewal); take takes it for this session (a stale one is taken over and logged); release takes away your own lock or a stale one, never a live lease without --force |
<!-- generated:commands:end -->

## The hooks every project gets

<!-- generated:base-hooks:start -->
| Hook | When | What it does |
|---|---|---|
| `heartbeat` | Every call | Records what each agent did last and when, for the status line; refuses nothing |
| `toolchain-ready` | Write, Bash | Refuses every write and command, but the install itself (`machine install`), while this machine lacks Go or a language server the project's languages need; reads still work |
| `stay-inside` | Write, Bash | Stops the session (`continue: false`, the call denied) when a call writes outside the project and outside every other git repository: /tmp and loose folders are work that left the kit's laws; another project (the kit, the reference library) is updating it and passes |
| `library-first` | Write, Bash | Refuses a chip page, a data sheet or a circuit report kept as a copy in a project, a chip filed again in the reference library under another maker's number or a package suffix (the library's own resolver answers), and a factory bank written into the library; a delete passes |
| `check-before-doing` | Write, Bash, Agent | Before a task starts (a `making:` line written into `build.md`, an Agent brief), searches the same index and prints the closest past bugs with their fixes and prevention, and which the installed kit already holds or only a newer kit does; quiet when the step or brief already cites `checked: ...` or nothing scores past the threshold |
| `inside-the-project` | Write, Bash | Refuses work for the project done outside it: a worktree added or moved beside the project, and any write, `cd` or `git -C` into a checkout of the same repo kept outside it, where no other hook can see |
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
| `agents-held` | Stop | Refuses the end of a turn in a session with nobody there (`claude -p`, a work order's runner) while an agent it started in the background has not returned: the session's end would stop it mid-work |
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
| `lsp-ready` | Session start | Says which of the project's languages have no working language server on this machine, and the one command that installs what is missing; it refuses nothing |
| `wsl-home` | Session start | Under WSL, says when the project is on a Windows drive (`/mnt/c`), where everything runs far slower, with the command that moves it to the WSL home; silent everywhere else |
<!-- generated:base-hooks:end -->

Packs add their own: `realtime-guard`, `param-id-lock`, `cpu-gate`, `release-lock` and `settings-layer` (`audio-core`; every plugin has a settings layer with the standard settings, and its standalone no JUCE Options button), `compile-cache` (`cpp`), `stack-guard` (`full-stack`), `schemas-only` (`zod`), `firmware-out-of-git`, `emulator-in-the-library` (an emulator or interpreter written in a project, or briefed for one there, is refused; the library holds it) and the opt-in `catalog-entry-exists` (`reverse-engineering`), `db-wipe-guard` (`postgres`), `browser-guard` (`gpu-painter`), `no-shipped-images` (`stellix`), and the `synth-creator` set: `build-guard`, `time-guard`, `spec-lock`, `frozen-files`, `protect-vendor`, `stage-guard`, `chart-first`, `app-proof`, and the opt-in `build-sweep`, `idle-wake`, `user-asks` and `fault-logged`.

Every hook is timed to `.claude/hooks.log`, and `doctor` holds each event and each hook to a budget (a Bash call's hooks 100 ms at the median, one hook 10 ms, with a higher limit for the few that read more). Nothing is ever cleared: a log past 1 MB moves to `.claude/logs/` under a dated name (`"guards": { "logs": { "maxKb": 1024 } }`). A hook that crashes refuses that one call and says so, `doctor` is red for it, and the `hook-proof` pack holds hooks to exit 2. All the hooks of an event run in the resident runner, or in one Node process through `run-hooks.mjs` where it is not running.

## Instruments, proved in the audio

Four packs carry what rebuilding classic machines from firmware taught, and most of it is about failures that pass every test: units deaf to the transport, presets silently on defaults, a list of algorithms behind one DSP path.

`reverse-engineering` starts from the machine's own names: `names-sweep` searches an image for what the manual prints, in the forms a display uses and through every wrapping met so far, and reports the record size, the order, the pools and the tables; `menu-map` joins every parameter to the page that reaches it. It needs two sources before anything is named, a source tag on every law and a debt ledger for what was tuned by ear, and it keeps firmware out of git. A schematic, a service manual or a data sheet is read through `read-a-circuit-diagram`, and `skill-first` refuses a read of one until that skill is loaded. A picture of the machine's own screen, from an owner's manual or a test-mode page, is read through `read-a-screen-image`: every string exactly, its font, colour and position, and the gesture that reaches it. `midi` holds the law of clock and sync, and treats a program as records that round-trip byte for byte. `sound-design` proves sound by measuring audio, `vst3host` bounces any VST3 with no DAW or audio device, so a plugin can be measured from a script (`bounce-a-plugin` says how), and `compare-to-the-machine` sets a build beside a recording of the real thing, matching each patch by the name on its display. `instrument-shell` keeps sessions loadable and panels reachable, and holds a menu system as one route table: `route-table.mjs check` finds a press with two outcomes, a page nothing reaches, a page with no way back, an input that silently does nothing and a window that never closes, and `route-table.mjs mermaid` draws each branch of the menu from the table. What a layer hides does no work: under an opaque settings page or pop-up nothing is drawn, ticked or animated, while the sound goes on, and `prove-hidden-is-idle` counts it. `init synth-rebuild` takes them all.

A project says what it is, in `"guards": { "instrument": { "kind": "reproduction" } }` or `"original"`, because the laws differ: on a reproduction the machine is the spec, aliasing and all.

## Published text is not code

A content folder (`articles/`, `blog/`, `posts/`, `content/`, `tutorials/`, `examples/`, `samples/`) holds text and samples. The writing laws read it. The code laws, `template-law`, `code-shape`, `once-only` and `file-size-guard` leave it alone, and `scan` lists what it finds there apart, so a tutorial's compose file is never a project fault and a sample key never heads the report. Under a code root the word means nothing: `src/app/blog/page.tsx` is code. `"guards": { "content": ["<glob>"] }` adds a project's own.

Dates are facts in an article. The `no-time-or-date` check is opt-in, for an author who wants none in posts, and even then it leaves articles alone.

## See which hooks, rules and skills get used

A bug log only records the refusals somebody complained about, so it cannot say whether a hook works. The kit records them all. Every call is a line of `.claude/logs/events.jsonl`: the session, the tool, the file or command, and each hook's time, exit code and reason. Every refusal is also a line of `refusals.jsonl`, and every crash a line of `crashes.jsonl`, with an id, the branch and commit, the kit's version and the hash of the hook that decided. Secrets are masked, and file contents are not kept.

| To see | Run |
|---|---|
| How often each hook was called and refused, its verdicts and its speed | `logs` |
| Which skills are used most, and which never | `logs skills` |
| Which rules are loaded most, and which never | `logs rules` |
| What was refused, and why | `logs refusals` |

Each goes after `npx --no-install @thedecipherist/claude-packs`. A rule's count says it was loaded for Claude, since nothing can log whether a rule was followed. Each adds up every rotated file. `logs mark <id> right|wrong "<why>"` records a verdict. The logs stay out of git by default.

A hook that crashes has judged nothing. On a tool call the runner refuses the call once and says so, and the same call again goes through, logged, so a broken hook can never stop the write that fixes it. `doctor` stays red for the crash until the hook changes or `logs clear` records why it is over.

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

## Language servers

`lsp` says which of the project's languages have no working language server on this machine, and `lsp install` installs what is missing: the Claude Code plugin, for this project, and the program it starts. A language counts once the project has five files of it.

```
$ npx --no-install @thedecipherist/claude-packs lsp
This project has no working language server for Go, so finding a definition or a caller is done by searching text.
  Go (35 files): missing the plugin gopls-lsp@claude-plugins-official and the program gopls (go install golang.org/x/tools/gopls@latest)
```

`init` and `update` install all of it, with Go: `machine install`, which they run, gets Go's latest stable release from go.dev into `~/.local/go` (its SHA-256 checked, no sudo), puts Go's folders on PATH through one marked block in the shell profiles, installs the plugins and their programs, and proves each one: a new login shell and a new interactive one find every program by PATH alone, Go builds a module, and the hook proxy passes its selftest. `machine` alone says what this machine lacks. A machine that lacks something is held: the `toolchain-ready` hook refuses every write and command but the install until it is done, so a session cannot note "Go is missing" and work on without it. A program that needs `sudo` (clangd on Linux) is the user's to install. `CLAUDE_PACKS_MACHINE=off` in the environment Claude Code starts in (a build machine) leaves the machine alone and the hook off; a project turns the hook off with `"disable": ["hooks/toolchain-ready.mjs"]`.

## Fitting a real repo

Run `survey` and give the printed prompt to Claude Code. It writes `docs/project.md`: the real folder tree, where every concern lives, and how the code is built. The layout, concepts and rules are then tuned to it. A new project starts with `new <name>`.

## Working across projects

- This project's hooks judge only this project's files, so an edit in a sibling project is never refused.
- `layout.siblings` adds sibling folders to `permissions.additionalDirectories`.
- `layout.trunk` names the project's trunk branch (e.g. `"work/bandwarp"`): look-gate, app-proof, cpu-gate, git-guard and `test:changed` diff against it and treat a merge onto it as a landing. Unset, it is the branch the main checkout is on (read from a linked worktree), then `origin/main`.
- `update-all ~/projects/*` updates and doctors every project that has the kit, and skips the rest.

## The global part: exactly four pieces

```
npx --no-install @thedecipherist/claude-packs global add
npx --no-install @thedecipherist/claude-packs global doctor
npx --no-install @thedecipherist/claude-packs global remove   # removes only what it installed and you did not edit
```

Everything else in this package is per project. `global add` installs these into `~/.claude` and nothing else:

1. **latest-versions**, a skill and its `version-pin-guard` hook. Before Claude adds or pins a dependency, it looks up the current release, because that applies to every project. The hook refuses a pin whose row in `docs/versions.md` is over 14 days old.
2. **gnu-shell**: bash 5 and the GNU tools first on the Bash tool's PATH on macOS and Linux, with a warning in a zsh session.
3. **shell-traps**: refuses BSD flags, unsplit zsh words and `;`-chained destructive steps.
4. **claude-packs-publish**: a skill that ends every change to the kit in `npm run ship`: merged to main, version bumped, pushed to GitHub and published to npm.

Global by design: they fix this machine's shell for Claude, not any project's rules.

## Working on the kit

`CLAUDE.md` is the guide. `CHANGELOG.md` has every release, and [docs/history.md](docs/history.md) keeps the notes from earlier versions, with upgrade notes for old installs. `npm test` runs the whole suite, `npm run test:changed` the tests a change reaches, and `node scripts/counts.mts --check` fails when this page falls behind the packs, the configurations, the commands or the measurements.

## Credits

The kit learned from [superpowers](https://github.com/obra/superpowers) (MIT), mddkit and MDD, Vercel's Web Interface Guidelines (MIT), Anthropic's frontend-design (Apache 2.0), Impeccable (Apache 2.0), taste-skill and imagegen-skills (MIT), for Rust from [BeautifulRust](https://github.com/morganlinton/BeautifulRust) (MIT) and [rust-skills](https://github.com/leonardomso/rust-skills) (MIT), and for Postgres from [squawk](https://squawkhq.com/docs/rules) (MIT and Apache 2.0), [strong_migrations](https://github.com/ankane/strong_migrations) (MIT), [pg-aiguide](https://github.com/timescale/pg-aiguide) (Apache 2.0) and the PostgreSQL wiki's [Don't Do This](https://wiki.postgresql.org/wiki/Don't_Do_This). [packs/ui-craft/SOURCES.md](packs/ui-craft/SOURCES.md) says what came from each UI source.

## Disclaimer

The kit is provided as is, with no warranty, and what you build with it is yours to answer for. It ships no firmware, manuals or recordings: you must have the right to use every source a project reads. Reverse engineering in the kit is for learning and interoperability; check the law and the licences that apply to you before you use anything you learn from someone else's code, and never copy it. Tools the kit points to, Ghidra among them, are other people's projects under their own licences, and their output is a claim to prove, not a fact. Product names belong to their owners. This is not legal advice. The full text is in [DISCLAIMER.md](DISCLAIMER.md).

## License

MIT. See [LICENSE](LICENSE).
