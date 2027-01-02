# Changelog

What each release adds, changes and fixes. KWB numbers are rows of the kit's fault log, `workflow-bugs.md`.

## 2.1.63 (unreleased: work/2.1.63-workorder-runner)

### Fixed

- base, code-shape and template-law: a work order's run.sh as `workorder <name>` wrote it passes both; with anything in it changed it is judged as before (KWB-701)
- the kit's own test picker: a bare run.sh or PROMPT.md no longer chooses the tests that only mention a file of that name (KWB-702)

## 2.1.62 (2027-01-01)

### Fixed

- base: a shell heredoc whose closing line is the command's last no longer loops until the memory is gone, which `parallel-waits` reported as a crashed worker and then let the call through [KWB-700].
- base: a hook worker that dies now says why in its crash [KWB-700].
- base: `parallel-waits` judges a `ctest` only where it runs tests, so `ctest --version` passes [KWB-699].
- cpp: `ctest-reach` no longer fails with "unknown target" when a test is handed a source file that CMake re-reads [KWB-698].
- reverse-engineering: `emulator-in-the-library` no longer reads a tool run by its path as where a core is written [KWB-697].
- base: `worktree add` holds a worktree another agent's call named in the last 30 minutes, by its path or as `../<name>` [KWB-696].

## 2.1.61 (2027-01-01)

### Fixed

- base, the load governor: a worktree on an older kit now builds and runs tests through the main checkout's newer `buildq`, `governed` and `load`, so a queue fix reaches it without its branch taking the update: `governor-route` swaps the path in the command (KWB-694).
- synth-creator, buildq: run from a worktree on an older kit by a script, it hands the job to the main checkout's newer `buildq` (worktrees holding this release or later; KWB-694).
- base, parallel-waits and parallelize-the-wait: the advice sizes a parallel run by the load governor's share, no longer by the machine's core count (`nproc`) (KWB-695).

## 2.1.60 (2026-12-31)

### Added

- synth-creator, buildq: `--status` names each job's lane, project and command; a wait that reaches the bound is logged with its cause in `waits.log` beside the governor's state (KWB-692).

### Fixed

- synth-creator, buildq: a build of at most 4 compile steps (its dry run) starts at once on up to 2 cores, whatever else runs: it no longer waits for a test run to end when tests hold every slot (KWB-692).
- synth-creator, buildq: a dry run (`ninja -n`, `make -n`) takes no cores and waits for none (KWB-692).
- base, the load governor: no compile waits past 2 minutes for cores; then it takes 2 with every slot held (KWB-692).
- synth-creator, buildq: a compile is no longer held for a quiet machine because the same command once ran long (KWB-692).

## 2.1.59 (2026-12-31)

### Added

- base: the rule `independent-work-runs-at-once`. Work that does not depend on what it waits for runs at once, in every language. Where the work must stay in turn, a comment `in turn: <why>` says why, the same marker in every language [KWB-689]
- base: the hook `parallel-waits`. It refuses a write that adds an await or blocking call in a loop over items, two independent waits in a row, or a Go test with no `t.Parallel()`, in JavaScript, TypeScript, Python, Go or shell. It also refuses a Bash command that runs a loop of real work one item at a time, pytest on two or more files with no `-n`, `ctest` or `cmake --build` with no `-j`, `go test -p 1`, and `node --test` at a concurrency of 1. It uses one reader per language on one shared shape: the kit's own lexer for JS/TS, Python's `ast` through `python3 -I`, `go/ast` for Go, and the kit's shell lexer [KWB-689]
- base: the tool `waits-scan` (`node .claude/tools/waits-scan.mjs`), which lists the waits a project already holds. The hook never refuses existing code [KWB-689]
- base: the skill `parallelize-the-wait`: find the waits that cost the time, tell independent work from dependent work, pick the form for each language, prove the result is identical, and measure before and after [KWB-689]

### Changed

- The kit's own sources pass the new check. proxy/'s Go tests run with `t.Parallel()`, except the node-runner tests, which are marked [KWB-689]

### Removed

- js-ts: the rule `parallel-independent-awaits`. Its law is now the base rule, for every language [KWB-689]

## 2.1.58 (2026-12-31)

### Fixed

- synth-creator, buildq: a compile or a link (cmake --build, ninja, make, xcodebuild and the like) has its own lane, apart from test runs, so a short rebuild no longer waits behind a test that runs for an hour; compiles queue against each other, and test runs against each other (KWB-662).
- base, the load governor: compiles hold their own slots, each lane up to the budget and both together never past 80 % of the cores; a rebuild of a few steps with no other compile running starts on 2 cores even over the load ceiling, and the watchdog leaves it running for 2 minutes. Test runs are no longer counted as builds in a build's job share (KWB-662).

## 2.1.57 (2026-12-31)

### Changed

- the kit's ship gate takes its share from the load governor before its tests start (KWB-658).

### Fixed

- synth-creator, time-guard: an agent resumed after its finish row keeps its worktree claim, so another agent writing there is told (KWB-655).
- synth-creator, time-guard: looks such as `ls | xargs -n1 basename`, `date` and a `for` loop over `diff` claim no worktree, so its own agent is no longer told it is used by another (KWB-656).
- synth-creator, fault-logged: an entry a script wrote in any of the project's worktrees this turn counts (KWB-657).
- base, template-law: the last lines of one function followed by the next function's usual opening are no copy (KWB-659).
- synth-creator, time-guard: a worktree counts as holding unsaved work only while its tree is dirty; the age of a commit, pushed or not, is no longer counted (KWB-660).
- synth-creator, fast-form-owed: a slow run named in any worktree's bug log is answered; it and fault-logged read the logs with one reader (KWB-661).

## 2.1.56 (2026-12-31)

### Fixed

- base, the shell reader: a process substitution `<( )` or `>( )` runs its own command and the outer command's words go on after it, so build-guard no longer refuses `diff <(grep ...) build/x.txt`, and now sees a build program run inside one (KWB-653).
- synth-creator, time-guard: a `cd` into a worktree followed only by looks (`git reflog`, `git rev-list`, `ps`, `sed -n`, the governor's question and others) claims nothing, so the worktree's own agent is no longer told it is used by another (KWB-654).

## 2.1.55 (2026-12-31)

### Fixed

- reverse-engineering, recordings-guard: a recording is judged by the file, not by a word in its folder's path, so copying tracked code (a test oracle's modules) into a scratch folder passes; audio, state, run and trace files are still refused (KWB-651).
- synth-creator, time-guard: a worktree is known by its absolute path, so another repository's worktree of the same name is no longer refused as used by another agent (KWB-652).

## 2.1.54 (2026-12-31)

### Fixed

- base, `kit.mjs worktree add`: a worktree that a live session reads its hooks from, or works in, is never switched to another branch or cleared; the heartbeat hook records it (KWB-649).
- base, `inside-the-project`: inside a kept worktree, a git-ignored scratch folder or a test's output folder may be removed; the build itself, a tracked path and the worktree are still refused (KWB-650).

## 2.1.53 (2026-12-31)

### Fixed

- kit: `test:changed` chooses the tests that list every hook when a pack hook is added, renamed or registered, so a hook missing from the hooks page no longer ships (KWB-648)

## 2.1.52 (2026-12-31)

### Added

- synth-creator, fast-form-owed: a call, test or measurement past five minutes is named by time-guard and the turn's end asks for a bug entry naming it with its fast form (KWB-644)
- synth-creator: a measurement run again over unchanged inputs is flagged and owes a cache key (KWB-645)

### Fixed

- reverse-engineering: doctor's recordings check reads only what configures a gate (CMake files, the scripts under test and tool folders, package.json, the layout), never a log or evidence of a past run, which made doctor and update exit 1 (KWB-647)

## 2.1.51 (2026-12-31)

### Added

- reverse-engineering: recordings live in one folder outside the repo (layout.json "recordings"): the rule, the recordings-guard hook, doctor red for a record variable pointing into a worktree, and no clean-up (build-sweep, the delete guard, clean, prune-builds, clear-scratch) touches that folder (KWB-641)

### Changed

- base, the warm daemon: its idle memory bound is 140 MB (was 130), by the user's decision; the pool stays at 4 warm workers. It read 129 to 130 MB on the last release and 129 to 131 MB on the change after it (KWB-646)

### Fixed

- synth-creator, time-guard: generated caches (__pycache__, *.pyc, .pytest_cache, node_modules) are no unsaved work (KWB-643)

## 2.1.50 (2026-12-31)

### Fixed

- base, file-size-guard: a git-ignored file, such as a script in out/scratch, is not held to the line limit (KWB-639)
- base: a layout.json "disable" of a hook holds at once, for the checkout the call works in, not only at the next update (KWB-630)
- base, kit-fresh: a session started in a worktree whose .claude lags the trunk is told at its start, with the merge command (KWB-637)
- base, kit.mjs worktree add: one add at a time chooses and switches an idle worktree, so two started together never get the same one (KWB-634)
- base, brief-guard and shape-law: a type or format name before the word (PCM, FM), "a"/"an" before it, a name in shape.json "types" or one a sense names, a file name in a comment, a subtraction and words quoted in a description of the guard are no instance (KWB-629)
- audio-core, sync-probe: a row may be judged by its period, as an echo against the dry strikes or by a duration ("judge"), with its own measured lag and its source ("tolerance"); a long division, such as a recorded loop, makes the cases longer (KWB-633)
- cpp, ctest-reach: a build graph longer than one string holds is read a line at a time (KWB-638)
- synth-creator, protect-vendor: a script writing into the scratch folder it names is let through (KWB-635)
- base, governor: a governed job is held to the cores it was granted, whatever it starts itself (the rest wait their turn), CLAUDE_PACKS_CORES says how many, and a Python script that runs a batch of its own is governed without asking (KWB-636)
- base: doctor names a configuration the kit does not have instead of crashing; a file under .claude answers no rule's named test (KWB-642)

## 2.1.49 (2026-12-30)

### Fixed

- synth-creator, build-sweep: only a build tree goes (a folder with CMakeCache.txt, build.ninja or the like), never scratch, evidence, a tracked file, the base worktree or the reuse pool; it removes nothing until layout.json says "guards": { "disk": { "sweep": true } }, saying what it would take; each removal is logged in .claude/logs/build-sweep.jsonl (KWB-640)

## 2.1.48 (2026-12-30)

### Changed

- A pack's pieces are on by default: `update` switches on every hook and check of an installed pack, the new ones included; a piece stays off only by a decision with its reason, the pack's `offByDefault` or the project's `declined` in `.claude/layout.json` (KWB-626)
- synth-creator: app-proof owes the guard proof and every part (`follows.entries`, `follows.pictures`, `controls.reset`, `controls.display`) unless the layout sets it `false`; pacing stays owed where the engine is the firmware (KWB-626)
- doctor is red on an `appProof` part set `false` with no reason in `declined["appProof.<name>[.<part>]"]` (KWB-626)

### Fixed

- `new` and the sync seed write the sync probe under the project's tests folder from its layout, not a fixed `tests/` (KWB-631)
- base: the pack manifests name every hook lib and selftest, and two selftest helpers are shared (`withFiles`, `judgedBy`), so the copy floor holds (KWB-628)

## 2.1.47 (2026-12-30)

### Added

- base, git-guard: credential.helper store, and an echo, printf, cat or tee of a token into git's config or a credentials file, are refused (KWB-627)

### Fixed

- base, git-guard: a push of a branch whose name holds a word such as config is no longer refused as a token stored in a config file (KWB-627)
- base, git-guard: the end-of-session check asks only for a push the guard itself takes; one it would refuse is told to the user instead (KWB-627)

## 2.1.46 (2026-12-30)

### Added

- audio-core: `design/time.json`, the time destinations manifest every audio project keeps (each timed parameter and block: rhythm or timbre, host then internal then MIDI, divisions, default, probe); `init` writes it and its first probe into a new project and `doctor` fails an audio project without them (KWB-625).
- audio-core: the tool `sync-probe`: the project renders a case, the kit judges it in audio at the clock's absolute beats (90, 120, 140 BPM, a tempo change with no click, a transport jump, internal, MIDI clock, a planted dead clock) (KWB-625).

### Fixed

- audio-core: sync was rules without enforcement, and is now built in and gated: `time-law` refuses a timed part with no row or a rhythm block off the one clock, `time-gate` refuses a landing or a release without a passing probe for every rhythm row; both are on by default. An existing project: write `design/time.json` (a row for every timed parameter and block), name its renderer under "render", run `sync-probe.mjs --all`, commit the reports, and put each rhythm block on `core::CoreHost` (KWB-625).

## 2.1.45 (2026-12-30)

### Added

- cpp pack: the rule `cpp-generators-declare-their-inputs` and the tool `build-idle`, which judges a built Ninja folder: every generator has `restat` and declares its script and imports, a build with nothing changed does nothing, one touched file is one compile (KWB-616).

### Fixed

- synth-creator pack, `buildq`: a build of a project with `CONFIGURE_DEPENDS` globs is sized (the glob check runs first), links are not counted, and a build with no work starts at once and takes no cores (KWB-615).
- `inside-the-project`, `clean`, `worktree add`: a process working in a worktree is seen on a machine whose process list is over 1 MB (KWB-622).
- `clean`: each tracked content is read once, only worktrees with something to clear are judged, it says what it is reading, stops at 60 s with nothing deleted, and one run at a time (KWB-617).
- global `version-pin-guard`: a copy of a dependency file into a git-ignored folder pins nothing (KWB-618).

## 2.1.44 (2026-12-30)

### Fixed

- A flaw in how packs were installed, now fixed (1 of 3): `update` held back every hook added to a pack after a project was set up and said so in one quiet line, so projects ran without gates the kit had while the gates' rules and libraries looked installed. Now `update` ends red and `doctor` fails until each held-back hook or check is switched on (`update --all`, or `enable`) or declined with a reason (`"declined"` in layout.json) [KWB-610]
- A flaw in how packs were installed (2 of 3): a synth could be set up without the synth-creator pack, so its laws never ran. Now a project with `juce_add_plugin` for a synth or MIDI input, or `guards.instrument` in layout.json, always gets the synth-creator configuration with audio-core, instrument-shell, midi and sound-design (and reverse-engineering for a reproduction), and `doctor` fails a synth without them [KWB-613]
- A flaw in how packs were installed (3 of 3): `check-before-doing` and `learn-as-you-go` took a fault as prevented when the kit's version held the fix, without checking that the fix ran in the project, so fixed faults came back and nothing said so. Now prevented means running: the lookup and `doctor` say which `kit:` prevention is not on, and how to switch it on [KWB-611]
- `inventory`: every hook, check, rule and skill of the installed packs that the project does not run, and why [KWB-610]
- After updating an existing project: run `update`, then `inventory`, and `update --all` to bring it level. The gates that now come in, and the report each asks for, are in the next line [KWB-610]
- Gates now on by default, in existing projects too, with the report each asks for: `app-proof` (fresh reports of the launched app before a step is ticked or landed), `chart-first` (the module chart committed before source is written), `coupling-gate` (a coupling map, and `couplings: checked` before a finish or landing), `crash-gate` (a passing crash test before a landing or release), `cpu-gate` (a fresh CPU report within budget before audio code lands), `census-first` (docs/editor/census.md before an edit-layer image prompt), `speed-plan-first` (docs/speed-plan.md before engine source), `settings-layer` (the standard settings layer), `release-lock` (locked at the first release). See docs/decisions.md [KWB-612]
- audio-core, `make-dev-signing.sh`: codesign uses the identity's key with no dialog (`set-key-partition-list`); it had asked for the login password at every build. A machine whose identity was made before this needs `security set-key-partition-list -S apple-tool:,apple:,codesign: -s -l "Local Dev Signing" ~/Library/Keychains/login.keychain-db` once [KWB-614]

## 2.1.43 (2026-12-30)

### Added

- base, lesson checks with an exact fix (`sh-rm-guarded`, `no-crlf-in-scripts`): a Write or Edit only they would refuse is corrected and let through, and the writer is told what changed; anything that needs judgement is still refused [KWB-603]
- The project's CLAUDE.md block gains "Right the first time": the refusals met most often, each with its rule and a passing form, for the hooks and checks installed [KWB-604]
- base, `refusal-watch` hook (on in every project): once a session, the mistakes refused 3 or more times in 7 days with the fix they call for, hooks judged wrong with no log entry, and the unjudged refusals with the command that marks them [KWB-607]
- `logs mark` takes several ids at once [KWB-607]

### Changed

- Rotated logs stay plain for 14 days, then move to `.claude/logs/archive/<month>/`, a gzip per file, checked byte for byte before the plain copy goes; every reader reads both; the kit deletes no log, and `clean` says how to delete archives by hand [KWB-606]

### Optimized

- `logs` reads a rotated log once and keeps its totals: on 800 MB of logs, over two minutes became 4 s, then 1 s [KWB-605]

## 2.1.42 (2026-12-30)

### Added

- audio-core: the rule `builds-are-signed-stably`, `.claude/tools/make-dev-signing.sh` (the user makes one signing identity per machine) and `.claude/tools/sign-dev.cmake` (signs each built bundle with it), so macOS keeps its permission answers across builds [KWB-602]
- The project's CLAUDE.md block carries a pack's `notes` lines; audio-core's says builds are signed with one stable local identity [KWB-602]

## 2.1.41 (2026-12-30)

### Fixed

- base, `agents-held` hook and rule: with someone there, a turn with background agents still running ends only once a job that wakes the session within half an hour is scheduled (CronCreate, ScheduleWakeup), so a user who has left does not come back to unmerged work and a stalled agent [KWB-601]

## 2.1.40 (2026-12-30)

### Fixed

- base, inside-the-project: the delete guard reads only the commands that run, so a command that writes source or notes naming a delete is no longer refused; a shell's `-c` text and heredoc are still judged [KWB-599].
- base, stay-inside: the selftest starts 11 git processes instead of 66, and none through macOS's git launcher, so it stays far from doctor's time limit on a loaded machine [KWB-600].

## 2.1.39 (2026-12-30)

### Added

- base: `guards.disk.keep` in layout.json lists paths no cleanup takes, for what a scan of tests and tools cannot see (KWB-598).

