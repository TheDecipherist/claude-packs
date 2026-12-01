# Triage: slice `time` (60 ids)

Method. `scripts/replay-wrong.mts` finds nothing to replay for these hooks (0 lines for time-guard and for realtime-guard: the
log keeps commands and file names, not edit bodies). So the proof is my own drive of the 2.0 code: time-guard's exported `run()`
(packs/synth-creator/hooks/time-guard.mts) with a made-up state, event and `commitMin`, and `findHandSmoothing()` for the slew rows.
Four mechanisms were reproduced in `run()`:
- (a) successor agent one minute after its predecessor, same worktree: "already used by another agent (aA)";
- (b) a read-only `ls` of a worktree another agent claimed: same message;
- (c) a command naming another worktree path that is not read-only (cmake `-D...=<wt>/..`, or `which ...; head <wt>/x`): "last commit 500 / 1520 min ago" taken from the NAMED worktree;
- (d) a Read of a file in a fresh worktree whose base commit is 147 min old: "last commit was 147 min ago".
Cause map: step 3 of `run()` (the `for (m of text.matchAll(WORKTREE))` loop claims every worktree path a command names, `here` falls back to the first
path named, `readOnlyCommand` only knows ls/cat/grep/git-look words, and a Read or Write counts as a write) and `agentRunning()` in lib/time-state.mts
(returns true whenever `~/.claude/agent-cap-state.json` is absent, so only the 15-minute quiet rule ever lapses a claim).

