# Commands

Part of the [claude-packs README](../README.md).

## Commands

Each is `npx @thedecipherist/claude-packs <command>`, or `npx --no-install @thedecipherist/claude-packs <command>` with the kit as a dev dependency. `--dir <project>` runs it on another folder.

<!-- generated:commands:start -->
### Set up a project

| Command | What it does |
|---|---|
| `suggest` | Which configuration and packs this project needs, read from its own files, with the evidence |
| `decline <pack> "<why>"` | A pack the project was told it needs and does not want: remembered, never said again |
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
| `update` | Re-sync installed packs from this package version, in the project's configuration; --all switches on every held-back hook and check (but the opt-in and declined ones) |
| `inventory` | Every hook, check, rule and skill of the installed packs that this project does not run, and why |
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
| `worktree add <name> --branch <b> --from <ref> [--fresh] \| worktree link <name>` | A new branch in an idle worktree that already holds a built build folder (its build is incremental), else (or with --fresh) in a new one at .claude/worktrees/`<name>`, with each look's git-ignored reference picture linked to the main checkout's copy (link: the same for a worktree already made) |
| `worktree base` | The project's base worktree (layout.json guards.git.baseWorktree): made if missing, brought to the trunk and built; never switched or deleted |
| `clean [--apply] [--force]` | What the disk holds: each worktree's build size, branch, landed, idle or pooled, the scratch output, evidence, .pack-new files, the compiler cache and the largest build folder's targets. Deletes nothing without --apply, which clears the build folders of idle worktrees outside the reuse pool (oldest first) and scratch older than guards.disk.scratchDays (7) that no tracked file names. Kept, and reported: folders under build/ that a tracked test or tool reads, guards.disk.keep, committed evidence |
| `worktree prune-builds [--dry-run] [--force]` | Keeps the reuse pool (the base and the guards.disk.keepBuilt newest built, 3), oldest first, and not while the compiler cache is nearly full (--force) clears the CMake build trees under out/ and build/ of worktrees whose work is on origin/`<trunk>` and that hold no tracked change (--dry-run lists them); never build/evidence, a kept cache or the main checkout |
| `global add\|remove\|doctor` | The global part, exactly three pieces: latest-versions (skill and version-pin-guard), gnu-shell, shell-traps, in ~/.claude (never overwrites; --home `<dir>` to target another home) |
| `toolchain <processor>... [--out <file>]` | For reverse engineering: what this machine has for each processor (a disassembler, an emulator, a Ghidra module, the manuals) and what is missing |

### Working on the kit itself

| Command | What it does |
|---|---|
| `lock status\|take [--branch <b>]\|release [--force]` | The claude-packs repo's kit lock, a lease, in each checkout: who holds it, since when, last seen, live or stale (30 min without renewal); take takes it for this session (a stale one is taken over and logged); release takes away your own lock or a stale one, never a live lease without --force |
<!-- generated:commands:end -->