### Fixed

- base: `kit.mjs clean`, `worktree prune-builds` and the delete guard of `inside-the-project` keep a test's input cache: a folder under build/ that a tracked test or tool reads (by its path, its parent, its name as a path part or a pattern), each reported with its size and the file that reads it (KWB-598).
- base: `clean --apply` takes nothing in a folder holding committed evidence (KWB-598).

## 2.1.38 (2026-12-30)

### Fixed

- cpp, compile-cache: a build of a folder that cannot build is refused with the reconfigure to run: its CMakeFiles folder gone, its cached compiler gone, or a cached SDK include of another developer folder than its compiler's (KWB-592)
- synth-creator, build-guard: the build queue it names is a path that exists where the command runs, so a build in a linked library goes through it (KWB-593)
- synth-creator, protect-vendor and base's write guards: a straight-line program's reassigned path name is read, and a record's field naming a file is no write (KWB-594)
- base: every refusal ends with its id and the command that marks it (KWB-594)
- base, resident daemon: a PostToolUse call a hook complains of is still recorded (the source index, the agent ledger, the skill log, the parameter lock); a full disk left them all unrun (KWB-597)
- the kit's release gate runs again the test file that failed, never the helper a contract test is written in, and refuses a failure it cannot map (KWB-596)

## 2.1.37 (2026-12-30)

### Added

- cpp: the rule `cpp-a-plant-compiles-only-its-file`: a test plant compiles only the file its fault lives in and links the rest from one shared OBJECT library, the framework is one static library, and the shipped product keeps its own compile (KWB-591).
- cpp: `build-preflight/build-speed-and-size.md`, the record of the build measures, the targets a project is held to, how to measure each, and what to do when one is missed (KWB-591).

### Changed

- cpp: the size watch also speaks under its total limit: a source compiled by more than 8 targets, or a build folder over 10 GB (`guards.disk.folderGb`), and it names the record. `kit.mjs clean` names them too (KWB-591).
- cpp, skill `build-preflight`: one more step, count the targets that compile the app's main source (KWB-591).

## 2.1.36 (2026-12-30)

### Added

- base: `kit.mjs clean` reports what the disk holds (each worktree's build size, branch, landed, idle or pooled, scratch output, evidence, .pack-new files, the compiler cache, the largest build folder's targets) and deletes nothing; `--apply` clears the build folders of idle worktrees outside the reuse pool and old scratch no tracked file names (KWB-590).
- cpp: build output past `guards.disk.warnGb` (150 GB) is said once a session, with the largest folder and the objects its targets compile again and again (KWB-590).
- base: `init`, `add` and `update` end with the `git add` of every file the run wrote, new ones included (KWB-587).

### Fixed

- base: doctor fails when a committed hook or tool imports a file git does not track (KWB-587).
- base: `update` run in a worktree writes that worktree's layout.json and package.json, never the main checkout's (KWB-588).
- base: the resident daemon runs a hook that failed to load on a fresh worker once its files change, with no restart (KWB-589).

## 2.1.35 (2026-12-30)

### Added

- base: `kit.mjs worktree add` switches an idle worktree that already holds a built build folder to the new branch, so its build is incremental; `--fresh` makes a new one, and a new one says why none was reusable (KWB-585).
- base: inside-the-project names an idle built worktree when `git worktree add` or an agent brief asks for a new one (KWB-585).
- base: a base worktree per compiled project, on the trunk, made by `init` and `update` and named in layout.json `guards.git.baseWorktree`; `kit.mjs worktree base` brings it up to date and builds it (KWB-586).
- base: inside-the-project refuses a command that would delete or empty the base worktree or a kept build folder, says what it costs, and allows it when the user asks for it (KWB-586).
- cpp: `cmake-shared.mjs configure` takes each pinned fetched framework from one folder for the whole machine; `measure` says how many compiles the cache served and how many ran (KWB-585).
- cpp: compile-cache says when a configure would fetch a checkout's own copy of a framework (KWB-585).

### Changed

- base: `worktree prune-builds` keeps the reuse pool (the base and the `guards.disk.keepBuilt` newest built worktrees), clears oldest first, and clears nothing while the compiler cache is nearly full unless `--force` (KWB-586).
- base, cpp: the worktree and compiler cache rules, the load and build-preflight skills: reuse a built build folder; it is not pure cache (KWB-585, KWB-586).

## 2.1.34 (2026-12-30)

### Fixed

- base `quiet-test`: the Mac focus guard costs close to nothing: one look a second, one `lsappinfo` call while nothing changes, tools spawned by full path (a runner used 70% of a core before) [KWB-583]
- base `quiet-test`: an app a test run brought to the front is sent back again on macOS 27, whose `lsappinfo` words the answer differently [KWB-583]
- global `gnu-shell`: a session's PATH no longer grows by eight entries at every resume, clear and compact; run `npx @thedecipherist/claude-packs global add` to take it [KWB-584]

## 2.1.33 (2026-12-30)

### Fixed