| # | Hook | Verdict | Cluster | Proof | Cause | Fix (where) |
|---|---|---|---|---|---|---|
| KF-8 | time-guard | VALID | slow-call-judges-wall-clock | own `run()` drive: Pre then Post of an `Agent` call 12 min apart says "this call took 12 min (more than 10)" | step 1 exempts only `AskUserQuestion`; a foreground Agent/Task call is judged by wall clock, not progress | exempt `Agent`/`Task` (or judge by the agent's tool-call count in agents.jsonl) in step 1 of `run()`: packs/synth-creator/hooks/time-guard.mts |
| KF-14 | names-sweep (+time-guard) | FIXED | | KWB-120 (workflow-bugs.md): one pass per display form, `shiftedHitsMany` builds the distance buffer once (packs/reverse-engineering/tools/lib/unwrap.mts:165); code read, not re-timed on the 11 MB image. The time-guard 10-min flag in the row is the slow-call rule working as designed | | |
| KF-15 | time-guard | VALID | claim-outlives-its-agent | own `run()` drive (a): agent B one minute after A in one worktree is told "already used by another agent (aA)" | `owner[name]` lapses only when `agentRunning(prev)` is false (always true: the agent-cap state file is no longer written) or after CLAIM_LAPSE_MIN=15 quiet min; a brief that hands the worktree to a successor is not known | lapse the claim when the claimant's end is on record (the kit's agents.jsonl / SubagentStop) or when a new agent's first call is in a worktree whose claimant has no call after the new agent started; drop the 15-min wait: packs/synth-creator/hooks/time-guard.mts (step 3) + lib/time-state.mts `agentRunning` |
| KF-19 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive | same | same |
| KF-51 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive (the row names `agentRunning` reading a missing state file: confirmed in lib/time-state.mts) | same | same |
| KF-61 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive | same | same |
| KF-70 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive | same | same |
| KF-80 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive | same | same |
| KF-221 | time-guard | VALID | named-path-claims-worktree | own `run()` drive (b): `ls <wt>/build` by agent B, worktree claimed by A 1 min earlier, says "already used by another agent (aA)" | the claim loop takes every `.claude/worktrees/<name>` path in the command text (read, cmake `-D` source, env value, `cd` for a look) as work in that worktree; `readOnlyCommand` is checked only after the claim | claim only for a path the call writes (a Write/Edit file_path, a leading `cd` of a non-read-only command, or the session's own cwd); a path named as an argument, a `-D` value or a read-only command claims nothing: step 3 of packs/synth-creator/hooks/time-guard.mts |
| KF-240 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-350 | time-guard | VALID | unsaved-clock-reads-file-mtime | own `run()` drive: controller scan result `{W12-panel: 1444}` is told to the lead on every call; the age itself is code read: `unsavedMin` takes the OLDEST file mtime of the uncommitted changes, not when the work became unsaved (a kit update's copied files keep old mtimes) | step 4 tells the controller about worktrees it must not touch, ages measured from file mtime | age from the worktree's creation or the newest of (HEAD time, worktree add time) when the change is a copied file; and leave worktrees the PROMPT forbids out of the list (guards.time.ignoreWorktrees): lib/time-state.mts `unsavedMin` / `scanNow` |
| KF-440 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive (predecessor stopped 2 min before) | same | same |
| KF-454 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive | same | same |
| KF-460 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive | same | same |
| KF-470 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive | same | same |
| KF-524 | time-guard | VALID | named-path-is-own-worktree | own `run()` drive (c): agent B, own worktree W6, runs `cmake -D...=<W9>/out/juce` (not read-only): "last commit was 500 min ago" is W9's age. KF-1470's real command (`ls -d .venv*; which -a python3; head <W9>/CMakeCache.txt >/dev/null; grep <W13>/...`) is not read-only because `which` is not in LOOKS: same output with 1520 | `here` falls back to the first worktree path in the text and `mine` becomes it, marked "wrote" for any command `readOnlyCommand` does not list (which, python, node, sed, cmake, a pipe into a tool) | take `mine` from the session's own cwd (the hook event's `cwd`) / leading `cd` only, never from an argument; and a path an agent only names is never its worktree: packs/synth-creator/hooks/time-guard.mts (`here`, `mine`, `wrote`) |
| KF-541 | time-guard | VALID | quiet-from-stale-look | code path read (not replayable: it needs the detached look's timing): `look.commit[mine]` is the commit time at the LAST look (at most once a minute, taken after the event), and the quiet finding is said from it without a fresh `git log`; a commit made since the look still reads as the old one (here 63 min old at the look, 1 min old now) | step 3 trusts `look.commit`/`look.unsaved` of any age, said as "N min ago" | before saying `quiet-`/`unsaved-`, confirm with `lastCommitMin(mine)` (one git log, ~10 ms), and drop the finding if it no longer holds: packs/synth-creator/hooks/time-guard.mts step 3 |
| KF-543 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-551 | time-guard | DUP KF-541 | quiet-from-stale-look | code path read: a test run of minutes between the last look and the commit; the Post event reads the look made before the call (90 min) while the commit is 5 min old | same | same |
| KF-560 | time-guard | DUP KF-541 | quiet-from-stale-look | code path read: configure + build of minutes, the look predates it (140 min) | same | same |
| KF-642 | time-guard | DUP KF-524 | named-path-is-own-worktree | same drive (c) | same | same |
| KF-680 | time-guard | DUP KF-524 | named-path-is-own-worktree | same drive (c) and (b) (the row has both messages) | same | same |
| KF-750 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive | same | same |
| KF-772 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-781 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-820 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-840 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive | same | same |
| KF-841 | time-guard | DUP KF-524 | named-path-is-own-worktree | same drive (c) | same | same |
| KF-862 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive (a finished agent's claim, successor refused) | same | same |
| KF-910 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive: the configure's `-D` path (refusal 7a54634a's real command ends `-DFETCHCONTENT_SOURCE_DIR_JUCE=<W9-sound>/out/dev/_deps/juce-src > file 2>&1`) is not read-only and names the worktree | same | same |
| KF-941 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive, the logged command shape | same | same |
| KF-945 | realtime-guard | VALID | slew-pattern-matches-linear-map | own `findHandSmoothing()` on the logged lines: `const double low = kNarrowLow + (kWideLow - kNarrowLow) * quality;` and `const double pan = row->panFrom + (row->panTo - row->panFrom) * into;` both still say "a one-pole slew written out (`x = t + (x - t) * k`)" | regex 3 in lib/smoothing-checks.mts SHAPES (`(ID) = ID + (a - b) * ID`) matches any lerp between two named ends, with no test that the target is the assigned name or that the line is stateful | require the slew shapes to assign to a name that also appears inside the difference (`x = t + (x - t) * k`, `x += k * (t - x)`), as the rule says; a `const` initialised from other names is not a slew: packs/audio-core/hooks/lib/smoothing-checks.mts SHAPES (+ a quiet-twin selftest) |
| KF-953 | realtime-guard | DUP KF-945 | slew-pattern-matches-linear-map | own drive: `const double share = 1.0 + (kLeastShare - 1.0) * std::clamp (...)...` still flagged. The row's second item (stay-inside names `out/scratch/`, protect-vendor refuses it, refusal ee3a9a20) is a different fault (KF-870 pair), seen in the log as protect-vendor on `out/scratch/vw.md`; not in this slice's ids | same | same |
| KF-960 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive (KF-941's command) | same | same |
| KF-970 | realtime-guard | VALID | slew-pattern-matches-linear-map | own drive: `case Shape::Hollow: sum += (1.0 - width_) * sine (t) + width_ * triangle (t); break;` still flagged "x += k * (target - x)" | regex 1 (`[-+]=\s*DIFF\s*\*\s*ID`) matches any `+= (a - b) * f(...)`: an accumulation, not a slew (the assigned name is not in the difference) | same fix as KF-945, for SHAPES row 1: packs/audio-core/hooks/lib/smoothing-checks.mts |
| KF-990 | time-guard | DUP KF-15 | claim-outlives-its-agent | same drive (a): a Write in the agent's own worktree after a predecessor's claim; its second half (JUCE source path) is KF-941 / KF-221's | same | same |
| KF-1010 | time-guard | VALID | fresh-worktree-quiet-from-base-commit | own `run()` drive (d): first call by a fresh agent, a Read of `<wt>/docs/a.md`, base commit 147 min old: "your worktree's last commit was 147 min ago (more than 60)" | `quiet` measures HEAD's age, so a worktree made from an old trunk commit is "quiet" from its first call; and a Read/Write (no `command`) is never "read-only", so it also marks the worktree written | measure quiet from max(HEAD commit time, the agent's first call in that worktree) (`st.seen`/a per-worktree first-seen), and count only Write/Edit and non-read-only commands as writes: packs/synth-creator/hooks/time-guard.mts step 3 |
| KF-1020 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1031 | time-guard | DUP KF-524 | named-path-is-own-worktree | same drive (c), unsaved variant: a gate command passing W12P-pool run folders as arguments makes that worktree the agent's (`unsaved-` finding) | same | same |
| KF-1051 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive (b) (`python3 -c` with `cd` into the worktree) | same | same |
| KF-1101 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1130 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive (refusal e8ecf5f3 class; refusal 6696e5a8's command `cd <wt>/out && ls ...; du ...; cat ../tools/...` is a cd into another worktree) | same | same |
| KF-1150 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1160 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1170 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1181 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1191 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1200 | time-guard | DUP KF-524 | named-path-is-own-worktree | same drive (c): refusal 7cf4ceaf's `cd <W13-voices-r10>/build/scratch && wc -l ...; grep ... | head` is read-only only if no earlier command of the agent named that worktree non-read-only (then `wrote` stays set and the unsaved finding is said) | same | same |
| KF-1211 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1220 | time-guard | DUP KF-524 | named-path-is-own-worktree | same drive (c) | same | same |
| KF-1230 | time-guard | DUP KF-524 | named-path-is-own-worktree | same drive (c) | same | same |
| KF-1241 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1270 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1280 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1290 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |
| KF-1300 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive (both messages of the row: claim and the commit clock of a named worktree, KF-524) | same | same |
| KF-1370 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive (its "unsaved for 221 min" half is KF-524's) | same | same |
| KF-1430 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive: a path inside an environment value on the command line is read as the worktree named (the claim loop matches the whole command text) | same | same |
| KF-1470 | time-guard | DUP KF-524 | named-path-is-own-worktree | own `run()` drive with the refusal's real command shape (`which -a python3; head <W9-sound>/... >/dev/null; grep <W13-r31>/...`): "last commit was 1520 min ago" is the NAMED W9-sound's age, not the fresh worktree's; `which` is not in LOOKS | same | same |
| KF-1480 | time-guard | DUP KF-221 | named-path-claims-worktree | same drive | same | same |

counts: VALID 9, FIXED 1, PROJECT 0, DUP 50, UNKNOWN 0
