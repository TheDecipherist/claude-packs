# Using claude-packs

Part of the [claude-packs README](../README.md).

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

Logs are never cleared: a full one moves to `.claude/logs/` under a dated name. So the project keeps its own history, and a lesson from one bug can become a [lesson check](packs.md#add-your-own-rule) that holds for good.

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
claude-packs 2.1.41 | opus md | CTX 41% (1.0M) | 5h 38% | 7d 81%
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

**Global or per project?** Per project. Claude Code also reads `~/.claude` for every project and `CLAUDE.md` from parent folders, and the project's own files are the most specific. The kit writes to `~/.claude` only if you run `global add`, which installs [three shell pieces](../README.md#the-global-part-exactly-three-pieces).

**Is it for one person or a team?** Both. The files live in the repo, a dev dependency pins the version, and a team can keep [its own packs](packs.md#custom-packs-share-your-own-with-your-team) in its own git repo.

**Can I turn a check off?** Yes: name it in `layout.json` `"disable"`, as in `"disable": ["checks/rust-unwrap-in-library.json"]`, and run `update`.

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

## Fitting a real repo

Run `survey` and give the printed prompt to Claude Code. It writes `docs/project.md`: the real folder tree, where every concern lives, and how the code is built. The layout, concepts and rules are then tuned to it. A new project starts with `new <name>`.

## Builds are shared and reused

A new worktree's first build configures and compiles everything, so the kit reuses what is built.

- `kit.mjs worktree add` switches an idle worktree that already holds a built build folder to the new branch (`--fresh` makes a new one).
- One base worktree per compiled project stays on the trunk: `guards.git.baseWorktree` in `.claude/layout.json` (`base`), made by `init` and `update`, brought up to date and built by `kit.mjs worktree base`.
- The reuse pool is the base and the `guards.disk.keepBuilt` (3) most recently built worktrees. A command that would delete it is refused with what it costs, unless you ask for it yourself ("delete the base worktree").
- A test's input cache is kept by `clean`, `prune-builds` and the delete guard: a folder under `build/` that a tracked test or tool reads, by its path, its parent, its name as a path part (`"build" / "runs-8"`, `${DIR}/runs-8`) or a pattern (`build/runs-*`). Each is reported with its size and the file that reads it. A folder holding committed evidence is kept too. List what a scan cannot see in `guards.disk.keep` (paths from the project root, `*` allowed). To delete a cache, ask for it yourself ("delete the test cache").
- `node .claude/tools/cmake-shared.mjs configure ...` takes each pinned fetched framework from one folder for the whole machine; `measure -- <build>` says how many compiles the cache served.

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

`CLAUDE.md` is the guide. `CHANGELOG.md` has every release, and [docs/history.md](history.md) keeps the notes from earlier versions, with upgrade notes for old installs. `npm test` runs the whole suite, `npm run test:changed` the tests a change reaches, and `node scripts/counts.mts --check` fails when this page falls behind the packs, the configurations, the commands or the measurements.
