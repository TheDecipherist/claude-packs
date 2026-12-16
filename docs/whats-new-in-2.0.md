# What's new in 2.0

The [README](../README.md#whats-new-in-20) says what changed, how the Go proxy works and what was added. This page holds the measurements, the ones that came out well and the ones that didn't.

## Against 1.8.2, the last version on npm

`scripts/compare-releases.mts` installs 1.8.2 from npm and the 2.0 tree into two copies of the same made-up project, then plays the same events into both through the command each install's own `settings.json` runs. The two take turns event by event, so whatever else the machine is doing slows both alike. A tool call counts the hooks before it and after it. The slow end is the 95th percentile. <!-- row: P-node, P-synth -->

A Node project, 30 rounds: <!-- row: P-node -->

| What Claude waits for | 1.8.2, median | 2.0, median | 1.8.2, slow end | 2.0, slow end |
|---|---|---|---|---|
| The end of a turn <!-- row: P-node --> | 943 ms | 44 ms | 1,589 ms | 65 ms |
| A prompt <!-- row: P-node --> | 153 ms | 38 ms | 222 ms | 95 ms |
| A Bash call <!-- row: P-node --> | 382 ms | 110 ms | 487 ms | 258 ms |
| A Write <!-- row: P-node --> | 185 ms | 87 ms | 245 ms | 133 ms |
| An Edit <!-- row: P-node --> | 198 ms | 89 ms | 247 ms | 171 ms |
| A Read <!-- row: P-node --> | 140 ms | 39 ms | 224 ms | 74 ms |
| `doctor` <!-- row: P-node --> | 10.1 s | 1.4 s | 11.0 s | 1.6 s |
| `update` <!-- row: P-node --> | 9.4 s | 1.7 s | 17.7 s | 1.8 s |

A synth project, where many more hooks run, 30 rounds: <!-- row: P-synth -->

| What Claude waits for | 1.8.2, median | 2.0, median | 1.8.2, slow end | 2.0, slow end |
|---|---|---|---|---|
| The end of a turn <!-- row: P-synth --> | 1,020 ms | 44 ms | 1,237 ms | 110 ms |
| A prompt <!-- row: P-synth --> | 157 ms | 41 ms | 257 ms | 93 ms |
| A Bash call <!-- row: P-synth --> | 458 ms | 105 ms | 684 ms | 280 ms |
| A Write <!-- row: P-synth --> | 678 ms | 92 ms | 960 ms | 174 ms |
| An Edit <!-- row: P-synth --> | 638 ms | 95 ms | 894 ms | 132 ms |
| A Read <!-- row: P-synth --> | 337 ms | 90 ms | 469 ms | 148 ms |
| `doctor` <!-- row: P-synth --> | 9.3 s | 1.6 s | 9.5 s | 2.1 s |
| `update` <!-- row: P-synth --> | 8.5 s | 2.0 s | 10.4 s | 2.4 s |

Whole jobs in the same synth project, 30 rounds each, from the prompt to the end of the turn: <!-- row: P-jobs -->

| Hook time for the job | 1.8.2, median | 2.0, median | 1.8.2, slow end | 2.0, slow end |
|---|---|---|---|---|
| Write a DSP module <!-- row: P-jobs --> | 3.3 s | 0.6 s | 4.9 s | 1.0 s |
| Build a panel page <!-- row: P-jobs --> | 3.6 s | 0.6 s | 5.1 s | 1.1 s |
| Tune a sound <!-- row: P-jobs --> | 1.9 s | 0.4 s | 2.7 s | 0.5 s |
| Find and fix a bug <!-- row: P-jobs --> | 3.1 s | 0.6 s | 4.5 s | 1.0 s |

The jobs are in `scripts/synth-jobs.mts`, with the C++ they write: a ladder filter with its test, a filter page, a tuned constant and a bug fix. The hooks of every call run as Claude Code would run them, the files are written in between, and nothing is compiled, so this is hook time only. A step either version refuses stops the run, so both sides did the same work. The load was 6.8 to 13.5. <!-- row: P-jobs -->

It was a working Mac with other jobs on it, at a load of 9.1 to 10.5 in the first run and 9.1 to 14.8 in the second, so an idle machine is faster on both sides. The project is made up: a few hundred small source files, seven worktrees and a remote that answers after a tenth of a second. `doctor` and `update` ran 8 times each with nothing changed. In the synth project `doctor` ended with a failure in both versions, so its row compares two runs that failed. In the synth project 2.0 refused one of the six shell commands in the rotation, which 1.8.2 let through; that time is in the table too. <!-- row: P-node, P-synth -->

## While it was being built

These were taken during the work, on one Mac, against the unreleased tree the work started from (1.8.2 plus fixes that never went to npm on their own). 2.0 has gained hooks since, so read them as how each part did then; the table above is how the finished kit does now. Each line carries a hidden pointer to its row in `docs/workorders/typescript/report.md`, which names the file the number came from.

**Hooks wait much less.** Over a replay of 5,583 events from a real project's log, the summed wait for hooks fell from 1,647.4 s to 214.6 s. <!-- row: T-g2, W11.1-4 -->

**The slow end moved most.** Stop at p95 went from 6,067 ms to 76.9 ms. A Bash call at p95 went from 733 ms to 47.9 ms. <!-- row: T-g3, T-g4 -->

**Far fewer processes.** Node processes started over the same events: 21,384 before, 5,305 now. That second number is derived from the heartbeat, not counted, and the report says how. Hook CPU fell from 1,737.1 s to 147.0 s. <!-- row: W11.1-4, W11.1-5 -->

**Hooks run side by side.** The hooks of one event run in a pool that started with 2 warm workers when this was measured, and grows on demand to 8. The finished kit starts with more. <!-- row: W11.1-9 -->

**A live status line.** The runner serves it, and it ticks every second. A render took 67 ms before and takes 26.6 ms now. CPU for the status line went from 3.0 s a minute to 0.6 s. <!-- row: T-i -->

**A Go sampler.** It reads CPU, memory and stray processes per session and agent, and a watchdog flags a process spinning with no parent. It costs about one millisecond of CPU per snapshot. There is no wider number on it here, so none is claimed.

**TypeScript for the kit, and for JavaScript projects.** The kit's own code is strict TypeScript with the language server shipped as a plugin, so Claude can jump to a definition and list callers. Type errors on the converted files went from 3,742 to 0. `init` gives a JavaScript project TypeScript, a strict `tsconfig.json` and the language server, and refuses a new `.js` file. <!-- row: W2-1 -->

**Packs from one template.** Every pack is built from one template and checked against it. The README's tables, the site's counts and the performance graph are generated from the packs and the measurements, so they cannot drift. The eight configuration files of 919 lines became one shared file of 40 lines plus eight deltas of 142 lines in all. <!-- row: W7-1 -->

**A load governor.** `claude-packs load ask` says how much of the machine a job may use right now. Tests, builds and fuzzers wait for their share, and 20 % of the cores is kept free while somebody is at the machine. A whole build through the build queue may take all of them with nobody there, which came after this replay. In a replay of the heaviest wave of this work, the highest load was 11.95 against a ceiling of 13. <!-- row: W8.8-2 -->

**The release is one command.** `npm run release major` gates, bumps, lands, publishes, tags and writes the GitHub release. On a local registry a one-hook release took 29.5 s from commit to npm. It took about 937 s before. <!-- row: T-d -->

**A change reaches only its tests.** The gate for a one-hook change went from 188.3 s to 12.9 s. <!-- row: T-b -->

**Smaller things.** An update with a warm cache went from 4.6 s to 1.14 s. A warm init plus doctor went from 9.1 s to 1.95 s. <!-- row: T-f, T-e2 -->

## What did not get better

Measured misses from the same work, left as they were.

- The gate for a change to a core lib went from 19.0 s to 59.6 s, 3.1 times slower. The picker now finds 13 test files that reach the lib where the old one found 2. <!-- row: M-1 -->
- A cold init plus doctor went from 34.0 s to 39.7 s, and `doctor --fresh` from 29.8 s to 38.5 s. There are more hooks and more selftests to run. <!-- row: M-2 -->
- The TypeScript runner alone, for one Bash event, went from 90 ms to 123 ms. With the Go client it is 38 ms. <!-- row: M-3 -->
- The prompt event went from 47 ms to 77 ms. One hook, `reuse-hint`, spends 46 ms of it. On the same replay the old tree took 128 ms, so it is still faster than before. <!-- row: M-4 -->
- A live Bash call measured wall to wall is 28.9 ms against a goal of 20 ms. The daemon's own line reads 7 ms, and 9 ms of the wall number is the cost of starting any shell. <!-- row: M-5 -->
- The live status line render is 26.6 ms against a goal of 15 ms. <!-- row: M-6 -->
- The daemon idles at 123 MB against a goal of 100 MB. The goal was set for 2 warm workers, and 2.0 starts 4, each loading every hook so an event's judges never wait on a few busy ones. The daemon alone holds about 79 MB and each warm worker about 11.5 MB. After 1,000 events with the pool grown to 8 it holds 240 MB by `ps`. <!-- row: M-13 --> <!-- row: M-7 -->
- The package grew from 0.84 MB to 6.95 MB packed when this was measured, and it is a little larger now. Most of that is the four Go binaries it ships, 14.8 MB of the 17.2 MB unpacked. <!-- row: M-8 -->
- The TypeScript runner alone is hardly faster than before on a scripted feature task: 2,587 ms against 2,662 ms. The gain on that task comes from the proxy. <!-- row: M-9 -->
- The 60-minute soak played 29,779 events, short of the 200,000 aimed for, because the machine's load rule kept it on the slow cores. <!-- row: M-10 -->
- On the five-task test below, one task did not match the original. <!-- row: M-11 -->
- The whole test suite takes longer than before: 753 s for 637 tests, now a median of 982 s for 1,326. The goal of 180 s is not met. <!-- row: M-12 -->

## The same work, handed to the new kit

Five real tasks that agents had done on the old kit were handed, word for word, to an agent on the 2.0 kit. Four of the five lost no gate. Over the five, turns went from 987 to 877, and hook waiting from 98 s to 17 s. Cached reads nearly doubled, 121,193,982 to 233,726,278. <!-- row: W11.0-2 -->

The fifth, a UI look task, passed 2 of 5 gates against the original's 5 of 5, in every run. The original pooled the four sides of a card and held one row out. The new runs kept the stricter per-side measure and left the dark themes' depth rows red. No hook caused it, and it needs a decision about the measure. <!-- row: W11.0-4, M-11 -->

One run per task is a sample, not a proof. <!-- row: W11.0-7 -->

## Moving to 2.0

Run `npx --no-install @thedecipherist/claude-packs update` in each project, then `doctor --strict`. The update rebuilds only the kit's own entries in `settings.json`, folds older per-hook entries into one per event and leaves a project's own hooks alone. The Go binary for the machine is copied once into your cache, shared by every project. A machine with no binary for its system uses the TypeScript runner through the same `sh` picker.

## What is not proved

Windows natively (the kit runs there only through WSL), the proxy on a shared Linux box and on a macOS older than Go's minimum, Node 22.0 to 22.17, and npm's one-time-password prompt. <!-- row: N-2 -->
