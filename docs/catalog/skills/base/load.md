<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# load

`load`, a skill of the `base` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/base/skills/load/SKILL.md)

> Use when about to start a test run, a build, a fuzzer, an install or an agent, or a wave of agents, or when the machine is slow, the load is high, or a brief says to ask before a heavy command.

Every session, agent and project on the machine shares one budget of cores. The governor keeps it: the slots jobs hold together (60 % of the cores by default) and a ceiling on the 1-minute load (70 %). The last 20 % of the cores is never granted, whatever any setting says: it is the system's and the person's at the machine. One exception, a whole build through `buildq`: with nobody at the machine (no key or mouse for 15 minutes, macOS) it may take every core, shared between the projects working, and with one project working it may take 80 %. Four agents that each ran their own tests and a fuzzer once took an 18-core machine to load 43. Asking costs a few milliseconds; guessing costs the user their machine.

Always do:
1. Ask before every heavy command (a test run, a build, a fuzzer, an install, the soak) and before starting an agent or a wave:
   `sh .claude/hooks/bin/hook-proxy load ask --for test|build|fuzz|agent|install` (the Go client asks the project's daemon: about 30 ms; with no daemon or no binary it runs the node tool, the same answer in about 80 ms), or `node .claude/tools/load.mjs ask ...` (in the kit itself, `node bin/claude-packs.mjs load ask ...`; anywhere the kit is installed, `node .claude/tools/kit.mjs load ask ...`). Add `--want N` for a job that needs N cores whole; add `--json` to read it in a script.
   Ask at your priority: `--priority P` (0 to 1), or `CLAUDE_PACKS_PRIORITY` in the environment, which `buildq` and `governed` read too; 0.5 when neither is set. P is the most of the budget the job may hold (0.3 of a 10-core budget is 3 cores, never less than 1). Waiting jobs are served highest priority first, a waiting job's priority rises 0.1 every 5 minutes, and when the load stays over the ceiling the lowest priority job is paused first. The answer names the priority it answered for.
2. Use the priority the brief gives you; a lead sets it from the order: work other steps wait on (the critical path) 0.6 and up, the lead's own merge gate 0.8, verification nothing waits on (soaks, fuzzing, re-measuring, reports) 0.2 to 0.3.
3. Read the one line and do what it says:
   - `you may use 3 cores now (tests: CLAUDE_PACKS_TEST_CORES=3; builds: -j3; fuzz: -parallel=2; agents: 1 more); load 9.2 of 18, ceiling 13, 2 jobs running`: start the job with exactly those settings (the test cores, the `-j`, the fuzzer's `-parallel`), and start no more agents than it says.
   - `wait: load 14.1 over the ceiling 13; 0 cores free; ask again after the running test ends`: start nothing heavy. Do light work (reading, writing, a single test file) and ask again when it says.
4. Hold what you use for as long as you use it, when the job is not run through `governed` or `buildq` (which take and free for you): `load take N --for KIND` prints a grant id and its settings; `load free <id>` when the job ends. A grant whose holder is gone is freed by itself on the next read, so a killed job never keeps its cores.
5. Size a wave by the answer: the agents a lead starts at once are at most what `ask --for agent` says, and each agent's brief gives it its share (the test cores from the answer).
6. Run a heavy command through `governed` yourself, or let the `governor-route` hook do it: it rewrites every heavy Bash command (a build, a test run, a fuzzer, an install, the soak) to `node .claude/tools/governed.mjs --for KIND --want N -- <command>`, which waits for its grant inside the call (one line on stderr every 30 s), runs the command with the granted settings at a low priority and frees the grant when it ends. An agent's start holds one slot, freed when the agent stops. A Bash call that waits keeps its own timeout: give a heavy command `timeout` room for its wait, or run it with `run_in_background`.
7. Start every heavy job at a low OS scheduling class as well (`taskpolicy -b` on macOS, `nice -n 15` elsewhere) when the project's brief asks for it.
8. A build through `buildq` is handed `(cores - 1) / builds running` jobs, never over its grant, and a long test run (CTest's recorded time, or what the same command did last) waits there until the load is under half the ceiling: run it in the background and leave your own `-j` out.
9. Read the status line's `GOV used/budget` field: `queued` means jobs are waiting their turn (never stuck), `paused` means the watchdog stopped the lowest priority job while the load was over the ceiling, and resumes it when the load falls.

Never do:
- Start a heavy job without asking, or with more cores than the answer gave (`-j` of the machine, every test file at once, a fuzzer at its default worker count).
- Poll `load ask` in a sleep loop: a governed job waits in the queue inside its own call, and a lead asks again only when the answer says.
- Raise the budget in a project: `.claude/layout.json` `"guards": { "governor": { "budget": N } }` may only lower it. The machine's own budget is the user's, in `~/.config/claude-packs/governor.json` (`{ "budget": 0.6, "ceiling": 0.7 }`, a share or a count).
- Free a grant you did not take.
- Free disk by deleting the base worktree or a reuse-pool build folder: every build then starts from nothing (KWB-586); `kit.mjs worktree prune-builds` deletes only beyond the pool, oldest first.

## The answer, as data

`load ask --json` gives `go` (may start now), `priority` (what it answered for, aged while it waited), `free` (cores free now), `grant` (what a take would get), `settings` (`env`: `CLAUDE_PACKS_TEST_CORES`, `CMAKE_BUILD_PARALLEL_LEVEL`, `CTEST_PARALLEL_LEVEL`, `MAKEFLAGS`, `GOMAXPROCS`; `flags`: the kind's own `--test-concurrency=N`, `-jN` or `-parallel=N`), `load`, `budget` (`cores`, `slots`, `ceiling`), and the jobs `running`, `queued` and `paused`. Exit 0 is go, 1 is wait, 2 is a wrong word.