- synth-creator, `buildq`: each running build is handed its share of the cores, (cores - 1) / builds running, never over its grant, on its command line (`--parallel`, `-j`) and in its environment, and says the count; a lower count the command names stays (KWB-582).
- synth-creator, `buildq`: a long test run (CTest's recorded time, or what the same command took last time) waits until the load is under half the governor's ceiling and says why (KWB-582).
- base and synth-creator, skills `load` and `build-through-the-queue`: a line on the job share and the held long run (KWB-582).

## 2.1.32 (2026-12-29)

### Added

- cpp: `compile-cache` watches the shared compiler cache at a session's start and on a build: at 90% of its limit, or when it has thrown entries out since the last look, Claude is told once a session to ask you whether to raise it, with the command and a size from the disk's free space. It never blocks a build (KWB-581).
- `machine install` (run by `init` and `update`) sets ccache up where it is installed: `base_dir` at the folder that holds your projects, `hash_dir = false`, and a larger `max_size` when the disk has room (a fifth of the free space, at most 100 GB). It prints each setting it changed, with the old value (KWB-581).

## 2.1.31 (2026-12-29)

### Added

- audio-core: the rule `values-shown-by-their-law`: every control shows its value by its parameter's display law, never the raw stored number, and a centred control's ring lights from its zero (KWB-578, KWB-579).
- audio-core: the rule `modulated-controls-show-it`: a control the modulation matrix, a free envelope recorder or automation reaches shows the applied value on its own ring, and the knob stays put (KWB-580).
- synth-creator: an opt-in proof in app-proof's controls report, `appProof.controls.display`: no raw value shown, centred rings from their zero, a live modulation ring, and each plant seen red (KWB-578, KWB-579, KWB-580).

### Changed

- audio-core: `design-the-edit-layer`'s census has the columns "zero" and "shown as", and `new-panel-control` asks for the display law and the zero (KWB-578, KWB-579).

## 2.1.30 (2026-12-29)

### Added

- audio-core: a coupling map of every stateful element (select, lamp, screen, tab, switch, list, page), with rule every-control-is-in-the-coupling-map and skill trace-couplings (KWB-572).
- audio-core: hook coupling-gate refuses a new element with no row, a hand-edited chart, and a step end or landing that does not cite what a touched element reaches; an existing project switches it on in layout.json "enable" (KWB-572).
- audio-core: tool coupling.mjs checks the map as the test coupling.map, draws one Mermaid chart per area, traces one element and merges what the code and a census show (KWB-572).

### Fixed

- synth-creator: app-proof no longer reads the step tool's words inside a quoted string or a heredoc as ending a step (KWB-573).

## 2.1.29 (2026-12-29)

### Added

- README: a Changelog section with the last five releases (KWB-574).
- `npm run ship`: a release needs a stated change; it refuses a branch with no file in docs/changes/ (KWB-574).

### Changed

- CHANGELOG: every release since 2.0.0 rewritten as Added, Changed, Fixed and Optimized lines (KWB-574).

### Fixed

- global: `global add` installs a library it had left out since 2.1.24, so `version-pin-guard` runs again (KWB-575).

## 2.1.28 (2026-12-29)

### Added

- audio-core: hook `crash-gate`, rule `crash-test-the-host-lifecycle` and skill `crash-test`. A plug-in is crash-tested on the host's lifecycle paths before a release (KWB-570).

## 2.1.27 (2026-12-29)

### Fixed

- base: `folder-law` no longer refuses a new source file in the project's scratch folder (KWB-569).

## 2.1.26 (2026-12-29)

### Fixed

- cpp: `ctest-reach` follows every built file a test runs or is handed, so those tests are no longer left out (KWB-568).

## 2.1.25 (2026-12-29)

### Added

- cpp: tool `ctest-reach` names the tests a change reaches in a CMake and Ninja project (KWB-567).

## 2.1.24 (2026-12-28)

### Fixed

- base: `protect-vendor` no longer refuses a program that only runs a built program (KWB-565).
- The kit's linked checkout is built after a release, so linked projects run the released code (KWB-566).

## 2.1.23 (2026-12-28)

### Added

- audio-core: rule `build-only-what-the-plugin-plays`, skill `plan-for-speed` and hook `speed-plan-first`. A firmware rebuild decides what the plug-in never needs before the engine is written (KWB-551).
- audio-core: rule `no-maker-name-printed`. An image prompt or mock-up that names a hardware maker is refused (KWB-561).

## 2.1.22 (2026-12-28)

### Changed

- Working on the kit: a change runs only the tests it reaches, never the whole suite again (KWB-552).

## 2.1.21 (2026-12-28)

### Added

- synth-creator: `time-guard` warns when the disk is filling (KWB-551).
- base: `kit.mjs worktree prune-builds` clears the build trees of landed worktrees (KWB-551).

### Optimized

- Working on the kit: the release gate picks far fewer tests (one release had picked 260 of 481) (KWB-552).

## 2.1.20 (2026-12-28)

### Fixed

- synth-creator: a `build-guard` refusal of a test run now counts the fixture tests ctest adds (KWB-549).
- `logs` reads refusals from the main checkout and every worktree (KWB-550).

## 2.1.19 (2026-12-28)

### Fixed

- synth-creator: `time-guard` no longer warns that a committed and pushed worktree holds unsaved work (KWB-547).
- base: `kit.mjs worktree add` and `worktree link` run when the kit is newer than the project's lock (KWB-548).

## 2.1.18 (2026-12-28)

### Fixed

- `shape-law` no longer reads a member named `index` as a container of instances (KWB-543).
- `update` refuses a linked kit checkout that is behind, instead of installing an older kit (KWB-544).
- `update` no longer reports rules as edited when only their generated paths differ (KWB-545).
- The kit's own lint leaves the `out/` scratch folder alone (KWB-546).

## 2.1.17 (2026-12-28)

### Changed

- synth-creator: `build-guard` judges the lead as it judges an agent. A whole build or test run passes only when the user's prompt asks for a full run (KWB-535).

### Fixed

- An install no longer narrows the Go PATH block in shell profiles (KWB-538).
- base: scratch advice reads the caller's environment (KWB-537).

### Optimized

- base: hooks start git without macOS's launcher (19 ms a call instead of 200) and the `git-guard` Stop went from 13 s to 0.6 s on one Mac (KWB-536).

## 2.1.16 (2026-12-27)

### Added

- A page of its own for every skill, rule, check and hook under docs/catalog.

## 2.1.15 (2026-12-27)

### Changed

- README: the AN1x is shown first among the synths, with its panel and Edit layer pages.

## 2.1.14 (2026-12-27)

### Changed

- synth-creator: rule `edits-paced-like-the-panel` spaces each kind of parameter by its own measured apply time (KWB-531).

## 2.1.13 (2026-12-27)

### Changed

- README: the mock-up studio section is back; npm's own site was why the page was blank (KWB-529).

## 2.1.12 (2026-12-27)

### Added

- synth-creator: rule `edits-paced-like-the-panel`. A unit running real firmware gets edits at the rate of its own panel (KWB-531).

## 2.1.11 (2026-12-27)

### Added

- The status line shows one row for every project with live work, also work outside a work order (KWB-530).

## 2.1.10 (2026-12-27)

### Changed

- README: the mock-up studio section moved to docs/mockup-studio.md, to test why npm showed no README (KWB-529).

## 2.1.9 (2026-12-27)

### Fixed

- README: a code block inside a list was rewritten, a first attempt at npm showing no README (KWB-529).

## 2.1.8 (2026-12-27)

### Fixed

- The README is under npm's size limit again (32 KB, from 125 KB); the long parts moved to docs/ (KWB-527).

## 2.1.7 (2026-12-27)

### Added

- README: a section on the mock-up studio.

## 2.1.6 (2026-12-27)

### Fixed

- `npm run ship` waits until npm serves the new version before it reports a release (KWB-526).

## 2.1.5 (2026-12-27)

### Added

- audio-core: skill and tool `mockup-studio`. Edit layer pictures are made and checked as one job, not prompt by prompt in chat (KWB-525).

## 2.1.4 (2026-12-26)

### Added

- audio-core: hook `census-first` and rule `census-before-the-prompt`. An edit layer image prompt is refused when its controls are not the manual's (KWB-522).

### Fixed

- `global add` installs two libraries it had left out, so `version-pin-guard` runs again (KWB-523).

## 2.1.3 (2026-12-26)

### Fixed

- base: `protect-vendor` no longer reads a path a script only lists as a write (KWB-517).

## 2.1.2 (2026-12-25)

### Fixed

- base: a remote branch is read from the remote's own head, not a stale local ref (KWB-514).
- base: a `git-guard` refusal says that nothing in the call ran (KWB-516).

## 2.1.1 (2026-12-25)

### Added

- sound-design: skills `set-up-a-unit-for-measuring`, `set-the-level-for-a-unit-run` and `compare-a-bank-on-the-unit`, tool `unit-session`, rule `no-unit-session-while-the-user-is-at-it` (KWB-493 to KWB-499, KWB-508).
- audio-core: rules `output-guard-last-stage`, `the-header-is-the-same-on-every-page` and `a-control-that-does-nothing-is-dimmed`, check `processor-ends-through-the-guard` (KWB-497, KWB-506).
- synth-creator: `app-proof` can require one patch load path, double click to default and pictures that follow their parameter (KWB-505, KWB-509, KWB-510).

### Changed

- base: unattended runs may fix and land in the house's own repos, and do not sit idle behind their own run (KWB-488, KWB-489).
- Guesses are marked as guesses and overturned claims are said first (KWB-507).

### Fixed

- False refusals gone in `shape-law`, `brief-guard`, `once-only`, `build-guard`, `emulator-in-the-library` and `folder-law` (KWB-490, KWB-492, KWB-500 to KWB-502, KWB-504).
- `time-guard` reports an unchanged stalled worktree once, and accepts a shared worktree named in the brief (KWB-450, KWB-451).

## 2.1.0 (2026-12-22)

### Added

- `machine install`, run by `init` and `update`: installs Go and the project's language servers and proves each one runs (KWB-487).
- base: hook `toolchain-ready` refuses writes and commands while Go or a needed server is missing. It is on by default; disable it in layout.json (KWB-487).

## 2.0.21 (2026-12-22)

### Fixed

- base: the `git-guard` selftest no longer fails on a loaded machine (KWB-484 to KWB-486).

## 2.0.20 (2026-12-20)

### Changed

- instrument-shell: the maker's mark is one line after the synth's name; rule `maker-mark-after-the-name` replaces `maker-mark-top-right` (KWB-483).

## 2.0.19 (2026-12-20)

### Added

- instrument-shell: rule for the maker's mark on a synth's panel (KWB-482).

## 2.0.18 (2026-12-20)

### Added

- audio-core: rule `main-volume-knob`. Every plug-in has a main volume knob that is never hidden (KWB-481).

## 2.0.17 (2026-12-20)

### Added

- base: skill `write-an-image-prompt` (KWB-478 to KWB-480).

### Fixed

- `chip-search` also finds work on the reference library's unmerged branches and says it is not on main (KWB-477).

## 2.0.16 (2026-12-20)

### Added

- reverse-engineering: hook `emulator-in-the-library` refuses an emulator written inside a project (KWB-474, KWB-475).
- base: the `git-guard` Stop names unmerged branches of the reference library and linked repos (KWB-476).

## 2.0.15 (2026-12-20)

### Fixed

- reverse-engineering: a ledger path keeps a backtick in its name (KWB-470).
- instrument-shell: route reachability no longer counts a way back as a way in (KWB-471).
- audio-core: `cpu-gate` judges the report made from the current audio code (KWB-472).
- `kit.mjs logs` runs when the installed kit differs from the lock (KWB-473).

## 2.0.14 (2026-12-20)

### Added

- base: hooks `learn-as-you-go` and `check-before-doing`, skill `learn-as-you-go`: past bugs are shown before work starts, and a closed bug names what prevents it (KWB-448, KWB-449).
- base: hook `ends-by-itself` refuses a command with no end and no timer, such as `tail -f` (KWB-447).
- base: hook `library-first`, so chips and factory banks are filed once, in the reference library (KWB-443 to KWB-445).
- base: tools `clear-scratch` and `start-project` (KWB-453, KWB-456).
- audio-core: rule `patch-display-steps-and-opens` (KWB-454).
- global: skill `claude-packs-publish` and `npm run ship` (KWB-455).

### Changed

- The load governor measures free CPU, not the load average, and the first waiting build gets cores after two minutes (KWB-460, KWB-466).
- `shell-traps` refuses an `rm` of a relative path in a command that changes directory (KWB-453).

### Fixed

- The status line shows the kit version the project has now (KWB-462).
- The status line no longer waits on git while it draws (KWB-463).

## 2.0.4 (2026-12-18)

### Changed

- README: the synth pictures and text corrected (KWB-442).

## 2.0.3 (2026-12-18)

### Changed

- README: video links for the V-Synth GT and Supernova II.

## 2.0.2 (2026-12-18)

### Added

- README: a section on synths built with the kit.

## 2.0.1 (2026-12-17)

### Added

- docker: check `compose-restart-has-a-limit`. A restart policy without `max_attempts` is refused.

### Fixed

- `lsp install` says where a language server went when its folder is not on PATH (KWB-440).

## 2.0.0 (2026-12-17)

### Added

- base: hooks `no-polling`, `governor-route`, `agents-held`, `ledger-ids`, `lsp-ready`, `wsl-home` and `kit-fresh`; skill `find-the-cause`; rule `ask-the-language-server` (KWB-156, KWB-199, KWB-204, KWB-403, KWB-435).
- synth-creator: hook `app-proof`. A step that touches sound or UI is proved on the app the user opens (KWB-372 to KWB-377).
- base: check `gate-never-moves-the-cursor` (KWB-428).
- admiral: a new pack with the skill `drive-a-session-through-admiral`.
- `claude-packs top` shows every project's sessions and agents; `worktree add` and `worktree link` make worktrees inside the project (KWB-412).
- `lsp install` and `load ask`.

### Changed

- The kit is strict TypeScript; `init` gives a JavaScript project TypeScript and the language server, and new `.js` files are refused there.
- Look reports must pass more measures: repaint cost, every factory preset, a census of every drawn element (KWB-376, KWB-423, KWB-433).
- Heavy commands wait for their share of the machine, and one build of a build folder runs at a time (KWB-406, KWB-438).
- `--help` lists every command in groups.

### Fixed

- Many false refusals gone, 218 standing ones from 74 causes in one synth project alone (KWB-314 to KWB-365, KWB-420 to KWB-422).
- A broken or stale install repairs itself or is refused (KWB-382 to KWB-387).
- The kit runs on Linux (WSL) as on macOS (KWB-152).

### Optimized

- One resident process per project runs the hooks behind a small Go proxy, so a tool call no longer starts Node once per hook.
- The page-drawing rules load only when drawing code is touched, about 3,100 tokens less in other sessions.

## Before 2.0.0: entries kept as they were written

## 1.8.2 (2026-11-11)

1.8.0 and 1.8.1 were never published: their work is here, with what followed them.

- `no-find` (base, on in every project, `update` included): `find`, `bfs`, `fd`, `locate` and `mdfind` are refused as commands, anywhere in a line, past wrappers and `xargs`, unless the user's prompt that turn asks for one by name ("use find to …"; a question about one asks nothing). The refusal says where to look: the order's sources with their paths, the layout's folders, Glob and Grep on a named folder. A BANDWARP agent's `find / -name QwertyPlayer.h` searched a Mac's whole disk for a minute and a half for a file the order lists in `~/projects/synthcore` (KWB-154). Its selftest, 18 cases, each law seen red.
- The status line and `status` show an agent from its first minute: a worktree on the order's own branch (`work/<order>-<name>`) is that order's agent, "not started yet" while its branch has nothing of its own and nothing runs in it; a merged one untouched for two hours is left out unless work runs in it. Where no heartbeat hook runs yet, an agent's last call comes from Claude Code's own transcripts. The lead's own work (its builds, its gates) shows on its order's row beside its agents.
- Logged for the next release: KWB-151 (the same warning flags are not the same law on every compiler), KWB-152 (the kit is not proved the same on Linux, macOS and Windows), KWB-153 (a test the kit runs has no memory or time limit), KWB-155 (a file in one worktree read as a copy of itself in another).

- The runs as a tree, in `status` and the status line: a project, its orders under it when it has more than one, each order's agents under the order (`├`, `└`, `│`); a lead working alone is said on its order's row ("lead on W9 …"), never as a row of its own; a run in a worktree is named by its project (`VSYNTHGT (ui-look)`), never the worktree's folder. Once other machines are listed every run says where it runs, this machine's too (`PC:`, `MAC:`; remotes.json's `"name"`, else `mac` on macOS and `pc` elsewhere). The process check measures the lead's checkout as well, so a lead's build shows its processes, cores and memory. `test/run-remotes.test.mjs`.
- KWB-149: a build yields with `nice` on every system; on macOS it ran under `taskpolicy -b`, background work, which macOS keeps on the efficiency cores: a Mac's build used about 2.5 cores of 18. KWB-150: a job takes the core budget divided by the jobs running as it starts, its own counted, never less than its slot's share: a build alone on a quiet machine had compiled at `-j 3`. `test/core-budget.test.mjs`.
- KWB-148: `toJson` writes an object that appears twice side by side in full both times; only an object inside itself is a circle. `test/json-helper.test.mjs`.
- The runs of other machines: `~/.config/claude-packs/remotes.json` lists them (`name`, `ssh` as `~/.ssh/config` names the host, and `dir`, a project there whose kit answers). `status` and the status line ask each for its `status --json` over ssh, with no password prompt, a 5-second connect limit and 20 seconds in all, from the background refresh, so nothing waits on a machine that is asleep; its runs show as `MAC: SHOP` with their agents, measured on that machine. A machine that cannot be reached, or whose kit has no `status`, is a red row that says so. `status --dir` asks no machine. `test/run-remotes.test.mjs`.


- The kit's status line (`base`): every project shows what is working and where it is. The top line starts with the kit version that project runs (from its lock), then the model and effort, the context used, and the 5h and 7d quotas on a subscription or the session's cost on API billing; the model shows red when a fallback swapped it from the one pinned in the user's settings. The second line has the branch, its uncommitted files, ahead and behind, the last tool with its target and the last shell command, read from the session's own transcript. Below them, every unattended run on the machine: `PROJECT [bar] NN% > agent > step [bar] NN%`, an agent quiet for 30 minutes in red. The runs are found in the background at most every 30 seconds and drawn from a cache, so a render never waits (about 70 ms); any feed that is missing or broken draws nothing. `init` and `update` wire it in `.claude/settings.json` with `refreshInterval: 1` where the project has no status line of its own; a project's own is kept and the install says so; `layout.json` `"disable": ["tools/statusline.mjs"]` takes the kit's out. `test/statusline.test.mjs`.
- Every agent's sign of life, kept by the hooks, never by the agent: `heartbeat` (base, async on every tool call before and after, on by default with `update` too, since it refuses nothing) writes what each agent did last into the main checkout's `.claude/logs/heartbeats/<worktree>.json`. Each refresh also checks what really runs in each agent's worktree (processes, cores and memory from `/proc`, or one `lsof` call on macOS) and whether its build waits for a slot of the build queue (the slot layout is one file now, `hooks/lib/build-slots.mjs`, read by `buildq` and the check). An agent's row: `♥ 12s ⚙ 13 proc · 1.3 cpu · 322M ram READ <target>`, `⟳` while a call runs, columns aligned and as wide as their widest value; red when it is stuck by the evidence, no call for 5 minutes or a running call with nothing working in its worktree. A project's percent counts each agent's own progress, so it moves while the lead waits on its agents. `heartbeat --selftest`, its worktree case, `test/run-status.test.mjs`.
- One JSON helper (KWB-146): `packs/base/hooks/lib/json.mjs`, `toJson`, `parseJson`, `readJson` and `writeJson`, none of which throws: a circular reference, a BigInt, an Error and a `toJSON` that throws are each written, bad or missing text gives the fallback, and a file is written whole through a part file. Everything new in this release calls it, and `lib/global.mjs`'s strict reader is built on it. `test/json-ratchet.test.mjs` counts the raw `JSON.parse` and `JSON.stringify` calls left in the kit (560) and is red if the count rises, until the migration takes it to zero. `test/json-helper.test.mjs`.
- The run readers (`run-status.mjs`, `run-discovery.mjs`) live in the hooks lib, where the installed status line reaches them; `lib/run-status.mjs` re-exports them. `status --json [--out <file>]` prints the report as data.
- `claude-packs status`: where every unattended run stands. It finds the runs alive on the machine from their `run.sh` processes (or one project's orders with `--dir`), and prints one line per project, `NAME [bar] NN%   X of Y items left, N agents`, then one per agent, `> name > step [bar] NN%   what it is doing`, or the lead's current step when no agent runs. `--watch <minutes>` prints it again on every tick. The unit is the item, a step's numbered items plus one for its Done when; the run's own `status.json` and each agent's `agents/<name>.json` in its worktree win, and an order without them is counted from its `progress.md` lines, a step marked done counted whole. A status file that is not JSON is ignored, never a crash. The work-order `PROMPT.md` now tells every run to keep both files. `test/run-status.test.mjs`.

## 1.7.2 (2026-11-10)

- Smoothing is always on (KWB-145): `realtime-guard` judges every project with `audio-core`, with no setting that switches it off. Without `guards.smoothing` the smoothing module is any folder named `smooth` (and the copy trees) and the scope the project's audio code; the key only names them more exactly. Existing projects take it with `update`: only lines an edit adds are judged. It also refuses a bypass switched in one sample (`if (bypassed)`), which clicks, and `smooth-continuous-parameters` now says every switch that changes what is heard crossfades through the smoothing module, and the click gate covers stepped controls and bypass.

## 1.7.1 (2026-11-10)

- Every work order ends its build with the README (`base`'s new skill `write-the-readme`, and a README step in the plugin, rebuild and generic templates, right before the last review): written last, when the UI is finished, the product's own screenshot on top (rendered by the product through its real code path, never a mock-up), what it does, install, first use, build, requirements, what is not done yet, the licence; every link and command checked, the `humanize` pass recorded. `test/workorder.test.mjs`.
- KWB-144: `update` no longer writes `"settingsLayer": []` into a project that never had the key (1.7.0 did).
- KWB-143: `npm run release` reaches GitHub over HTTPS with `$GH_TOKEN` (through a credential helper, never on a command line), never through an SSH origin, and refuses to start without the token.

## 1.7.0 (2026-11-10)

- A menu is one route table (`instrument-shell`): the rule `menu-is-one-route-table` and the tool `route-table.mjs`. `check` judges the table a project writes from its own: one outcome for each page, input and condition, every page reached from the start, a way back to the start from every page, every input routed or declared inert with its reason, every pulldown and window closing back to the page beneath, and no route to a page or input that does not exist. `mermaid` draws one diagram per branch from the table, for a person to read; the table stays the source. Each law is seen to catch its planted fault (`--selftest`, `test/route-table.test.mjs`).
- Every plugin has a settings layer with the standard settings (`audio-core`): the rule `settings-layer-owns-the-devices` (the standalone built as the project's own app round `StandalonePluginHolder`, so no JUCE Options button; one `AudioDeviceManager`; tabs along the top, each tab scrolling; the audio and MIDI tab's standard rows: devices, channels, sample rate, buffer, mute input to avoid feedback, the MIDI inputs, Enable QWERTY) and the hook `settings-layer`, which refuses a write to the layer (`layout.json` `"settingsLayer"`) that leaves out a standard setting, and a CMake write that adds a JUCE Standalone in JUCE's own window. The standard settings are one list (`hooks/lib/settings-standard.mjs`); a group a plugin has no use for is left out with its reason. `doctor` runs its `--status`: a JUCE plugin with no settings layer is red. `ui-mockup` renders the settings layer as a screen of every plugin.
- What a layer hides does no work (`instrument-shell`): the rule `hidden-under-a-layer-is-idle` (under an opaque layer nothing is drawn, ticked or animated, what shows through a translucent one still is, the sound and the parameters go on, and the page beneath is drawn once at close at its current values) and the skill `prove-hidden-is-idle` (paints and ticks counted under every layer for a second, 0, with a planted meter left running seen red).
- `menu-map` reads the routes as well as the pages: which press opens which page, from the firmware's own page changes, with the manual as the second source.
- KWB-141: `test-changed` sends a change under `planner/` to the planner test.
- KWB-142: `workorder` and `new` refuse a name that starts with `-`, so `workorder --help` no longer writes `docs/workorders/--help/`.

## 1.6.1 (2026-11-10)

- `DISCLAIMER.md` (shipped in the package) and a Disclaimer section in the README: no warranty, the user answers for what they build and for having the right to every source a project reads (firmware, manuals, recordings), reverse engineering is for learning and interoperability and the law and licences that apply must be checked before using what it finds, tools the kit points to (Ghidra among them) are their makers' and their output is a claim to prove, product names belong to their owners, and none of it is legal advice.
- The README's first line links GitHub and its releases beside npm, so npm's page leads to the repo.
- `npm run release` (`scripts/release.mjs`, the kit's own, not shipped): one release the same way every time: npm, the tag, and a GitHub release whose notes are the version's CHANGELOG section. It refuses off `main`, on a dirty tree, or when `main` is not GitHub's, and skips each step already done. `test/release.test.mjs`.
- Image prompts quote every word to be drawn: `ui-mockup` (a new law), the walkthrough's 5.1 and `start-from-a-workorder` put each title, label, scale mark and readout in double quotes, with the rule that the only text drawn is the quoted text. An unquoted word is read as description, and one mock-up came back with labels no order named. A misspelled word is never a reason to render again: the build draws every word from the order, in code. `test/planner.test.mjs`.

## 1.6.0 (2026-11-09)

The kit's claude.ai side: the planner a person uses to get from "I want to build a synth" to a finished work order, and the kit commands that make its hand-over true. Work order `planner`.

- `planner/` (new, shipped in the package): three skills for claude.ai. `workorder-writer` is the interview, nine stages from the idea to `workorder.md`, every question one of two (what are you making, what makes it done), with `questions.md` and `stages.md` beside it; it writes the order's install block and a ten-line `summary.md`. `start-a-build` is the hand-over (the machine, WSL and LSP, the commands, where the order and the pictures go, the start sentence, or the whole set-up over a GitHub connection), with `handover.md`. `ui-mockup` makes the design pictures: 16:9, Nano Banana Pro through OpenArt, iterated by image, approved only on six checks (counts, depth, alignment, readability, live parts, clutter), with `analyse-a-mockup.md`; never an HTML prototype.
- `planner-skills --zip <dir>`: one zip per claude.ai skill, five in all: the planner's three, and `design-a-preset` and `synth-cost` from their packs as they are. `claude-ai-skill` now writes the planner's `workorder-writer.zip` (its 1.5.0 prompt file is gone: one interview, not two).
- `workorder <name> --template generic|plugin|rebuild`: the templates live in `prompts/workorder/templates/`; `generic` is the default, and an unknown name is refused with the list. `plugin` is new: a synth or effect with the house's decisions written in (the stack, gates and pluginval from commit one, the chart and the parameter table before any DSP, one step per sound part with its `[if ...]` markers, the panel from the approved render, presets, the realtime audit, a named host list). Every template carries an install block, and the synth ones the "never prototype the UI in HTML" line.
- `workorder check <name>`: the pre-flight. It refuses, naming each, a placeholder left outside a code fence, a step whose Done when holds no number and no path to a test, a skill named that the project has not installed (with the pack to add), and a red `doctor --strict`; an order with no install block is warned. `workorder <name>` prints the same at its end; `run.sh` runs it before the first session and starts nothing on a refusal (exit 5), and `PROMPT.md` asks for it first.
- `init --from <workorder.md>` and `new <name> --from <workorder.md>`: install from the order's install block (one fence with the info string `claude-packs`): its configuration and packs, then its layout keys (`enable`, `looks`, `guards`, `commands`, ... the keys a project owns), then an update. A key the kit does not read is refused by name and nothing is installed. The block is parsed with `yaml` 2.9.1, the kit's one runtime dependency (`docs/versions.md`). `new <name> --template <t>` also writes the project's work order from that template.
- `synth-cost` (`audio-core`, skill): the cost ledger, units per voice against the budget, the cuts in order of least pain, effects global by default; `cpu-worst-case-per-block` replaces the ledger's estimate with the W0 measurement and holds the gate to it.
- `design-a-preset` (`sound-design`) is now the patch document: the method, the gate, the vocabulary with the house engines generalised, and its references loaded by kind (`building-blocks.md`, `tables.md`, `what-a-synth-needs.md`, fifteen `categories/<kind>.md`, generic recipes only). `presets-are-named-and-neutral` grows the bank laws: levels measured, never typed (-6 dBFS peak on a four-note chord at v100, the bank within 1 LU, mono under 120 Hz, nothing under 40 Hz, limiter off), a pad's release at least its attack, velocity audible and never only volume on a pad, the wheel does something, the delay off the arp's subdivision, glide off by default.
- `prove-a-bank` (`sound-design`, tool): the bank's measurable gate on renders from `bounce-a-plugin` and the patch values: chord peak, bank loudness, mono lows, energy under 40 Hz, tail, first sound, velocity in level and colour, wheel, sync at 90, 120 and 140 BPM, delay against arp, pad and bell release, organ velocity. `audio-core`'s `wav.mjs` returns every channel and writes a float WAV; `spectrum.mjs` exports its FFT.
- Two `sound-design` checks, measured on the house banks: `preset-name-no-brand` (a machine or brand name in a preset name; 1 hit in 2,086 presets) and `preset-not-default-envelope` (a text patch that never sets its amp envelope).
- `run-a-workorder` (`base`, skill): the run's half of `write-a-workorder`: the check before the first session, how to start and leave a run, what to watch, how to change one, agents in the foreground, landing once. `write-a-workorder` names only installed skills, carries the install block, and starts from the three templates.
- The work-order prompt lands one branch per order and ends with the tests the branch's changes reach, not a branch per step and the full suite (KWB-128).
- An update no longer writes `"chart": []` into a layout that set none, which made `chart-first` look for no chart at all and refuse every source write in a `synth-creator` project (KWB-136; unreleased since the public repo's first commit).

## 1.5.0 (2026-11-09)

What a review of the kit against outside sources on how plugin builds go wrong found missing (the JUCE forum and docs, the KVR DSP forum, published plugin guidelines, other Claude Code plugin workflows), the two house design laws that lived only as claude.ai skills, and the unreleased work since 1.4.0. Work order `research-gaps`.

- `gates-from-commit-one` (`instrument-shell`) gates the plugin as a host sees it from the first commit: pluginval at strictness 10 on every format the build makes, and `auval -v` on macOS within 30 s, what `host-parameters-at-scale` demands at release. The kit ships no skeleton, so the skill gives the exact ctest lines (`find_program (PLUGINVAL pluginval REQUIRED)`, the VST3 bundle from `JUCE_PLUGIN_ARTEFACT_FILE`, `auval` with a 30 s `TIMEOUT`).
- `editor-destruction-order` (`audio-core`, rule) and its check `editor-teardown-order`: an editor's destructor resets its attachments before `stopTimer()` and `setLookAndFeel (nullptr)`; attachments left to member order are declared after their controls; the processor never holds a raw pointer to its editor, and the editor can be deleted while the processor runs. Measured on 132 house editor files: no hits; a fault planted in a real house destructor is caught.
- `chart-first` (`synth-creator`, hook and rule): a write under a source folder is refused while the checkout has no committed, non-empty Mermaid chart of its modules and routes (`layout.json` `"chart"`, default `docs/**/*.mmd`); a change to a route changes the chart first.
- `no-html-prototype` (`synth-creator`, check): an HTML document under the source or design folders is refused. The panel is designed once, in the reference picture, and drawn in code; a page beside it is a second design nothing holds to the first. The new rule `ui-drawn-in-code` states both laws.
- `ui-drawn-in-code` is on by default in a new `synth-creator` install (no longer opt-in). An existing project takes it, and `chart-first`, `no-html-prototype` and `editor-teardown-order`, only through `"enable"` in `.claude/layout.json` (`"checks/ui-drawn-in-code.json"`, `"hooks/chart-first.mjs"`, ...): `update` lists them as held back.
- The house design laws, from the `synth-design-law` skill, are seven `audio-core` rules: `panel-surface-and-sections`, `knob-anatomy`, `colour-by-role`, `panel-sizes-by-kind`, `panel-gestures`, `every-time-control-syncs`, `module-kill-switch`. `ui-matches-reference-look` holds their measurements (size by kind, the hub to satellite ratio, type floors, gaps, needle contrast, alignment) as rows of the look gate, beside its depth rows.
- The preset law, from the `preset-design-law` skill: the `sound-design` skill `design-a-preset` and the rule `presets-are-named-and-neutral` (the author's own names; INIT neutral through every stage; a bank shows the engine, not the effects; `spread-probe` before a bank is called done).
- `agents-held` judges a session by the nearest `claude` among its parents, so its selftest no longer fails, and doctor is no longer red, in an install made from an unattended run (KWB-130).

- A document can declare it is addressed outside the project: `<!-- audience: outside -->` in the first 5 lines of a `.md` or `.txt` file, and `shape-law` and `brief-guard` skip it. For a page of instructions to a person at the real machine, who sets its own printed controls ("LFO 1", "VCO1 FREQ"), not the project's instances. Decided once per document and visible to a reader; a marker in source exempts nothing, and it is wrong for a spec, a brief, a recipe or code. Both refusals name it (KWB-127).
- `realtime-guard` also keeps every continuous control in the project's one smoothing module (KWB-126). With `guards.smoothing` in `layout.json` (`module`, `namespace`, `scope`) it refuses, in the scope and outside the module, an added `SmoothedValue`, a one-pole slew written out, an `exp (-... / (seconds * rate))` coefficient, `applyGainRamp`, and a non-literal gain applied to a whole block (`applyGain (volume * level)`, `FloatVectorOperations::multiply`, `addFrom`); `// smooth-ok: <reason>` passes. Off without the config. The rule `smooth-continuous-parameters` names it and asks for a census and a min-to-max step gate with a planted twin.
- From an idea to an app: `claude-ai-skill` writes `workorder-writer.zip`, a skill to upload to claude.ai that interviews the user stage by stage into a finished work order, starting from the kit's templates and holding it to the kit's laws, then makes or writes the 16:9 mock-ups (Nano Banana Pro, through the OpenArt connector when it is there). `workorder <name> --template rebuild` writes the steps four hardware rebuilds taught. Base's `start-from-a-workorder` skill takes the finished order and its design into the run, and `write-a-workorder` always starts from a template. The README's Getting Started walks the whole way.
- A work order's `run.sh` waits out the account's usage limit: a session refused with `usage_limit_reached` is tried again every `LIMIT_WAIT` seconds (15 min) under the same number and never counts as a session that moved nothing, so a run left overnight no longer stops for good at the first limit (KWB-125, logged first as KWB-122).
- `making-check` no longer sends a turn back for a concept word the turn took out: a concept counts as written only if the file still holds the word at Stop, so a comment reworded after its first edit is judged by what it now says (KWB-122).

- A look report is keyed by the drawing code, not the commit: `"code"` is the hash `node .claude/hooks/look-gate.mjs --key <name>` prints (mode, blob and path of each file the look's globs match), and `look-gate` refuses a landing whose report's `code` is not the code's current key. A report now changes only when that code or the verdict does, so two branches that each ran the gate on a page they left alone write the same bytes and merge with no conflict (the `commit` field changed on every run and conflicted at every merge). A report with `commit` and no `code` still counts the old way (KWB-121).

- `container-hover-includes-children` catches a hover told through a call (`hovered (std::nullopt)` in `mouseExit`) as well as one set as a flag, the shape of the bug it was written for (KWB-119).

- A `cd` inside `( )`, `$( )` or backticks no longer moves the paths of the commands after it, so the hooks that read a command's writes judge the file it really writes (KWB-118).
- `editor-paints-what-changed` (`audio-core`) says where a state change's look is applied: a paint only draws, and a switch, a bypass or a mode sets the look of everything it governs in one function and repaints exactly those. Hover on a container counts its children. Two lesson checks hold it, `no-state-change-in-paint` and `container-hover-includes-children`, and `new-panel-control` step 7 with `switch-gate-harness.md` tests an on/off control through the region the toolkit was asked to redraw, never a fresh snapshot, which repaints everything and hides the fault (KWB-105).
- `tests-never-touch-user-files` (`base`): a test gets copies of the user's files in a fresh temporary folder made by the harness's one helper, and the lesson check `tests-run-in-a-temp-folder` refuses a test target whose environment names a path under the user's home (KWB-106).
- The build queue and the test runners share the machine's cores (`hooks/lib/core-budget.mjs`): `BUILDQ_CORES`, else `guards.buildq.cores` in `layout.json`, else a third of the cores, split between the slots. The queue cuts a `-j` asked for to its share and sets the parallel levels; builds run at background priority on macOS and under `nice` elsewhere; `quiet-test` and `test:changed --test-concurrency` take the same share (KWB-111).
- `compile-cache` (`cpp`): a build of a folder configured without the shared compiler cache is refused while ccache is installed, read from `CMakeCache.txt`, `rules.ninja` and `build.ninja`. The fix it names is a one-word launcher (a list breaks JUCE's nested juceaide configure) and ccache's `base_dir` at the projects folder, so worktrees share hits. The rule `cpp-builds-share-one-compiler-cache` and the skill `build-preflight` (what is built, what it costs, what is compiled more than once) come with it (KWB-112).

## 1.4.0 (2026-11-08)

What the Admiral fleet needs from the kit (the admiralmcp `ADMIRAL_FLEET_SPEC.md` and its change order CO-2): a `full-stack` project with a Go agent on its hosts and pages drawn from reference renders, held to every law that spec names. Work order `admiral-fleet`.

- `full-stack` can choose `go`, `web`, `host-agent` and `shell-hooks` (W1).
- The tenant law judges Go (W2). `no-role-crosses-a-tenant` loads on `**/*.go` and says the tenant comes from the session or the connection, never from `r.PathValue`, a query string or a decoded message. `tenant-filter-from-url` reads a mongo-driver filter or a `database/sql` WHERE built from the URL with no tenant key; `role-sees-all-tenants` reads a role compared with owner that empties a filter. Measured on 1,130 Go files (swarmk's daemon-go, HitKeep, go-saas/kit): 0 hits, the 15 role comparisons in HitKeep read one by one, none a cross-tenant filter.
- A lesson check may carry `"examples": [{ "bad", "good" }, ...]`, more pairs, each proved by the lesson-checks selftest (and so by doctor) like the first.
- `full-stack`'s layout is one `packages/` tree (W3): `core`, `schemas`, `api` with `routes`, `handlers`, `adapters`, `auth`, `api-tests`, and a web app at `packages/web` with `app` and `components`; `docs` and `tools` stay at the root. `channel` is gone from the template; the `web` pack's `pages`, `components` and `client` concepts land on the web folders.
- `update` no longer writes a configuration's template into a project already of that configuration (KWB-97): a project installed with the old `full-stack` template keeps its `api/` and `channel/` and gains no second web folder. The template seeds a first install, or a project taking the configuration.
- `analyse-reference-look` is in `base`, for any page, screen or editor drawn from a picture (W4). It measures depth for every raised or recessed element: the shadow's offset, blur width and darkness, the bevel's light and dark widths and contrast, the lit edge's brightness and width, all in the look report. With the skill in base, `skill-first` refuses a read of a picture under a `reference/` or `mock-ups/` folder in every project until the skill is loaded. `straight-on-and-aligned` stays in `audio-core`, named by the skill where a project has it.
- `page-matches-reference-look` (`ui-craft`): a page drawn from a reference picture matches its look, measured: regions, colours by script, the typeface scored and licensed, glow, spacing and depth, one look report per page, landed through `look-gate`. `ui-matches-reference-look` (`audio-core`) gains the same depth rows.
- `land-branch` brings the main checkout up to date after its proof: a landing from a worktree pushed the trunk and left the folder the user reads behind (KWB-96). `git-guard` refuses the end of a turn while the main checkout holds the trunk and lags the remote's, and tells the user where it may not touch it (uncommitted work, another branch held).
- The work-order runner dates its log with a format BSD and GNU `date` both take (KWB-95), and keeps its session logs, whole transcripts, out of git (KWB-98).
- `editor-paints-what-changed` (`audio-core`), with the lesson check `editor-repaint-on-change` and the skill `editor-frame-bench`: a plugin's editor repaints only what changed, paced to the display (about 60 updates a second idle, up to 120 while dragging, none when nothing moves), computes only the screen whose input moved, caches what does not move, names its renderer, and has its frame time measured at p99 against a budget, never judged by eye. The check refuses a `timerCallback` that calls `repaint()` without testing for a change. An editor felt sluggish with five 30 Hz timers repainting everything, a flow chart rebuilt every wire each tick, and the engine re-run on every knob step, while the toolkit already drew through the GPU.
- `audio-ui-thread-handoff` says the message thread repaints only what changed, paced to the display; `ui-matches-reference-look` asks for the scored typeface at measured sizes, live meters that move, and names `look-gate`.
- `look-gate` (`base`): a page drawn from a reference picture lands only with a passing look report for the code that draws it. A project declares its looks in `layout.json` `looks` (name, reference, the code's globs); after a build whose branch changed a look's code, the hook names the looks that are due, and at a landing it refuses a branch whose look code changed unless each look's report, committed on the branch, says "pass" for a commit at or after that code's last change. `analyse-reference-look` writes the report. Three pages of a plugin's editor had landed far plainer than their mock-ups, judged by eye, and nothing stopped them.
- `time-guard` judges only the processes its own session started (`hooks/lib/own-processes.mjs`): a build, a test run, a probe or a wait loop of another session, or of the runner that started this one, is that session's to judge. Only the session in the main checkout scans the worktrees (KWB-87).
- `git-guard` prescribes an SSH remote's own push, and leaves a branch checked out in another session's worktree to that session (KWB-88).
- `build-guard` reads the words after a `$(...)` as arguments, and judges a command after `do`, `then` or `else` (KWB-89).
- `suite-once` lets `ctest -N`, `--show-only` and `--print-labels` through: they list tests and run none (KWB-90).
- `shape-law` takes an accessor for a picker or selector component for what it is, not a selector of the concept (KWB-91).
- `update` keeps a project's `looks` in `layout.json`; it dropped them, and look-gate then gated no page (KWB-92).
- `shape-law` matches a camelCase concept word (`patternSlot`) to its own type and selectors (KWB-93), and reads a type only from code, never from a string or a comment (KWB-94).

## 1.3.1 (2026-11-07)

- `skill-first` (`base`) replaces `circuit-skill-first`: one hook from a table, refusing a read of a source until its skill is loaded. A schematic, a service manual or a data sheet needs `read-a-circuit-diagram`, and a design reference (a mock-up or anything under a `reference/` folder) needs `analyse-reference-look`, which two pages of a plugin's editor skipped, landing far plainer than their mock-ups. A row applies only where its skill is installed, and a project adds its own rows in `guards.skillFirst`. `ui-matches-reference-look` and `circuits-through-the-skill` name it.
- The README states the 1.3.0 gate: the tests a branch reaches, and the whole suite only on the user's request.

## 1.3.0 (2026-11-07)

- The gate before landing and before a release is the tests the branch's changes reach, picked against the trunk, no longer the whole suite. `suite-once` refuses a whole-suite command unless the user's prompt that turn asks for a full run ("run the full suite"), committed or not. `test-only-what-changed`, `finished-work-lands`, `land-branch`, `pick-tests`, `fix-from-scan`, `bug-fix-starts-red`, the fix plan and `build-guard` say so. A UI change that touched neither a voice engine nor its oracle had waited over an hour on a C++ project's whole suite to land.
- `suite-once` reads a worktree's own `commands.test`, not the main checkout's (KWB-85).
- `test-changed` picks the tests that hold the true counts (the README and the page) for any change to a pack's rules, checks, hooks or skills, and knows the worktree tests' rig installs packs.
- `circuit-skill-first` (`reverse-engineering`), with the rule `circuits-through-the-skill`: a Read of a schematic, a service manual or a data sheet, as an image or a PDF, or a shell command that renders or reads one, is refused until the session's transcript shows `read-a-circuit-diagram` loaded (a Skill call or a Read of its `SKILL.md`; a path named in a brief does not count). A project names its own circuit material in `guards.circuitSkill.sources`. Made after a Juno-106 service page was rendered at screen size and its figures reported as facts with the skill unloaded.
- `source-checklist` and `.claude/tools/source-ledger.mjs` (`reverse-engineering`): a ledger of every source on hand, one row a file, ticked only with the reports that read it. The tool lists every file not on it, every row not done, every tick without evidence, and every PDF still holding image placeholders, and exits 1 until all are read.
- `read-a-circuit-diagram` (`reverse-engineering`): a schematic image becomes its own report, read tile by tile at full resolution: a Mermaid diagram, every part, chip, net and law, what was not read, and what the build must hold. One datasheet report per chip, a README over them all, and last a table of each law against the code. A `change-order.md` kept from the first report on lists every finding that touches the code, a netlist, a test or an unread source, with its action and what the user heard that it may explain, closed only with its evidence. On the Matrix-12, the findings of 25 reports were spread across their own pages until one list held all 54.
- `pdf-to-md` (`base`): a PDF is read with its pictures. Every figure is exported beside the Markdown and every page rendered to an image, at 300 dpi for a drawing, and a placeholder is never used. The Matrix-12 build lost every graph of its owner's manual and nearly all of its service manual, which is scanned sheets.
- `house-control-behaviours` (`audio-core`): an on-screen keyboard has DOUBLE and TRIPLE beside KB OCT, as Tabula's octave stops: a whole voice an octave up, and one an octave down.

## 1.2.0 (2026-11-05)

- `test-quietly` skill and `.claude/tools/quiet-test.mjs` (`base`): every test goes through one script, so nothing reaches the user's desktop. A virtual display on Linux; on macOS, which has none, the user's app is sent back when something the run started comes to the front, and a project's rig reads `QUIET_TEST`. The macOS half has not been run on a Mac.
- `house-control-behaviours` (`audio-core`): every control of a kind is one size in whole pixels, and narrower than its tightest row. An on-screen keyboard lights every sounding note from any source, and has a KB OCT header above it. `a-control-is-proved-through-its-input`: anything that opens a window runs on a virtual display. From the Matrix-12 build, where a row of buttons was uneven and overlapping, and MIDI lit no keys.
- `compare-to-the-machine` (`sound-design`): how to judge a build against a recording of the real instrument. Take the audio, read each patch off the machine's display, match by name and never by number, and compare what a performance can show, with the ear as the verdict. Learned on the Matrix-12, where a video of a real unit gave three same-patch references, and a well-reviewed plugin turned out not to be the benchmark.

## 1.1.0 (2026-11-05)

Two new packs, a kit that works outside C++ and JS, and the faults a real build found: the MPX 500 rebuild ran 1.0.0 for a whole unit, and its report ranks them.

New:

- `rust` pack and configuration: 6 rules, 9 lesson checks, 3 skills, a lint set for `Cargo.toml` and a `clippy.toml`. Each check was measured on ten crates (6,245 files) and its hits read. What clippy judges better stays with clippy: five candidates were dropped for it. The lint set was proved with real `cargo clippy` on planted faults. `rust-app` preset.
- `postgres` pack: 5 rules, 10 lesson checks, 1 hook, 1 skill. The checks were measured on 5,653 `.sql` files and 5,520 source files. Seven are on by default, and three that are right only on a large live table are opt-in (`pg-index-concurrently`, `pg-fk-not-valid`, `pg-timestamptz`). A line that is right anyway says so: `pg: allow <reason>`.
- `db-wipe-guard` (`postgres`): a forced reset, `db:drop`, `flush` or `dropdb` runs only against a local database, read from the command, then the checkout's `.env`.
- The repetition laws hold on Rust, in Rust's own terms. `once-only` and `dup` read `.rs`. `template-law` reads a method called six times as a table, and only a free function can be made again by name: a trait method must repeat, and a method lives in its type. `dispatch-once` refuses a second lookup table on an enum outside the enum, and leaves a `match` that does work alone: on eight crates, a port of the C++ law would have refused 7 to 12 in 100 of them, and the compiler already holds every match to every variant, which the lint set keeps true by denying `_ =>`. `rust-if-chain-is-a-match` refuses three branches on one value where a pattern can say it.
- `vst3host` (`sound-design`) and the `bounce-a-plugin` skill: an offline VST3 renderer with no DAW, no audio device and no JUCE, taken from a project where it ran on firmware emulators a JUCE host could not load. The plugin is an argument, it builds on macOS and Linux from the SDK inside a project's JUCE, and it writes 32-bit float. Measured on Linux with a real plugin: 2,200 parameters listed, two bounces byte-identical, a cutoff sweep rising at each step, a sysex file sent and `--dump-params` read. The macOS build and the Roland DT1 modes are ported but not run here.
- `workorder <name>` and the `write-a-workorder` skill: a work order in `docs/workorders/<name>`, with the steps, the prompt that runs them with nobody there and a runner that starts session after session, from what two whole builds taught. The runner turns permission prompts off, and says so.
- `new` with no packs takes base alone. It used to install a synth's laws on any project (KWB-84).
- `site/`: a web page for the kit, kept out of the npm package, with its numbers held true by a test. Not deployed yet.
- `suggest` reads Rust from `Cargo.toml`, and Postgres from a project's dependency files in any language.
- A lesson check can read with a language's own blanker (`"language": "rust"`) and leave out tests in the same file (`"notInTests": true`).
- `suite-once` knows `cargo test` and `cargo nextest run`.
- The README starts from what a new reader needs: the benefits and three ways in, a real refusal, how to install one pack, what is whose, what a project keeps, how it is tested, how to let it build on its own, questions, how to add a rule, and the words.

A project that is not C++ or JS (all of these were in 1.0.0):

- `folder-law` refused `src/new.py` in a new Python project, and the same in Go and Rust. `src/` counts as a code folder unless the layout names folders inside it (KWB-78).
- Seven universal rules, among them `bug-fix-starts-red`, loaded only for C++ and JS, and `doctor --strict` was red on a new project for it. They load on Python, Go and Rust now, and two on JS as well (KWB-79).
- A project with no `package.json` was told `npx --no-install ...`, which cannot work there. `suggest`, `scan` and `fix` print the form that does, and its CLAUDE.md block says so (KWB-76).
- `init <pack>` took the smallest configuration that fits: `init mongo` gave `python`. It takes the project's own now, where the project has code (KWB-80).
- A file could be legal and have no rules: `folder-law` allowed any layout folder, while base's `cpp` and `js` concepts meant only `src/` and `tests/`. On a new install the rules now follow the layout: a folder in it gets the rules for its code, and a stray file outside it is still reported by `doctor --strict`. A first install also adds the top-level folders a repo's source is in to its layout: before, `folder-law` refused a new file in the project's own `lib/`. An installed project keeps its layout, and takes this with `"followFolders": true`. A `new-project` skill says how to start (KWB-83).
- Every configuration's CLAUDE.md block named a folder on one machine, and release steps a project cannot take. An `update` rewrites that line (KWB-77).
- The Rust row of the language table misread lifetimes, char literals, raw strings and nested comments, and read no method in an `impl` (KWB-75).

What fails silently or fails open:

- A hook that crashes no longer lets the call through in silence. On a tool call the runner refuses it once and says why, and the same call again goes through, logged, so a broken hook cannot stop the write that fixes it. At Stop or a prompt the author is told. A crash has its own log, `crashes.jsonl`, and is no longer counted as a refusal (KF-18, KF-40).
- `logs crashes` lists crashes, and `logs clear <hook>|all fixed|superseded "<why>"` clears them, so `doctor --strict` can pass honestly. A crash older than the hook or any file in `hooks/lib/` is history. A later crash is red again.
- An inline edit through a local helper (`def sub(f, a, b): Path(f).read_text()`) crashed sixteen hooks. It is read now, and when no hook can read what a command writes to a source file, the author is told that no content law judged it (KF-40).
- A project already installed is told about these as a note, and stays green, so `update` turns nothing red. A new install is held to them. Adding `"ruleTests": {}` to `layout.json` is the choice.
- `doctor` is red for a live rule whose Check names a test nothing answers to: three such rules hid four real bugs for a whole build. A test answers with `proves: <rule>`, or `layout.json` `"ruleTests"` points at it or declines with `"none: <reason>"` (KF-31).
- `param-id-lock` starts its lock at the first id it sees, never reads the build output (`buildOutput`, `out/`, `_deps`), reports a pattern it cannot compile by name, and `doctor` is red for a unit with parameters and an empty lock (KF-15, KF-18).
- `suite-once` sees the whole suite through a project's wrapper, with options, in the background, and through `buildq` (KF-23).
- A new install has `git-guard`'s house laws, using the machine's own git and gh login, with the trunk left to the owner. An existing project changes only through `"enable": ["guards/git-house"]` (KF-8).
- `GH_TOKEN=$X` with X unset is refused, and the refusal names the logged-in account and `ghAuth: cli`. With `ghAuth: cli` a push needs no token in its URL, and with no owner a push over SSH is no longer refused for naming no token (KF-12).
- `global add` installs base's shell reader. The kit no longer keeps a hand copy of it in `global/`.

False refusals, each held against the build's real refusals in both directions:

- `shape-law`: 14 of its 25 refusals were wrong. It no longer reads a hex address after a concept word, a sentence in a string, first as a search (`the first program with this name`), a sum (`x + 1 == program`), a library's call, a longer proper name (`MIDI Program Change`), a role quoted from a source (`[MAN] Edit knob 1 selects`), or a concept's own name or a listed selector (`EDIT knob`) as an instance. A call that takes a count is told from one that takes an index by its declared parameter: `turnProgram (int steps, ...)` passes and `turnEditKnob (int knob, ...)` is refused (KF-13, KF-17, KF-20, KF-28, KF-36).
- `making-check` matches a camelCase concept by its row name, accepts the shape word its own rule asks for, and judges only the writes after a turn's last landing, since compaction lets one turn hold a whole run (KF-19, KF-24, KF-34, KF-39). It no longer reruns once-only's detector on writes once-only has judged: 462 ms to 353 ms on the real transcript (KF-33).
- `code-shape` reports every line at fault in one refusal, and counts a Python brace and a lambda in a list correctly (KF-14, KF-27). One long line per refusal was the largest cost the kit added: 37 of 132.
- `git-guard` and `stage-guard` read `git add -n` as a dry run, `git checkout --theirs` during a merge as a resolution, and judge the subcommand rather than a word in an argument, so `git rev-parse x^{commit}` is no commit (KF-10, KF-21).
- `position-not-integrated` leaves tests' stubs alone, and `cpp-find-with-the-library` needs a `return` or `break` on the match (KF-25, KF-26).
- `once-only` no longer counts a block of `using` lines, includes and one-line constants as a copy (KF-32).
- `dispatch-once` tells two kinds of one name apart by their cases, and refuses two switches on one kind in one new file (KF-35).
- `protect-vendor`'s refusal names `buildOutput` (KF-2).

New projects:

- The kit ships the build queue `build-guard` sends every build to, `.claude/tools/buildq.mjs`: two jobs at a time, machine-wide, ending with the command's own status. `doctor` is red when it is gone, and for a `build.sh` that queues nothing, unless `guards.build.queue` declines with a reason (KF-1, KF-37).
- `suggest` and `init --auto` read a project's notes when it has no source yet, and say so (KF-3).
- The lock's new `installed` lists every pack whose files are there, the configuration's own included (KF-4).
- `doctor --strict` can pass on a new project: a rule whose folder holds nothing yet waits for its first file, and is no longer dead (KF-9).
- `scoped-no-denormals` and `timing-from-synthcore` agree on `processBlock`'s first two lines (KF-5). A reproduction may copy the artwork when `guards.instrument.artwork` says `verbatim` (KF-6).
- New rule `unattended-runs`: with the user away, take the recommended choice, keep every law, record the choice (KF-7).
- `straight-on-and-aligned` loads in `design/` and on panel and look tools, where the analysis happens, not only in `src/app`.
- `gather-sources` covers a source that cannot be fetched (KF-11). `addresses-name-their-space` warns that a rising run may be pointers (KF-16). `cpu-worst-case-per-block` lists a program load and says how to measure on a shared machine (KF-29). `plan-and-logs` reads a licence before choosing a source (KF-38). `test-the-template-once` and `house-control-behaviours` ask for one cheap pass of every instance through its real input path (KF-41).

What the build taught:

- New rule `a-control-is-proved-through-its-input`: a gate that writes the parameter proves nothing about the control. Driving the real editor found five real bugs. `prove-control` starts there, and sees the gate go red with the control's input handling compiled out.
- `analyse-reference-look` asks for a control and a confidence per measure, seed boxes for a dark part on a dark panel, rectifying against a known anchor, how to rank sources that disagree, the typeface as a scored choice, planted faults diffed against the unplanted result, and the render measured by the code that measured the target.
- `ui-matches-reference-look`: a look gate checks geometry exactly, and a whole-picture score is never a pass.

## 1.0.1 (2026-11-05)

- `suggest` and `init --auto` no longer read `node_modules`. In a new project with no `.gitignore`, the kit's own installed files were taken as the project: it was called `node`, and `reverse-engineering` was missed.

## 1.0.0 (2026-11-05)

The first public release. From here versions follow semver: a change that can break an installed project is a major version.

- The package is public on npm: `npm i -D @thedecipherist/claude-packs`.
- Breaking: `git-guard` has no default GitHub owner. A project with `guards.git.house` that wants pushes and new repos held to an owner names it in `guards.git.owner`.
- Nothing in the package assumes one person's machine or accounts. The hooks and their selftests name no real account or organisation, and `no-personal-name` also catches a lowercase name.

## 0.36.1 (2026-11-05)

- git-guard: a commit in a repo other than the project's is not judged against the project's `guards.git.repo`. A repo with no remote was
  told to push its history into the project's repo (KWB-48, Stellix WB-108).

## 0.36.0 (2026-11-05)

The MPX 500 panel, rebuilt from one worn photograph taken off-axis, copied the camera's angle and a bent rack ear, and passed its look gate. A rule that said one size for one component was loaded and lost to the photograph.

- New rule `straight-on-and-aligned` in `audio-core`: basic UX before the picture. A UI is drawn straight on, everything aligns horizontally and vertically, whatever looks grouped is a group, size comes from the kind, and a round control's parts share a centre.
- `analyse-reference-look` separates the object from the photograph first, finds the grid and snaps to it, and has the gate check alignment, sizes and centres on their own.
- `type-space-colour` and `build-from-reference` say the same for the web.

## 0.35.1 (2026-11-05)

- `making-check` no longer sends back a turn for giving a view or quoting words (KWB-47). An estimate that differed from the user's, in the words of the override pattern, was read as ignoring an instruction, and a reply quoting those words fired it again. What a turn did is still judged.

## 0.35.0 (2026-11-05)

- New rule and check `timing-from-synthcore`, in the `synth-creator` pack: tempo, MIDI clock, transport and keys come from `synthcore`. The kit never named it, so nothing stopped a unit writing a second clock. The check has no hit on seven real units.
- New opt-in check `ui-drawn-in-code`: no images, sprites or embedded assets in a project that draws its UI in code. Switch it on with `"enable": ["checks/ui-drawn-in-code.json"]`.
- `copy-and-prove` names `synthcore` as the linked foundation.

## 0.34.0 (2026-11-05)

Trying to reverse engineer a real machine from nothing found what no test had: the pack could not reach a new project.

- The base configuration offers `reverse-engineering`. A new project has no code to read, so it was given plain `base`, and `add reverse-engineering` was refused: nobody starting from a ROM and a manual got any of it.
- `names-sweep --banked` reads a ROM larger than the CPU's address space. It tries each bank at each window. A negative `--base` used to crash it.

## 0.33.0 (2026-11-05)

- New base skill `pdf-to-md`: a PDF is read with docling, which keeps tables as tables. It says how to spot a download that is not a PDF and a scan with no text, and leaves images out: 79 KB and 37 seconds on an 87-page manual, against 2.2 MB and 114 seconds by default.

## 0.32.0 (2026-11-05)

Six more real repos were read with the kit, and it was wrong about them in ways no test had seen.

- `suggest` and `scan` read a project as it is. The kit's own files in `.claude/` are no longer evidence: `audio-thread-realtime-safe.md` had counted as reverse-engineering notes because the name holds `-re`. A reverse-engineering project is known by `[FW]` findings and its disassemblers, MIDI by what the code does, and a configuration named in `layout.json` stands.
- A long identifier is no longer a secret: control names in panel JSON were reported as keys, 11,410 of them in one repo. A key's random part runs unbroken.
- A build folder is known by what the build leaves, whatever it is called. `scan` leaves it out and reports it: one repo held 1,663 tracked build files, 43% of the repo.
- `names-sweep` reports where names sit densest, so a common word elsewhere does not hide the table; tries names with vowels dropped; wants most gaps to agree before calling a stride; says when an image looks compressed or encrypted and to stop; and reads three bytes per 16-bit word.
- New rule `addresses-name-their-space`. `names-first`, `menu-map`, `gather-sources`, `bank-census` and `findings-are-withdrawn-in-place` corrected against what these repos and two bug logs record, including where 0.31.0 said too much.
- `no-rom-table-literal` reads decimal tables, and `firmware-out-of-git` knows `.lst`, `.wiz`, `.mfw` and `.raf`.
- Reverse-engineering rules load where the work is: research notes and tools as well as code, through concepts. They were scoped to code files alone, so they did not load in research notes, and their hand-written paths hid stray files from `doctor`. Only `names-before-code` loads at launch, because it applies before any file is opened.

## 0.31.0 (2026-11-05)

0.30.0 was written from the playbook, without the two repos where this work was done and documented. Read against them and run on their real images, it was missing most of the method, and its tool could not read one of the updates it was meant for.

- `names-sweep` searches a name as a display prints it: squeezed and cut to a column. On a real image that took the names read from 10 to 142 of 226.
- It tries both bit orders of 7-to-8 packing. Roland's order was missing, so a real OS update read as nothing; it now reads through the packing its research recorded.
- It keeps a message's short last group and drops a trailing checksum. Without them an update read names while 63% of its bytes were wrong; with them the eight files of a real update decode to the EPROM, 524,288 of 524,288.
- It reports a pool: names in one unbroken printable run, to be read whole because a name that fills its field has no terminator.
- One or two names reading no longer counts as proof. They can read by chance, and the tool says so and exits 1.
- `names-first` adds name pools and value blobs, completing a manual's cut lists from the firmware, using a list's item count, pairing N names with N numbers to find a unit, and proving a table across images. It warns against the manual's prose order and against tables built by walking its names.
- New skill `menu-map`: the tree from the manual's sections, joined by its own display drawings, with both mismatch lists: on a page but in no dump, and in the patch map with no page.

## 0.30.0 (2026-11-05)

The reverse-engineering pack held the audit rules and almost none of the finding techniques, and the fastest one was missing: a machine has to print what it calls things, so its names are in the image as text.

- New skill `names-first` and rule `names-before-code`: the manual's names (patches, arp patterns, delay and reverb programs, menus, parameters) are listed and searched for before any disassembly.
- New tool `names-sweep`: searches an image for those names as stored and through every wrapping the rebuilds met (an EPROM pair, a set high bit, swapped and reversed words, 7-bit packing, nibbles, each sysex message opened behind its own header, a custom character set). It reports the wrapping, each group's stride and order, the pointer table, and the entries past the manual's list. A name that reads proves the unwrapping, and when none reads it says what was searched.
- Measured on a real EPROM: 255 of a manual's factory patch names read as stored, 222 of 254 in the manual's order, which locates the factory bank with no disassembly. One real OS update file reads under none of the 118 wrappings, and the tool says so.
- `gather-sources` puts the names first, and `re-deliverables` keeps the names file.

## 0.29.0 (2026-11-04)

The kit could not say which of its hooks work. `hooks.log` cut itself to 16 hours, a refusal left no reason or file, and only the shape hooks counted what they refused: 89 refusals on one project against a handful ever written down.

- Logs are never cleared. A log past 1 MB moves whole to `.claude/logs/` under a dated name, and stays there (`guards.logs.maxKb`). This holds for `hooks.log`, `usage.log` and the new logs, from Node and from Python.
- Every call is a line of `.claude/logs/events.jsonl`: session, agent, working folder, event, tool, the file or command or prompt, and each hook's time, exit code, reason and output. Secrets are masked, and file contents are not kept, only their size.
- Every refusal and crash is also a line of `refusals.jsonl`, with an id, branch, commit, kit version and the hash of the hook that decided.
- New `logs` command: per hook, over all the history, calls, refusals, verdicts, and how often the same file then passed. `logs refusals [--hook <h>] [--open]` lists them, and `logs mark <id> right|wrong "<why>"` records a verdict.
- New base rule `refusals-are-judged`.

## 0.28.0 (2026-11-04)

Four packs from the playbook of rebuilding classic machines from their firmware. Most of their laws come from failures that passed every test: nine units deaf to the transport, 272 of 625 presets silently on defaults, 15 algorithms on one DSP path.

- `reverse-engineering`: two sources before naming, a source tag on every law and a ledger for what was tuned by ear, a negative names what was scanned, every term of a sum accounted for, findings withdrawn in place. The `gather-sources`, `bank-census`, `tripwire-the-law` and `re-deliverables` skills, and the `firmware-out-of-git` hook, with small named test fixtures allowed.
- `midi`: the law of clock and sync, with the full reference beside the `clock-probe` skill; sysex as records that round-trip byte for byte; imports that count every loss. Nine checks.
- `sound-design`: algorithms are data, neutral is exact, the meter before the engine, tests off the easy point. The `choose-observable`, `measure-reverb`, `spread-probe` and `measure-a-law` skills.
- `instrument-shell`: sessions stay loadable, a collapse keeps every route, quiet says why, seams are declared. The `hit-the-painted-control` and `gates-from-commit-one` skills.
- A project declares `guards.instrument.kind`, `reproduction` or `original`, and `oscillators-bandlimited` follows it: on a reproduction the machine is the spec.
- `cpp` gains `cpp-builds-everywhere`, with `cpp-no-zero-size-array` and `cpp-m-pi-not-standard`. `repo-litter` refuses `:Zone.Identifier` files, which break a Windows checkout. `ci` gains `generated-files-have-no-diff`, and `a-control-is-seen-to-fire` the laws on injected faults.
- Most of the new checks found little on four real repos, so they guard against regressions. They did find ROM tables in source, a raw struct in a session blob, and a hard-coded key anchor. One check was dropped after 213 false hits.

## 0.27.0 (2026-11-04)

From the scan of a content-heavy site, the first of its kind, where the kit judged published text as code.

- Content folders. `isContent` (`hooks/lib/content.mjs`) is one rule for the whole kit: `articles/`, `blog/`, `posts/`, `content/`, `tutorials/`, `examples/` and `samples/` hold text and samples, unless they sit under a code root. `template-law`, `code-shape`, `once-only`, `file-size-guard` and the code checks leave them alone at the write; the writing laws still read them. On that site, 50 "secrets" in code became 0, and 973 sample hits left the count. `guards.content` adds a project's own.
- `scan` reports code first and public text last, and `suggest` takes no evidence from samples. It now finds plain HTML sites, which got no UI pack before.
- `no-time-or-date` is opt-in, and leaves articles alone even when on: dates there are the subject. A date that is a fact is fine; the rule now refuses invented ones.
- A placeholder password in a connection string is no longer a secret.
- New `content-site` pack: complete page heads, one source per page, defended public forms, sized media, and the `publish-a-page` skill.
- New base hook `repo-litter`: `git add` of a file over 10 MB, a working screenshot in the repo root, or a debug dump is refused. `scan` reports the repo's weight. Held back in existing projects.
- New checks in `http-api`: `failure-is-not-empty` (an empty 200 when the database is down) and `csp-not-switched-off`. `api-path-versioned` now reads paths like `/adminTools/api/`: every API is versioned, an internal one too.
- `hmac-over-reserialised-body` no longer fires on a plain proxy forward. `scan --prompt` now asks whether CLAUDE.md and the README still tell the truth.

## 0.26.0 (2026-11-04)

- New `dynamic-data` pack, from the post-mortem of a 20-year CMS and its successor's design: one definition drives every surface, definitions are validated data, the engine enforces and the UI reflects, every dynamic surface has a boundary, fields have owners, saves are patches, a fact is stored once, imports drop nothing, a list is a saved query, and a new tenant costs one document. Ten rules, nine checks and the `design-a-definition` skill. It finds little on the three repos measured, which are not definition-driven; its checks are proved by their examples, drawn from that system's real faults.
- API versioning in any framework: `api-path-versioned`, `next-api-route-versioned` and `client-calls-a-version` in `http-api`, the `apis-are-versioned` rule and the `change-an-api` skill. Only Fastify routes were judged before, and nothing covered a breaking change inside a version.
- `full-stack` is split. Most of its rules held for any project, so they moved to packs anyone can take: the layered API laws to `http-api`, `tests-use-inject` to `fastify`, `dockerfile-multistage` to `docker`, the schema laws and `schemas-only` to a new `zod` pack, and the hover law into `ui-craft`'s `pointer-feedback`. The `full-stack` pack is now only the stack choice. The configuration always takes `http-api`, `fastify`, `zod` and `docker`, and `js-ts` by default: it could not take `fastify` before.
- `replaces` on a check: a wider check stands in for a narrower one, so a project with both sees a hit once.

## 0.25.1 (2026-11-04)

- The README is a front page for everyone: what the kit does, how to start, every pack, configuration, preset, command and base hook. The notes from earlier releases moved to `docs/history.md`. `test/readme.test.mjs` fails when the page falls behind.
- CLAUDE.md is up to date with the scan, suggest and fix commands, the language table and the invariants the tests hold.
- The licence holder is TheDecipherist, and the `humanize` skill no longer carries one employer's context.

## 0.25.0 (2026-11-04)

Every language, and repetition stopped before it is written: AI writes the same thing over and over, in any language.

- One language table (`hooks/lib/languages.mjs`) feeds the statement reader: C and C++, JS and TS, Python, shell, Go, Rust, Java, C#, Scala, Dart, Kotlin, Swift, Ruby, PHP, Lua. A new language is one row. In shell the command and its flags are the shape, and its arguments are what differs.
- `template-law` catches more at the write. Near copies: most of a stretch of statements matches another file in order, with lines changed, so no stretch is exact. Re-made functions: a compound name the repo already defines (`escapeHtml`, `parse_config`). Plain words and names in many files are left alone. On the kit it finds no near copy; on the real repos measured, every near copy read was real.
- New hook `reuse-hint`, at the prompt: when a prompt's words name a function the repo has, what exists goes in front of it, before a line is drafted. Six at most, and nothing when nothing matches. New to a project, so held back until `enable` names it.
- New `python` and `shell` packs and a `python` configuration: rules, 19 checks, and `python-extract-template` and `shell-extract-template`. `js-ts` gains `js-repeats-become-templates`. The presets are `python-app` and `shell-tools`, and language packs can be chosen in every configuration that holds code.
- New `suggest` command and `init --auto`: the configuration and packs a project needs, read from its own files, with the evidence, so nobody picks them by hand. The configuration follows the language most of its files are in.
- New `fix` command and `fix-from-scan` skill: the last scan as a work order, `.claude/fix-plan.md`, in the order to work it, every finding a box. `scan` also lists near copies and functions made again.
- No person is named: rules, skills, hooks, comments and logs say "the user", and the writing pack is about the author's voice, whoever that is. `test/no-personal-name.test.mjs` holds it. The hook that repeats what the user asked is now `user-asks`, and the voice rule is now `direct-voice`; an `enable` list with the old name still works. Stock packs' author is `claude-packs`.
- Packs from senior reviews of three real repos, which found the worst faults had no check (one customer reading another's data, a guard that passed on an empty list, a password in a log): new `http-api` (any framework: every record tied to its caller, guards fail closed, validated input, safe credentials, SSRF, webhooks) with the `secure-a-route` skill; `react`; `multi-tenant` with `prove-tenant-isolation`; `websocket`; `host-agent` (root on other people's machines); `go` with a `go` configuration; and `ci`. `suggest` finds each from the project's files.
- New checks in `cpp` from the review of a large C++ repo: faults only in the test build (`cpp-no-getenv-in-product`), mutable statics and globals, `using namespace` in a header, `atoi`, unchecked `fwrite`, clamp before cast, typed pi, `const_cast`, float loop counters, a hardened test build, and rules on thread contracts, header hygiene and running static analysis. `base` gains `lookup-over-ternary-chains`, `stub-reports-success` and `test-skip-on-failed-setup`; `js-ts`, `mongo`, `docker`, `web` and `html-ui` gain checks too.
- New hook `code-shape`: a write that adds a line over 120 columns of code, a line with more than two statements, a function over 50 statements or over 6 parameters is refused; what stands is judged only if it gets worse. One repo's 300-line limit was being beaten by width: 21% of its code lines held two or more statements. Limits are in `guards.codeShape`. Held back in existing projects. The kit itself runs it with looser limits for now: its own lines are wider than the default.
- Kit faults those reviews found: `blankCode` read a `//` inside a string as a comment, so every check on strings or code could miss what followed a URL. `sh-strict-mode` could never fire. A private key header with no body is no longer a secret, a key under a custom prefix or in a `.private` file is. `file-size-guard` counts `.inc`, `.inl`, `.ipp` and `.tpp`. The clang-tidy header filter matched nothing on absolute paths. A check can state its `kind`, and `whenDep` limits one to a dependency's major version.
- Noise cut from what was read as false: `no-express-no-vite` and its rule moved to `full-stack`, since they are one stack's choice; `json-only-through-helper`, `ui-no-eyebrow`, `switch-is-a-table`, `no-shell-string-interpolation`, `client-no-api-key`, `stored-text-through-renderer`, `child-process-error-handler` and others tightened; a duplicate pair of checks no longer counts one line twice.
- KWB-43: `client-no-server-import` looked across the whole file at every position, so one scan never finished. `test/check-speed.test.mjs` holds every check to a budget.
- KWB-44: a shell write to a path in a variable was judged as if inside the project.

## 0.24.0 (2026-11-04)

Anything repeated becomes a template, in C++ above all ("we need to thoroughly do c++", "anything you find that is repeated should have something that makes it reuseable and template like", "maybe make a specific c++ pack"). Measured on Stellix: 523 files, 51,492 lines.

- `template-law` reads statements, not lines (`lib/code-shapes.mjs`). It now sees many statements on one line, and three kinds of repeat in code: an object set up field by field, a run of statements with one shape (a copied helper, whole or in part), and one call repeated with other arguments (a table written as code). Data tables, includes, imports, macros and JS template strings are not statements here. On Stellix it finds 302 repeats, 950 copies, where 0.23.0 found 10 and 68. Of 26 sampled by reading, none was a false match and 3 were borderline. A hook call there takes about 100 ms warm, 520 ms cold.
- A refusal says what to do: what the repeat should become, what differs between the copies (the template's parameters), and to take the copies out first. `scan` lists every repeat the same way, and in `claude-packs-scan.json`.
- A copy with the same name in another file now counts: 20 `bd` descriptors were invisible to 0.23.0 because they shared a name. Folders of kind `copy` and `guards.templates.exclude` are left alone.
- New `cpp` pack and `cpp` configuration: `cpp-repeats-become-templates`, `cpp-gates-share-one-reader`, `cpp-find-with-the-library` (with its check) and the `cpp-extract-template` skill. `synth-creator` offers it by default, the `synth` preset takes it, and `scan` recommends it for C++ sources.
- New base skill `make-it-a-template`, and the check `one-walk-per-template`: a test or gate that presses, clicks or drags every instance of a template is refused. On Stellix it finds the one such walk, in the press gate. New to a project, so held back until `enable` names it.
- The hover gate covers `ui-craft`: doctor is red for web UI code with no hover gate. `hover-state` moved from `full-stack` to `ui-craft`, which `full-stack` takes.
- The kit's own repeats are gone: selftests call `verdicts`, and the making-check limit cases share `sendBacks`.

## 0.23.0 (2026-11-04)

template-law (anything "component" used more than once is a template, enforced, in html, c++ and apps).

- New base hook `template-law`: a write that adds an element built by hand, in the shape of one already in this file or another of the checkout, is refused. It strips names and text (lib/elements.mjs), so copies that once-only cannot see look the same: markup by tags, attribute names and nesting (HTML, JSX, Vue, Svelte, template strings), and code by the members set on one object in a row (a C++ control, a widget). Using a component, a `.map()`, data rows and one object used twice are left alone; `one-off: <reason>` on a line marks a real exception. A new hook: held back in an existing project until `enable` names it. On AdmiralMCP's 175 files it finds 3 shapes, in 111 ms, and none in the kit.
- `scan` reports elements built by hand more than once. dispatch-once takes its walk from the shared lib.

## 0.22.1 (2026-11-04)

- One template, all the way through: `house-control-behaviours`, `prove-control`, `hover-state` and `hover-every-pressable` still asked to walk every control. They now walk one per template and every one-off, and prove the rest by a table read that each is built from its template and wired, which is what catches a control wired to nothing. `pointer-feedback`: the hover lives in the template.

## 0.22.0 (2026-11-04)

The depth of ui-craft (everything in taste-skill is useful; a hovered element says so; anything used twice is one template, tested once).

- Rules: `pointer-feedback`, `screen-answers-one-question`, `data-tells-the-truth`, `apps-are-not-pages`, `page-holds-its-frame`, `pictures-do-a-job`; deeper `motion-is-rare`, `survives-real-data`, `interface-copy`, `no-generated-look`, `type-space-colour`.
- Skills: `app-screen`, `chart-choice`, `page-critique`, `redesign-page`, `build-from-reference`, `write-the-page`. Tool `page-measure` for a `prove-page` gate, proved in real Chrome.
- Twelve checks from taste-skill's lint rules, and `no-ts-enum` and `test-name-says-behaviour` in js-ts.
- `test-the-template-once` (base): behaviour is tested on the template, once; a structural pass proves the instances are that template. `instances-by-index`, `subagent-dispatch` and `prove-instances-identical` say so.
- `shape_symmetry` scales: over 8 instances `members` compares each with the first and `swap` takes a spread of 8, so 1,000 instances cost under 20 swaps, not 499,500.
- `scan` lists secret-shaped text in test files apart. docs/rules-without-checks.md lists the rules no regex can hold. README: the packs table from the manifests, credits.

## 0.21.0 (2026-11-04)

Custom packs (if a person makes something for their employer's internals, it should be easy to make a repo and share it with their team).

- `new-pack <name> [--repo <git-url>]`: a ready repository for a team's own packs (`packs/<name>/`, a manifest, an example rule, check and skill).
- `add <name> --from <git-url>`: fetches the repository to a cache, never runs it, checks the manifest, and installs the pack in any configuration. The lock records its url and commit, so a
  teammate's checkout restores the same pack; `update` pulls the newest. Access is the git host's. A custom pack's hooks stay off until the project's `"enable"` names them.

## 0.20.0 (2026-11-04)

What a real install found (AdmiralMCP on 0.14.0, its build/kit-review-plan.md Phase 5).

- Bugs: `entry-registers-shutdown` read its signal names with strings blanked, so handlers never counted; `no-nested-ternary` missed `a ? b : c ? d : e`; `no-swallowed-errors`
  missed `.catch(() => ({}))`.
- The lock records the kit version. git-guard: `guards.git.ghAuth: "cli"` for a machine where gh is logged in; `guards.git.trunkNeedsYes` so neither a commit nor the session's end waits on a
  trunk only the owner pushes.
- Checks that missed what they exist for: `driver-outside-gateway` (accessor functions), `no-db-in-route-file` and `origin-from-config-not-host` (`ui/`), `no-inline-client-script`,
  `stored-text-through-renderer` (more fields, `esc(a ?? b)`), `no-latest-base` (`--platform`), `dockerignore-has-the-basics` (`**/` forms).
- Tuned: `line-under-200-chars` and `json-only-through-helper` leave tests, scripts and templates alone; `no-express-no-vite` allows vitest and the word; `lookup-over-if-chains` skips null guards;
  `model-call-needs-boundary` takes an imported boundary; `mongoclient-cached-and-named` takes a module cache; `copy-needs-chown-with-user`, `user-bytes-need-disposition`, `docker-exec-form` on HEALTHCHECK.
- `no-find-reads` and `reads-aggregate-writes-bulk`: a `find` that sorts or limits in the database is fine; the check is for unbounded reads.
- Rules that named files a project may not have say to create them. kit-lock adopts its own lease after a session id change (KWB-40). The shape `ids` (KWB-16) and a row's `senses` (KWB-20).

## 0.19.0 (2026-11-04)

The pack manifest (pack.json says if a pack is stock or custom, has a git url, fields like a package.json, and who made it).

- Every `pack.json` now carries `name`, `version`, `description`, `type` (`stock` or `custom`), `author`, `license`, `homepage`, `repository` (`type`, `url`, optional
  `directory`), `keywords` and `engines` (`claude-packs`, the lowest kit version it works on). `lib/pack-manifest.mjs` checks them; doctor checks the installed packs;
  `list` shows version, type and author. The kit's own packs start at 1.0.0.

## 0.18.0 (2026-11-04)

hook-proof (whenever a hook is supposed to exit 2 and it exits 0, it is caught). Only exit 2 blocks, so a guard fails open and in silence.

- doctor is red for a hook no settings entry runs, and for a hook that crashed since it last changed (its exit code in `.claude/hooks.log`): those calls were not
  judged, and went through. A hook killed at its timeout leaves no line and is not seen.
- New pack `hook-proof`, in every configuration: rule `a-refusal-is-exit-2`, skill `prove-a-hook`, and five checks on hook files and settings:
  `hook-exit-1-does-not-block`, `hook-catch-must-not-allow`, `hook-no-or-true`, `hook-command-no-pipe`, `hook-refusal-on-stderr`.
- A work branch never needs a yes to push; only the trunk can, and only where a project's CLAUDE.md says so ("a project should not need a yes before pushing, only to main"): `finished-work-lands`, `land-branch`, `git-right-first-time`.

## 0.17.0 (2026-11-04)

ui-craft and landing.

- New pack `ui-craft` (build the UI/UX additions from the best public skills; docs/ui-craft-sources.md says what came from each): ten rules (forms, motion,
  real data, URL state, touch, dates and numbers, interface copy, type and space, the generated look, the rendered page), skills `ui-code-review` and
  `prove-page`, twelve checks. A check blocks only what is objective or what the sources agree on. The `node-ui` and `next-app` presets bring it; node
  and full-stack take it (full-stack by default); `scan` recommends it for a UI.
- `layout.json` `"gates": { "a11y": "<command>" }`: doctor is red for UI code with no page gate, as for hover; `"none: <reason>"` declines.
- `design-direction` reviews the plan against the brief; `design-review` says which findings are law and which taste, and judges the production build.
- Rule `finished-work-lands` and skill `land-branch` (base: whenever a work branch is finished it is merged into main and pushed).

## 0.16.0 (2026-11-04)

Scan (a real install's review found security bugs that could have been very bad in production, so a project owner should get that review before choosing to install anything).

- `claude-packs scan [--out <file>]`: copies the project (what git tracks or would track; never .env, key files, node_modules or build output) to a temp
  folder, installs the recommended configuration and packs there, runs every check over every file with the secret patterns, the line limit
  and coverage, and writes a report and every hit beside the copy. The project, its .git included, is never written to. The recommendation
  gives its evidence per pack (lib/scan-detect.mjs). A hit is reported as a candidate; a secret by file and line, never its value.
- `scan --prompt` prints the review brief (prompts/scan-review.md) for what no check can see: reviewers by concern (security, runaway work, work that
  disappears, platform and operations), read-only, on the copy, every finding marked measured, read in the code, or claim.
- lesson-checks exports `loadChecks` and `hitsOf`, with line numbers.
- Fix: `no-find-reads` had `\bollection\b` for `collection`, so `collection.find(q)` got through; found by a real install's review.

## 0.15.0 (2026-11-04)

Writing (whatever goes public, a manual, a md file, a reply, reads and is formatted properly; split humanize into small pieces).

- New pack `writing`, in every configuration's `always` packs. Nine rules on public text (README, `*.mdx`, docs/manual, docs/guide, manual,
  content, blog, posts, articles, drafts; internal specs, logs and briefs stay plain): `cut-the-padding`, `rhythm-like-talk`, `no-stock-language`,
  `no-scaffolding`, `no-time-or-date`, `ascii-no-em-dash`, `write-from-your-own-corner`, `direct-voice`, `no-cargo-cult`.
- Ten one-job skills: `humanize` (the last pass), `reply-stance`, `should-i-reply`, `reply-moves`, `reddit-post`, `pick-subreddit`, `reddit-title`,
  `argument-post`, `launch-post`, `post-voice`.
- Eleven lesson checks for the tells a regex can see, held back in existing projects until `enable` names them.
- lesson-checks: `"prose": true` (lib/prose.mjs) leaves frontmatter, code, comments, link targets and URLs out, so `npm test -- x` is no double dash.

## 0.14.1 (2026-11-04)

- The project is under the MIT license: LICENSE at the root; package.json and the lock say MIT (they said UNLICENSED).

## 0.14.0 (2026-11-04)

Stored text (UIs render what comes from a database with \r correct, code highlighted and markdown parsed).

- New pack `stored-text`: rule `stored-text-renders-once` (one renderer, `stored-text.*`: normalise line endings; markdown with raw HTML off;
  highlight fenced code by language on the server; sanitize last; a terminal's lone `\r` overwrites its line; a visible backslash-r is a
  write bug, fixed at the source), skill `render-stored-text` (how to build it, and the fixture row that proves it), and four checks:
  `stored-text-renderer-complete` (needs mode: the renderer does all four jobs), `stored-text-libs-only-in-renderer`,
  `no-raw-html-from-data` (`dangerouslySetInnerHTML`, `innerHTML`, `v-html` take only the renderer's output) and
  `stored-text-through-renderer` (a `content`, `body`, `markdown` or `transcript` field straight into markup; it reads names, not data
  flow; a `plain text:` comment marks a field that is plain).
- The `node-ui` and `next-app` presets bring it; the node and full-stack configurations take it (full-stack by default).
## 0.13.1 (2026-11-04)

- git-guard: a commit in a Claude agent's isolated worktree (.claude/worktrees/agent-*) is not refused for its branch being ahead of
  GitHub: the harness refuses pushes there, so the lead pushes the branch; Stop still holds every branch to GitHub (KWB-42).

## 0.13.0 (2026-11-04)

The time laws (KWB-41: "Anything like tests that consume a ton of time that could/should be avoided should have a small skill or rule or both").

- doctor remembers a passed selftest (lib/selftest-cache.mjs) by the hash of the hook, hooks/lib, the runner, node, the detector and the
  project's guards: an unchanged hook is not proved again (7.5 s to 1.9 s per doctor, on every init, update and test). A failure is never
  remembered; `doctor --fresh` runs them all. `npm test` keeps one memory per run.
- Hook `suite-once` (base): a whole-suite command (`npm test`, a bare `ctest`, the project's `commands.test`) is refused on uncommitted
  work: the whole suite runs once, as the gate before landing. Named tests and changed-only runs pass. Rule `test-only-what-changed`,
  skill `pick-tests`. New to a project, so held back until `enable` names it; the kit runs it on itself.
- `test:changed`: a version bump alone chooses no test; a pack other than base chooses only the tests that bring it in, by name, preset
  or configuration (nginx 29 of 35 files to 6).
- Rules behind the hooks that cost the most turns, each installed with its hook: `git-right-first-time`, `reuse-before-writing`,
  `making-line-first`, `split-before-the-limit`, `long-work-in-the-background` (synth-creator). Skill `build-through-the-queue`.

## 0.12.0 (2026-11-04)

The v8 additions (claude-packs-kit-v8-additions.zip: the web side of mddkit), merged by hand on top of 0.11.0.

- fastify: security is one `isProd` switch (mddkit http-security's iron rule), not "always on": rule `security-one-switch` and
  checks `sec-headers-present` (needs mode: `Fastify(` needs `helmet`), `no-trust-proxy-true`, `no-err-message-to-client` replace
  `security-always-on` and `security-not-behind-node-env` (deleted). `one-error-body` cites the new rule. Rules
  `credentials-and-input` and `three-layers` with checks `no-regexp-from-input`, `password-needs-slow-hash`,
  `secrets-compared-constant-time`, `api-routes-versioned`, `no-db-in-route-file`.
- New packs: `web` (Next.js/React: accessibility, styles in stylesheets, Tailwind 4, one UI-primitives module, web performance,
  production build, client boundaries; 7 rules, 20 checks, skills design-direction, design-review, pick-rendering-mode,
  preflight-build, seo-audit), `tui` (1 rule, 5 checks, skill build-tui), `nginx` (nginx-production and modsecurity-tuning;
  7 checks, skill waf-rollout). The node configuration takes them.
- js-ts: rule `one-logger`, check `tsconfig-flags` (strict, noUncheckedIndexedAccess, verbatimModuleSyntax). ai: rule
  `llm-pipeline-security`, check `model-output-validated`.
- Presets: eight (`next-app`, `node-cli` and `edge` added).
- docker's per-service compose checks arrived already in the kit (0.11.0): the same JSON, the kit's formatting kept.
- Not taken: the zip's lib/packs.mjs beyond its PRESETS block (the kit's is newer). `seo-audit` has no `checks.md` beside it
  (mddkit's references/checks.md was not in the zip; the skill says so and falls back).

## 0.11.0 (2026-11-04)

The v7 additions (claude-packs-kit-v7-additions.zip, merged by hand: the kit's own files kept wherever the zip's were older).

- Dispatch laws in base, for C++ and JS/TS: rules `lookup-over-if-chains` (three branches on one value are a lookup),
  `field-map-over-if-runs` (three ifs on one object's fields are a field table and one loop) and `behaviour-lives-with-its-kind`
  (each kind owns its behaviour in one object, table or class, chosen once). Checks `lookup-over-if-chains` (also catches ifs in a
  row that each return on the same value, the act-line renderer's shape the zip's version missed) and `field-map-over-if-runs`.
  Hook `dispatch-once`: a write that adds a `switch` on a kind another code file of the same checkout already switches on is
  refused; every write route, worktree-aware, through the runner, with a selftest (seen red on a planted fault). The rules' hot-loop
  exception points at audio-core's `per-sample-code-inlinable`; their examples name no synth word (base-neutral).
- lesson-checks: `mode: "needs"` (when `pattern` appears, every regex in `needs` must too; a write is refused only for a need it
  newly leaves missing), ported into the kit's lesson-checks; the modes are one table.
- Seven new packs: `js-ts` (22 rules, 22 checks), `mongo` (5, 16), `fastify` (3, 8), `ai` (1, 3), `docker` (3, 21, skill
  `docker-diagnose`), `shell-hooks` (1, 4), `html-ui` (1, 4). Configuration `node` takes them (base always; init takes js-ts).
- Presets: `init node-api` (js-ts, mongo, fastify, ai, docker), `node-ui` (js-ts, mongo, fastify, html-ui, docker), `mcp-server`
  (js-ts, mongo, ai, shell-hooks), `node-lib` (js-ts), `synth` (audio-core); `list` shows them. A preset's configuration is the
  smallest one that takes its packs.
- docker: `compose-service-needs-init` and `compose-service-needs-healthcheck` judge each service, not the file: a compose file where
  only one service has `init: true` (or a healthcheck) is refused, naming the service that lacks it.
- base's `js` concept is scoped like `cpp` (src/, tests/, test/), so doctor's coverage still finds a source file outside the
  structure; full-stack maps it to its code folders. js-ts's own `js` concept stays repo-wide.
- The kit's own if-chains are tables: the WAV reader (one reader per encoding, chosen once per file), the glob matcher, freeze.mjs,
  version-pin-guard's manifest parsers and git-guard's token-storing subcommands. Left as they are: shell-writes.mjs's tokenizer
  (character and operator dispatch with control flow in each branch; a table would not make it clearer).
- The kit runs the three new laws on itself (layout `enable`).
- Not taken from the zip, the kit's being newer: lesson-checks.mjs, lib/packs.mjs, bin/claude-packs.mjs (presets merged in),
  coverage, project.mjs, placement-law, file-size-guard, version-pin-guard, prove-control, subagent-dispatch and three tests; the
  synth-creator pieces 0.10.0 moved out of base (frozen-files, stage-guard, freeze, two rules) stay out; the global `new-project`
  skill stays the `new` command (the global part is three pieces).

## 0.10.1 (2026-11-03)

The hover law (2026-11-03; the kit half of Stellix B-261): "Controls dont have a hover state ... all controls and screens that
has points that can be interacted with needs to not only change the cursor to what the interaction is but also some kind of small
effect on whats actually hovered."

- Rule `hover-every-pressable` (gpu-painter, concept `ui`) and `web-hover-every-pressable` (full-stack, concept `ui`, now the
  `channel` folder): every element the pointer can act on has a cursor naming its interaction and a small visible effect on the
  hovered thing itself; the hover follows the press's own hit test (one function, never a second list); the disabled look is only
  for what is truly disabled.
- Skill `hover-state` (gpu-painter, full-stack): how to add the hover to a new control and how to prove it with a hover walk
  (the pointer over every pressable item; the cursor and the drawn pixels change; the ring round it does not; it returns to rest;
  the faults planted so the gate is seen red). Cites Stellix's `tools/gates/hover_gate.sh` and
  `lib/app/gates/editor_hoverwalk_read.h` as the worked example.
- Check: `layout.json` `"gates": { "hover": "<command>" }` (a project-owned key, kept by every update). doctor is red when the hover
  rule is installed, a file stands under its paths and no hover gate is declared, or the declared command names a file that is not
  there; `"none: <reason>"` declines with its reason. A fresh project with no UI code yet stays green (`doctor --strict` on a fresh
  install of each configuration is unchanged). The Stellix profile declares `bash tools/gates/hover_gate.sh`.
- `test/hover.test.mjs`: 7 tests, red on 0.10.0, green.

## 0.10.0 (2026-11-03)

Configurations (STEP 3: "Today the kit is one configuration pretending to be general. Build it as data."; KWB-31).

- `configurations/<name>/config.json`: a kind of project as data: its packs (`always`, `choose`, `default`), its layout template
  (the folders `init` creates), `hookOrder` (its hooks' order per settings entry), `sourceFiles` (what doctor's coverage counts
  as source) and the `preamble` (the house rules of the CLAUDE.md block). `init --config <name>` stores it in layout.json
  `"configuration"`; `update` applies that one (an install that names none gets the smallest configuration that takes its
  packs, and writes it); `config <name> [--dry-run]` lists what changes (packs, rules, hooks, checks, skills, preamble, template
  folders), then switches; `configs` lists them; doctor prints the configuration and fails on an unknown one or a pack outside it.
- Three configurations: `base` (universal engineering only; the kit's own repo is on it), `synth-creator` (everything installed
  before; Stellix and Sub37) and `full-stack` (Fastify + Next.js).
- base holds only universal engineering: git-guard, file-size-guard, folder-law, placement-law, the shape law (shape-law,
  brief-guard, making, making-check, once-only, shape-symmetry), lesson-checks, and two new laws. Everything synth-specific
  moved, byte for byte, to the new `synth-creator` pack (installed only by that configuration): build-guard, time-guard,
  spec-lock, frozen-files (+ freeze.mjs), protect-vendor, stage-guard, build-sweep, idle-wake, user-asks; the rules
  debug-by-measurement, done-means-fresh-evidence, hooks-and-gates, copy-trees-read-only; the build-step skill.
  realtime-checks.mjs moved to audio-core beside realtime-guard. The synth examples left in base (src/dsp, Voice.cpp, "sounds",
  synth.git) were made neutral; test/base-neutral.test.mjs refuses a synth word (sound, panel, patch, voice, DSP, synth) in base.
- `secrets-guard` (base, KWB-33): no .env, key file or credentials file staged (`git add`, also `-f`, and `-A`/`.` while one is
  not ignored); no literal GitHub, Anthropic, OpenAI, AWS, Slack or Stripe key, private key block or connection-string password
  written into a file; no .env written while git does not ignore it. Rule: secrets-never-committed.
- `untrusted-boundary` (base, KWB-34): a model call (Anthropic, OpenAI, AI SDK) added to a JS, TS or Python file that has no
  per-call SHA-256 boundary (`wrapUntrusted(...)`) and no `untrusted: none` line is refused. Rule: untrusted-content-boundary.
- A rule may state one hook's law (`# hook: <file>` in its frontmatter): it is held back, left out or switched on with that hook.
  Both new laws are on in a new project and held back in one that had base before (name them in `"enable"`).
- `full-stack` pack: `stack-guard` (no express or vite in a package.json, an import or an install; no zod below 4),
  `schemas-only` (z.object only in the schemas folder; env.ts excepted), and ten rules per folder: the stack, thin routes,
  handlers, one database gateway with chain keys first, one error contract, Zod 4 schemas, env.ts shapes only, health and
  correlation id and remote_ip on every log line with helmet and rate-limit behind isProd, multistage Dockerfile, inject() tests.
  Layout template: packages/core/src/schemas, api/src/{routes,handlers,adapters,auth}, api/test, channel.
- doctor's coverage reads what is source from the configuration (`sourceFiles`): TypeScript and JavaScript in full-stack (KWB-32).
- `planner-skills [--out <dir>]` (KWB-35): one project-layout skill body per configuration, from its layout template, packs and
  preamble.
- Stellix and Sub37: update in synth-creator makes what 0.9.15 made, the `"configuration"` key aside: the same settings.json,
  CLAUDE.md and file set; content changes only in the base files made neutral (test/noop.test.mjs, fixtures from both projects).
- Tests: configs (8), base-neutral (2), base-laws (2), noop (3), full-stack (3), configurations (5); each seen red on 0.9.15.

## 0.9.15 (2026-11-03)

- The kit lock is a lease (KWB-29): `.claude-packs-lock` carries `started_at` and `last_seen`; the holder's kit-lock hook (now on
  every tool call) renews `last_seen` at most once a minute, and a holder whose hooks are another project's (a Stellix lead and
  its agents) renews it by working: its transcript or a subagent's, written later, counts as seen. No renewal for 30 minutes
  and the lease is stale: the next session that writes or commits takes it over, logged in `.claude/kit-lock.log` (who held it,
  branch, since, last seen, by whom). A live lease is never taken or deleted; `lock release --force` is the only way, and says
  so. Nothing prints "since undefined": a lock with no start reads "start unknown". `lock status` prints held since, last seen
  and live or stale; `lock take [--branch <b>]` takes the lock for a session whose hooks are not the kit's. The lock and its
  log are runtime state, ignored by git (renewing a committed lock would dirty the tree every minute).
- kit-lock guards commits, merges and releases only (KWB-30): `git commit`, `merge`, `pull`, `cherry-pick`, `revert`, `am`,
  `rebase`, `git tag <name>`, `npm version`, `publish`, `pack`, and removing another session's live lease. Editing files and
  `git push` of commits that exist pass whoever holds the lock (a push in a command that also wrote a log in the repo was
  refused).
- Tests: test/lock-release.test.mjs, four new (a lease 31 min old taken over and logged, 29 min held; the holder's activity renews it,
  throttled; "start unknown", never "undefined"; a push passes and a commit, merge, tag and npm release are refused while
  another live session holds the lock), each seen red on 0.9.14.

## 0.9.14 (2026-11-03)

- The kit is a project like any other (KWB-26): its own `.claude/` carries the base pack (`.claude/layout.json` names the kit's
  folders, the house git laws and the trunk refusal on), so every base hook judges work on the kit, kit-lock beside them, and
  `doctor --strict` passes on it.
- git-guard, two house laws (KWB-26): a `git commit` is refused while the branch has commits that are on no GitHub branch (the
  first commit of a new branch passes, the next waits for its push; a push earlier in the same command counts), naming the
  commits and the push with the token named; the end of a session (Stop) is refused while any local branch is ahead of GitHub or
  missing there, listing them with one push command and never offering a delete (three identical refusals end the session, the
  list going to the user). GitHub's heads come from `git ls-remote` (protocol v0, one request; the token from the environment or
  ~/.env as a header in the child's environment, never on the command line or stored). The last look is kept in the git dir and
  only ever lets work through: anything it would refuse is looked up live, so a push seconds ago counts at once and a commit or
  Stop the last look clears makes no network call. GitHub out of reach (offline, no token): a warning, and the work goes ahead.
  git-guard is registered on Stop in the base pack.
- settings: the runner folds in only a hook that exports `hook(text)`; any other node hook keeps its own entry (the kit's
  kit-lock was folded in and failed as exit 1, so it never refused). An update unfolds a runner command into one entry per hook
  before it rebuilds the kit's entries, so a project's own hook in it is kept (it was dropped). kit-lock exports `hook`.
- Every doc, hook message, rule, skill and command text names the kit as `npx --no-install @thedecipherist/claude-packs ...`
  (KWB-28: a bare `npx claude-packs` in a project without node_modules downloaded and ran an unrelated public package).
- Tests: test/kit-guards.test.mjs (own hooks through init and two updates; the kit's own install and doctor --strict; no kit
  command, hook, skill or doc deletes a branch), test/npx-name.test.mjs (no bare `npx claude-packs` anywhere in the kit).

## 0.9.13 (2026-11-03)

- gnu-shell works on Linux as well as macOS (KWB-27): on Linux the system tools are GNU already, so no Homebrew is looked for and
  nothing says the tools are BSD; `~/.claude/bin` still goes first on the Bash tool's PATH, a zsh session is still warned on every
  command, and the shell is still checked for bash 5 (any bash 5). macOS is unchanged. The selftest fakes each bash version instead
  of reading the machine's `/bin/bash`, so `global doctor` and `npm test` pass on Linux (they failed there on "Apple's bash 3.2").
- CLAUDE.md for working on the kit itself.

## 0.9.12 (2026-11-03)

- Hook timing (KWB-24): every installed hook writes one line per call to `.claude/hooks.log` (ISO time, event, hook, ms, exit
  code, tool), through one helper per language (`hooks/lib/hook-log.mjs`, `hooks/lib/house.py` `log_hook`); the log is cut to
  its newest half past 256 KB and is git-ignored. `doctor` prints each hook's median and worst over its last 100 calls, and a
  hook whose MEDIAN is over 500 ms is a red check (the median is what every call pays; the worst is printed, never judged: one
  call on a loaded machine is a spike, not the hook's cost).
- One node process per settings entry: `hooks/run-hooks.mjs` runs every kit node hook of an entry in turn (each hook exports
  `hook(text)`; its stdout and stderr are caught, its timing line written; the runner exits 2 when any hook refused). settings.json
  names the runner and its hooks (`node ".../run-hooks.mjs" .claude/hooks/a.mjs ...`); an async hook (idle-wake) and the Python
  hook keep their own entries. Every hook still runs on its own, and every selftest's hook calls go through the runner. Measured
  on a copy of Stellix (load 14 to 25): the 15 hooks on a Bash rm, 1676 ms wall and 3468 ms one by one before, 423 ms and 777 ms
  after; no hook process over 500 ms median.
- once-only keeps an index (per source file, the hashes of its 20-token windows, in the temp folder, keyed by modification time
  and size): built once (1.7 s on Stellix's 752 sources), then only files that changed are read again (a walk that stats, about
  100 ms). The index finds candidates, looser than jscpd so it holds every clone jscpd finds (measured: all 55 files jscpd flags on
  Stellix); jscpd then confirms on those files alone, so a write is refused when jscpd over the repo would refuse it, and a write
  with no candidate never starts jscpd. making-check judges the turn's writes the same way, with one git diff for all its files.
- making-check reads the transcript from its end (1 MB, more only when the turn's prompt is further back): 1.7 s to 4 ms on a
  277 MB transcript. A transcript over 512 MB could not be read at all before, so making-check judged nothing in those sessions.
  The branch comes from the HEAD file, not a git process.
- time-guard: the controller's scan of every worktree (a git status in each: over a minute for Stellix's 125 worktrees, killed at
  the hook's timeout before it saved, so every call scanned again) runs in its own background process; its finding is told on the
  next call, once. An agent's own worktree is looked at once a minute, not on every call.
- `claude-packs lock status` and `lock release [--force]` (KWB-25): each checkout's kit lock, its holder, branch, start and
  whether the session is live (its pid runs, or its transcript was written in the last 15 min). release takes away the caller's
  own lock or a gone session's; another live session's lock stays unless --force. The lock's form is extensible
  (`version`, `holder: { session, pid }`, `branch`, `started_at`, with the old keys beside them); the old form is still read.

## 0.9.11 (2026-11-03)

- lib/shape.mjs back under 300 lines (0.9.10 took it to 301, past a project's line limit); a test now holds every installed file to 300 lines.

## 0.9.10 (2026-11-03)

- shape-law and brief-guard judge what a write adds by what each finding names (concept, instance, reason), not by its line's
  text: a line that was there, then edited or moved (a bug row closed and moved to Fixed with its cause), names nothing new; a
  second copy of a literal is still refused (KWB-23).

## 0.9.9 (2026-11-03)

- shape-law reads a multi-word all-caps label as a control's name, not an instance: "AIM EFFECTS 100" (a value) and "a NOTES MONO
  oscillator" (a setting) are let through; a single role word ("the PAD slot") and "SLOTS 2" are still refused. A number past a
  concept's count is a value, not an instance ("slot 40 ms") (KWB-22).

## 0.9.8 (2026-11-03)

- protect-vendor reads a layout key `writeOnce` (globs): evidence a command leaves. A new file there may be written by any route;
  an existing one is never overwritten, edited, appended to, moved or deleted (KWB-21). A project that listed its evidence folder
  under `protected` (every write refused, so no evidence could be added) moves it to `writeOnce`.

## 0.9.7 (2026-11-02)

- The shell reader (every hook that judges a shell write) reads a path through the variables the command set earlier
  (`S=/tmp/x; cat > $S/a.md`), so a write outside the project is no longer judged as `<project>/$S/a.md` (KWB-18).
- Several shell writes to one file in one command (`sed -i A f && sed -i B f`) are judged as one change: once-only no longer
  reads them as two copies of the file (KWB-13).
- making-check judges the concepts of code writes only: docs, briefs, build/, inbox/ and notes are not judged (KWB-19).

## 0.9.6 (2026-11-02)

- making-check reads a making line's concepts with bracketed text stripped first, nested brackets too, so a ";" inside a shape
  ("slot (many, 4; slotId(i, field))") no longer ends the list and turns "4" into an unknown concept (KWB-17).

## 0.9.5 (2026-11-02)

- build-guard takes `build.sh build <one target>`: the single word is read as a build folder only when it is a path or a folder that
  exists; a target name builds that target (KWB-14; Stellix WB-90, WB-95).
- shape-law's role-name check leaves a gate's verdict word before a concept word alone ("FAIL slot 2"; KWB-15).

## 0.9.4 (2026-11-01)

- The write hooks judge an inline program that writes files (python3 -c / a heredoc, node -e, perl -e/-i, ruby -e/-i): its open-for-write,
  write_text, shutil, fs.writeFileSync and the like are writes to their paths, with the new content where the program states it (KWB-8:
  agents had made whole fixes through Python and the hooks never saw them). Script files and `-m` modules are not judged as writes.
- The no-code-after-midline-comment check stays on one line; a line-end comment followed by a `return` or a call is no longer refused (KWB-9).
- design/shape.json `"values"`: plain value types the new-type check skips (KWB-10).
- design/shape.json `"names"` on a concept: its instances' identity names (a planet's kind: the DELAY planet); the role-name check allows a
  listed name and still refuses an unlisted one (KWB-12: different things by ID).
- The release steps fast-forward the local main as well as the remote (KWB-11).

## 0.9.3 (2026-11-01)

- The shape reader's "seen in:" / "example:" test is linear: a long row of dashes (a 75-dash comment in a CMakeLists) made its regex
  backtrack exponentially and hung `shape scan`, shape-law and brief-guard (KWB-6: 202 characters took 109 s). test/example-line.test.mjs.
- making-check's limit of three identical send-backs holds when the host delivers each send-back as a new turn (KWB-7); its selftest names
  its sessions per run, so repeated runs in one temp folder no longer add to each other's counts).

## 0.9.2 (2026-11-01)

- brief-guard excuses a declared constant read by name (the number rule's third form), as well as a `seen in:` / `example:` line; a
  selector still does not excuse an instance in a brief (KWB-4). Selftest 17 cases.
- An install adds `.claude/usage.log` (brief-guard's refusal counter, a local log) to the project's .gitignore, so a step's save never
  stops on it (KWB-4). test/gitignore.test.mjs.
- making-check judges each write against its own checkout's build.md, manifest and layout, not the session's working folder: a lead
  in the main checkout writing in a worktree was sent back for a making line that was there (KWB-5). test/worktrees covers it.

## 0.9.1 (2026-11-01)

- layout: `keepWorktrees` (build-sweep's never-swept worktrees, 0.8.0) is project-owned and kept through `update`; the first update after
  0.8.0 dropped it, as 0.7.2 dropped `buildOutput`. test/layout-owned.test.mjs covers it (red without the fix), and a new test fails
  when any layout key the kit's hooks or tools read is neither written by the layout builder nor project-owned, so a third key cannot be lost.

## 0.9.0 (2026-11-01): the shape law

**What this prevents** (KWB-1): a day lost to a hard-coded instance. One spec sentence named "slot 2"; it spread through 9 agent
briefs and about 50 tests into code that knew slot 2, and the instance checks, scoped to the engine folders, let the world and the
space code through. From this release whether a thing is ONE or MANY is written down before it is built, every check reads it, and
no folder list decides what is checked.

- `design/shape.json` per synth: every concept once, `one` (a frozen id) or `many` (N instances of one shape, reached only by its
  generator or a loop), with its generator, selectors (named rules that pick an instance) and declared constants (a named instance with
  a reason). `new` and a synth's `init` write an empty one; doctor fails a synth without one, or with a row that breaks the contract.
- The number rule (`lib/shape.mjs`, one reader for every hook): a literal instance in code, test, doc, brief or making line is an
  example (a `seen in:` / `example:` line), a selection rule (a selector in the manifest) or a declared constant (read by name);
  anything else is refused with "example, rule, or constant?". `claude-packs shape scan` lists every finding in a repo.
- Hook `shape-law` (write-time, every write route, every folder but the manifest's `exclude`): refuses an instance literal, a test that
  drives one instance, an unlisted selector and an instance type with no manifest row. It replaces the engine-scoped
  `no-instance-index-literal` and `no-instance-id-literal` checks (retired; `update` removes them). Selftest 31 cases.
- Hook `brief-guard` (PreToolUse on Agent; writes to docs/ and inbox/): a brief, spec or recipe names an instance only on a `seen in:`
  or `example:` line; the refusal quotes the manifest row and the fix; refusals counted per concept in .claude/usage.log. Selftest 15.
- Gate `shape_symmetry`, generated at configure time from the manifest (`claude-packs symmetry gen --cmake|--list`, run by
  `.claude/tools/shape-symmetry.mjs`): every instance has the same members, every one of the N·(N-1)/2 pairs swaps the same; a many
  concept with no symmetry commands is red until it has them. Red on a planted missing member and a planted swap difference. It
  replaces the instances-by-index swap check.
- Hook `making` (UserPromptSubmit, 62 words; 77 with the echo): what are you making, each concept's shape, a new concept's row first, a
  brief naming an instance is wrong, a thing used twice is one parameterized function; when the prompt names an instance it echoes
  "you named X: building for all <shape>, X is the reproduction". doctor prints its cost (about 107 tokens per prompt, estimated).
- Hook `making-check` (Stop): the concepts written this turn match the `making:` line and have manifest rows, the writes passed
  once-only, and an override cites a law file line (shape.json, the spec, docs/laws.md) or an overnight Decisions entry; otherwise
  the turn is sent back, naming what is missing (after three identical send-backs the findings go to the user). Selftest 24.
- Hook `once-only` (write-time, every write route): a new block that nearly repeats code already in the repo (jscpd 5.4.2; 6 lines or
  50 tokens; C++, Python, JS) is refused with the existing location and the fix (call it, or extract one function both call). doctor
  prints the repo's duplicate count; `claude-packs dup scan` lists them. Selftest 17.
- build-step and subagent-dispatch: a step that introduces a concept adds its shape.json row as its first commit; briefs quote the row.
- shape-law, brief-guard, once-only, making and making-check are on by default (`onByDefault`); `update` switches them on.
- `npm run test:changed` (`scripts/test-changed.mjs`): runs only the tests that reach the changed files, with the fresh-tmp preload,
  printing why each was chosen; the full `npm test` stays the release gate (KWB-2).
- version-pin-guard (global): reads a `cd`'s target before `npm install`, and no longer reads "npm install" inside a heredoc (KWB-3;
  takes effect after `claude-packs global add`).

## 0.8.0 (2026-11-01)

- build-sweep (base, opt-in; SessionStart and SubagentStop): removes the build output of agent worktrees under `.claude/worktrees`
  that have been quiet for 2 hours (no source change to depth 3, nothing written at the top of the build folder), in the background.
  Never sources, never a worktree itself, never the main checkout's build. Warns at session start when the disk has under 40 GB free.
  `node .claude/hooks/build-sweep.mjs --now [--dry-run]` sweeps by hand. Worktree builds had filled a 2 TB disk (283 GB and 642 GB in
  two projects). Selftest: 9 cases (a quiet worktree's out/ and build-* go, sources and a look-alike folder stay, a worktree edited or
  building keeps its build, the main checkout keeps its build, a dry run removes nothing).
- doctor (and so init and update) runs the hooks' selftests 4 at a time with 180 s each (CLAUDE_PACKS_SELFTEST_JOBS, _S), and names a
  selftest killed for time as timed out (it said "fails its selftest" with no output). Found when the suite failed a different 1 to 5
  init tests on every release since 0.7.1; the main cause of those was the runs themselves: they called `node --test` directly instead
  of `npm test`, which skips test/fresh-tmp.mjs, so doctor read the shared system temp folder (other tests' repos, a planted token).
  Releases are tested with `npm test` from now on. test/doctor-timeout.test.mjs (seen red without the fix).
- house-control-behaviours and prove-control: a choice control (dropdown, select, menu) opens its list on a press and never steps to
  the next value; every control of every page is walked in the real window on a loaded patch, not only on INIT (B-210, B-211 in the project that found it).
- build-sweep never sweeps the newest finished build (the one most likely being played) or a worktree named in layout.json
  "keepWorktrees" (a sweep had removed the build being played); selftest 11 cases, both kept cases seen red when planted.

## 0.7.4 (2026-11-01)

- time-guard: an agent's claim on a worktree lapses after 15 quiet minutes as well as when it is known to have stopped. The agent-cap state that said "stopped" is no longer written, so a finished agent kept its worktree for ever and a successor could not reuse its build (Stellix WB-81). Selftest: a successor after 16 quiet minutes takes the worktree; the first agent coming back finds it taken.

## 0.7.3 (2026-11-01)

- layout: `buildOutput` is a project-owned key, kept through `update` (0.7.2 dropped it on the first update); test/layout-owned.test.mjs.

## 0.7.2 (2026-11-01)

- build-guard: a quoted note or title that names the test runner is not a test run (`step.py save "... ctest ..."`, `--take '...'`,
  `git commit -m`); quoted text is masked before the width and light-agent checks, keeping its length so `-R '<pattern>'` is still read
  (Stellix WB-78).
- protect-vendor: layout.json `buildOutput` names the build output (default `build/**`), so a project whose build lives in `out/` can
  write its own `build/` (a report, pictures); `build/_deps` stays vendored either way (Stellix WB-79).

## 0.7.1 (2026-10-31)

- gpu-frame-bench: step 2 reads GPU time from Dawn timestamp queries (the painter is Dawn/WebGPU); it said GL timer queries, left from the OpenGL painter (found in Stellix's install).

## 0.7.0 (2026-10-31): the two 0.6.0 lines, merged

Two sessions each released a claude-packs 0.6.0 on 2026-10-31, from different bases: main's line (from 0.5.0) and the
`work/0.5.1-instances` line (from 0.5.2). 0.7.0 is their merge, with every test of both lines passing on it.

- **Both lines kept:** main's shared selftest library (`hooks/lib/selftest.mjs`) and its nested-repo `checkoutRoot`, and
  this line's write-route reader (`hooks/lib/writes.mjs`, `shell-writes.mjs`). Hooks both lines changed carry both: main's
  selftests and this line's routes.
- **One git-guard, in Node.** `git-guard.mjs` keeps main's token law (always on) and takes the house laws from the
  Python git-guard, switched on per project (`guards.git.house`; the trunk refusal with `guards.git.refuseTrunk`).
- **Every kit hook is Node:** git-guard, build-guard, time-guard, user-asks, idle-wake (base), gnu-shell and shell-traps
  (global) are ported, each with its selftest. One is left: `browser-guard.py` (gpu-painter). Its port waits until Stellix
  runs 0.7.0, because Stellix's installed browser-guard refuses writing a file that holds the selftest's planted launch
  samples (probed: exit 2 on `browser-guard.mjs`; it exempts only its own Python file name).
- **`claude-packs new <name>`** scaffolds a project (the house files, a git repo on a `work/` branch) and installs the
  kit. It replaces the global new-project skill; the global part is exactly three pieces.
- **One session changes the kit at a time:** `.claude-packs-lock` at a checkout's root, and the repo's own
  `.claude/hooks/kit-lock.mjs` (committed `.claude/settings.json`), which refuses every write route while another
  session's lock is in any checkout of the repo. The release merge removes the lock.
- Settings entries of the Python forerunners (`git-guard.py`, `build-guard.py`, `time-guard.py`, `user-asks.py`,
  `idle-wake.py`) and of project copies of `shell-traps` and `gnu-shell` are retired on update; a Node hook counts as
  "had" when the project ran its forerunner, so it stays on without an `enable` line.

## 0.6.0, main's line (2026-10-31): fixes from Sub37's first install (WB-1 to WB-4)

- **WB-2** `checkoutRoot` counts a nested `.git` only when it is a git worktree of this repo, so a FetchContent clone
  under `build/_deps`, a vendored repo or a submodule is judged by the project (protect-vendor refuses edits there again).
- **WB-1** coverage walks `.claude/skills`, `.claude/rules` and `.claude/agents`, so rules on the `claude` concept no
  longer look dead in `doctor --strict`.
- **WB-3** new base hook `git-guard.mjs` refuses `push -u`, `remote add/set-url`, `clone`, `submodule` and `config` with a
  token-bearing URL; doctor sweeps `.git/config` of the project, nested repos and `layout.siblings` for a token.
- **WB-4** `--selftest` for folder-law, frozen-files, protect-vendor, spec-lock, realtime-guard, param-id-lock and
  no-shipped-images, on `hooks/lib/selftest.mjs`; doctor runs every hook's selftest in parallel.
- `npm test` preloads `test/fresh-tmp.mjs`, so each test process has its own temp folder.

## 0.6.0, this line's (2026-10-31): the instances rule, Stellix's house tooling, opt-in hooks, write routes, a global part of three

- **Instances (0.5.1):** identical containers by index, different things by ID (Stellix B-178): the rule, two lesson checks
  and the `prove-instances-identical` skill. **0.5.2:** CLAUDE.md names claude-packs as the source of truth.
- **Moved from Stellix, project-neutral** (a project's values in `layout.json` "guards"): git-guard, time-guard, user-asks,
  idle-wake, build-guard (base); browser-guard and the no-opengl checks (gpu-painter); copy-and-prove (audio-core) and
  build-step (base) skills; the rules hooks-and-gates, plan-and-logs, copy-trees-read-only; copy-tree-guard merged into
  protect-vendor (folders of kind "copy"); from source-guard: file-size-guard counts scripts and CMake, no-shipped-images
  takes `guards.images`, one-seeded-random catches what source_rules caught, `no-code-after-midline-comment`.
- **Opt-in:** user-asks and idle-wake wait for `"enable"`; `update` switches on a hook or check new to a project only when
  its layout enables it, and prints what it switches on and what it holds back before it changes anything.
- **WB-69, every route:** every guard that refuses a write covers Write, Edit, MultiEdit, NotebookEdit and the shell
  (`>`, `>>`, `tee`, `sed -i`, `cp`, `mv`, a heredoc into a file); `test/routes.test.mjs` tries each route on each guard.
- **Global part of three:** latest-versions (with version-pin-guard), gnu-shell, shell-traps. Global by design: they fix
  this machine's shell for Claude, not any project's rules.
- **Fixes:** version-pin-guard read `2>&1` as a package and a `$&` in an Edit's new_string as a pattern; `update`
  re-created `.pack-new` for a file that is the pack's own version; `doctor --strict` counted git-ignored build output.
