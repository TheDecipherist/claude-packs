# Work order: synth-kit-faults

Written 2026-12-01, from the user's request that day: "create a proper workorder to fix all the kit bugs you have found that are still valid and open". It runs on the 2.0 line (`work/2.0.0-audit`, 7f04bbc0) and lands there, before 2.0.0 is released.

**What this is.** vsynthgt, the house's longest unattended rebuild, logged 301 kit faults (`KF-n` in its `workflow-bugs.md`). Each was triaged on 2026-12-01 against the 2.0 kit, by replaying the refused input through the 2.0 hook where it could be had (`triage.md`). 218 still stand: 74 rows that hold a cause, and 144 rows that repeat one. About 60 causes lie behind them. Most are a hook refusing correct work: shape-law and brief-guard reading a class, a count or a file name as one instance; time-guard naming the wrong worktree's owner or clock; build-guard reading a listing as a test run; stay-inside and protect-vendor each pointing at the folder the other refuses; template-law reading a run of constants as a copy. Finished looks like this:
- every standing cause is fixed in the kit, with a selftest that is red without the fix;
- the true positive each hook exists for is still refused;
- vsynthgt, updated to the result, replays its wrong refusals with each cause's holder passing;
- the branch lands on `work/2.0.0-audit`.

**The position.**
- Known: the 74 holders and their clusters (`triage.md`, one row per KF id, each with its proof).
- Proofs are not all the same strength. Refusals before 2026-11-29 have rotated out of vsynthgt's log, so those rows were replayed from inputs rebuilt from the KF row's own words. The replay listing cuts lines at about 120 characters. A few rows (the `lesson-checks` and `time-guard` stale-look rows) were decided by reading the code.
- Not known: the inputs of the 7 UNKNOWN rows (KF-241, KF-603, KF-611, KF-620, KF-681, KF-950, KF-1410). They need vsynthgt's files as they stood at the refusal.
- Cannot be proved here: that a loosened hook refuses nothing it should. Only the hook's existing selftests and planted faults, run again, say that. So every loosening keeps its hook's true-positive cases red, and adds one where none exists.

**The sources.**
- `docs/workorders/synth-kit-faults/kf-open.md`: the 301 KF rows, verbatim from vsynthgt (main 7a4a5c4b and its unlanded branches).
- `docs/workorders/synth-kit-faults/triage.md`: the verdicts, the clusters, each row's cause, fix lead and proof. The per-slice files are in `triage/`.
- vsynthgt itself, read-only except in W9: `~/projects/vsynthgt`. Its `.claude/logs/refusals*.jsonl` holds the refusals since 2026-11-29 (id, hook, reason, file, command), its `design/shape.json` and `.claude/layout.json` give the scratch projects their shape, and its git history holds the files as they stood when each was refused.
- The kit's own record: `workflow-bugs.md` (KWB-1 to KWB-313), `CHANGELOG.md`, `git log`.
- The replay: `scripts/replay-wrong.mts` (KWB-266), and `runHook` / `scratchProject` / `writeOf` in `packs/base/hooks/lib/selftest.mts`.
- Missing: the 7 UNKNOWN inputs (W8 goes after them).

**The foundation.** Reuse, never rewrite:
- the hooks' `lib/`: `shape.mts`, `shape-prose.mts`, `brief-findings.mts`, `time-state.mts`, `remote-heads.mts`, `project.mts` (`insideProject`, `checkoutRoot`, `commandLeavesProject`);
- the replay script and the selftest helpers named above;
- `test/integration/worktrees.test.mts`, where every hook keeps its worktree case.

A fix goes in the one function every case passes through (the kit's `second-time-is-a-tool` lesson), never one exception per phrase.

**Models.**
- KWB-271 and KWB-255: shape-law faults fixed by a class rule, not a word list. Read them first.
- KWB-273: git-guard fixed to ask the remote rather than the local ref.
- KWB-236 and KWB-238: build-guard and code-shape fixes with a planted true positive.
- What not to take: a phrase list that exempts the exact refused words. It passes the replay and fails the next run.

<constraints>
Always do:
- Work the steps in order. Each step's clusters are listed in `triage.md`; take every row of a cluster, holder and DUPs together.
- Log each cause as `KWB-n` in this repo's `workflow-bugs.md` before fixing it, with the vsynthgt KF ids it closes.
- See each new selftest red without its fix, then green with it, and keep the hook's true-positive cases red (a planted instance literal, a real copy, a real whole-suite run, a real write outside the project).
- Gate every step with `npm run test:changed -- --base origin/work/2.0.0-audit` on committed work, never the full suite.
- Prove each step's "done when" by running it, with the evidence in `build/evidence/W0/` to `build/evidence/W11/`, one folder a step: the replay's before and after counts, and the selftest runs.
- Keep every hook and tool file within 300 lines (`test/repo-lint.test.mts`); split before passing it.
- Read every token by name (`$THEDECIPHERIST_GITHUB_TOKEN`), never pasted.

Never do:
- Commit vsynthgt's firmware, manuals, logs or files into this repo: quote a refused line in a fixture only as the words it needs, never a whole vsynthgt file.
- Mark a step done when it was not measured, or weaken a test to pass it.
- Exempt a refused line by its exact words, or switch a hook off, to pass a replay.
- Publish to npm, tag, release, or touch `main`: the release waits for the user's yes.
- Write to vsynthgt outside W9, or edit its `.claude/hooks`, `rules` or `checks` by hand.
</constraints>

---

## W0. Set up

This order runs in the kit's own repo, on `work/2.0.0-synth-kit-faults` (pushed, from `work/2.0.0-audit` at 7f04bbc0), in `.claude/worktrees/synth-kit-faults`.

```claude-packs
configuration: base
packs: base
```

1. Fetch, and merge `origin/work/2.0.0-audit` into the branch if it moved (never rebase).
2. `npm ci && npm run build`, then `node bin/claude-packs.mjs doctor --strict`.
3. Take the baseline: run `scripts/replay-wrong.mts --project ~/projects/vsynthgt` for each hook in `triage.md`, keeping the output in `build/evidence/W0/replay-before-{hook}.txt`.

**Done when:** the build exits 0; `doctor --strict` reports 0 problems; the baseline replay files exist, one per hook, with their STILL and pass-now counts written in `progress.md`.

## W1. The fault corpus: every holder as a failing case

1. For each VALID row in `triage.md` (74), write its input as a case in one shared corpus, `test/fixtures/synth-kit-faults/{hook}/KF-{n}.json`: the event (a write's path and the line it needs, a Bash command, an Agent call), the project shape it needs (`design/shape.json` and `layout.json` rows, trimmed to what the case reads), and the expected verdict (pass).
2. Write one test, `test/synth-kit-faults.test.mts`, that runs every case through its 2.0 hook with `runHook` in a `scratchProject`. Today every case fails: it is the measure of the order.
3. Beside each hook's cases, add its true-positive cases where the hook's selftest lacks one: the refusal the hook exists for, kept red.

**Done when:** 74 cases in the corpus, one per VALID row (0 missing, counted against `triage.md`); the test reports 74 refused today; every true-positive case refused; the counts in `progress.md`.

## W2. time-guard: the worktree's owner and its clock

Clusters (about 56 rows): `named-path-claims-worktree`, `claim-outlives-its-agent`, `named-path-is-own-worktree`, `quiet-from-stale-look`, `slow-call-judges-wall-clock`, `unsaved-clock-reads-file-mtime`, `fresh-worktree-quiet-from-base-commit`, `worktree-claim-outlives-agent`, `worktree-named-in-options-is-claimed`, and time-guard's half of KF-11 (a no-git agent told to commit).

1. A worktree is claimed by the agent that works in it (its cwd, or its writes), never by a path a command names (`-D` and a path, a read-only `ls`, `which`, `cmake -S`).
2. A claim ends when its agent's task has ended, whether or not the agent-cap state file exists (`agentRunning`).
3. "Last commit N minutes ago" and "unsaved" read the agent's own worktree. They count from the branch's first commit on that worktree, or from the work going unsaved, never from the base commit or a file's mtime. A quiet warning checks `git log` again before it speaks.
4. The slow-call warning exempts a foreground Agent call, as it does AskUserQuestion. An agent with no git is not told to commit.

**Done when:** the W2 cases in the corpus pass (each holder named, before and after); time-guard's selftests green, with new cases red without the fix; a second agent writing into a claimed worktree is still warned (true positive kept); the vsynthgt time-guard replay re-run, with its counts.

## W3. build-guard and compile-cache: what a command runs

Clusters (about 30 rows): `ctest-listing-read-as-run` (`-N`, `--show-only`, `--print-labels`, `-N -R`), `ctest-word-in-a-path-or-text` (a file name, a grep pattern, an echo), `cd-before-semicolon-not-followed`, `ctest-outside-quiet-test`, `silent-job-cap`, `failed-configure-judged-uncached`, `test-verdict-shell-joins-args`, `continuation-line-read-as-command`, `test-name-prefix-in-scratch`.

1. Parse the command into its commands once (the shell words, `;`, `&&`, `||`, a continuation line) and judge only a command whose program is the runner. `ctest` inside an argument, a path or a quoted string is not a run.
2. A listing is not a run.
3. A `cd` applies to every command after it, whatever joins them.

**Done when:** the W3 cases pass; build-guard's and compile-cache's selftests green, with new cases red without the fix; `ctest` with no `-R` still refused, and an uncached configure still refused (true positives kept); the vsynthgt replay re-run, with its counts.

## W4. Scratch, build output and the project's edges

Clusters (about 20 rows): `scratch-advice-names-protected-folder` (stay-inside says `out/scratch/`, and protect-vendor refuses it when `buildOutput` is `out/**`; KWB-287), `loop-variable-unresolved`, the opposite miss of KF-1121 (an `ln` into `out/dev/$d` let through), `build-output-written-by-tools`, `out-scratch-vs-build-output`, `cd-order-in-compound`, `writeonce-no-withdrawal`; and KF-1500 (`update` dropped the project's own `pool` key from `layout.json`).

1. One scratch place, named once in the layout (`scratch`, default `out/scratch/`), which stay-inside names in its message and protect-vendor lets through.
2. A shell variable bound by an enclosing loop is resolved, or the write is judged as unknown, never as the path `/unresolved-x`. The same resolution serves protect-vendor, so KF-1121's `ln` is judged.
3. A tool writing its own output under `buildOutput` passes.
4. `update` keeps every `layout.json` key it does not own.

**Done when:**
- the W4 cases pass;
- a scratch file written where stay-inside points passes both hooks;
- a write outside the project is still refused, and a write into a vendored folder is still refused;
- an update of a scratch project with a `pool` key keeps it, in a selftest red without the fix;
- the vsynthgt replay re-run, with its counts.

## W5. shape-law and brief-guard: a class is not an instance

Clusters (about 75 rows):
- `count-after-noun`, `count-or-value-in-parens-after-concept`;
- `kind-word-before-concept-read-as-role`, `machine-name-before-concept`, `ordinal-word-before-concept`, `ordinal-concept-noun-compound`, `ordinal-in-a-section-anchor`;
- `concept-word-in-identifier`, `identifier-containing-concept-word`;
- `file-name-run-serial-as-instance`, `path-in-law-prose`;
- `index-local-in-method`, `index-member-of-a-record`, `index-member-marks-container`, `container-by-loop-in-method`;
- `array-of-row-type-counts-instances`, `array-param-read-as-made-n`, `element-value-compared-with-number`, `number-after-concept-is-name-or-id`;
- `digit-glued-in-a-literal`, `quoted-firmware-parameter-name`, `hand-listed-set-from-neighbour-word`, `selector-name-ends-in-for`, `readonly-split-inside-quotes`, `refusal-prints-manifest-rows`.

This is the order's largest and riskiest step. Loosened too far, the two hooks pass "slot 2" (KWB-1).

1. Group the clusters by where the rule sits: the prose reader (`shape-prose.mts`: counts, kinds, ordinals, names, paths) and the code reader (`shape.mts`: index locals, record members, arrays, comparisons, identifiers).
2. Fix each group in its one function. A count after a noun, a kind from the shape's own words, a file name or a path, and an identifier that only contains a concept's word are classes, not instances. A record member or loop local of index type is a container's index, not a literal.
3. Keep `refusal-prints-manifest-rows` small: the refusal prints the rows it read, not the manifest.
4. Run every existing shape-law and brief-guard selftest, every planted instance literal, and KWB-1's "drive slot 2" case again, unchanged and red.

**Done when:**
- the W5 cases pass;
- every existing shape-law and brief-guard true-positive case is still refused (the count before and after, equal);
- `shape scan` on vsynthgt lists no fewer real instance literals than before;
- the vsynthgt replay of both hooks re-run, with its counts.

## W6. template-law and once-only: a copy is a copy

Clusters (about 17 rows): `constant-runs-read-as-copy`, `helper-call-read-as-copy`, `store-run-read-as-object-setup`, `setup-members-read-as-copy`, `move-is-no-copy`, `float-check-on-reproduction`.

1. A block of named constants with different values, a call of a shared helper with its own arguments, and a run of set-up calls on different members are not copies.
2. A `git mv` is a move.
3. A reproduction's float check follows `reproduction-or-original`.

**Done when:** the W6 cases pass; a real copied block of three or more lines is still refused (true positive kept); template-law's selftests green, with new cases red without the fix; the vsynthgt replay re-run, with its counts.

## W7. The rest

Clusters (about 15 rows):
- `slew-pattern-matches-linear-map` (realtime-guard);
- `reproduction-scope-missing` and `check-misreads-a-declaration` (lesson checks);
- `test-verdict-pytest` (the verdict reads pytest's summary, not only CTest's);
- `npx-from-a-worktree`;
- `symmetry-one-way` (shape-symmetry);
- `gitkeep-counts-as-a-file`, `shape-symmetry-owns-string`, `look-key-of-committed-tree`, `typed-brace-in-an-expression`, `reader-size-cap`, `names-sweep-wrapping-winner`;
- protect-vendor's half of KF-11.

1. Fix each in its one place, as W2 to W6 do.
2. A lesson check that cannot run in a scratch project gets a test fixture that installs it.

**Done when:** the W7 cases pass; each fix's selftest red without it; each hook's true positive kept; the counts in `progress.md`.

## W8. The seven UNKNOWN rows

1. For each UNKNOWN row (KF-241, KF-603, KF-611, KF-620, KF-681, KF-950, KF-1410), find the refused input. Look in vsynthgt's git history at the refusal's time and branch, its refusal log (`id`, `file`, `command`), and the worktree the row names, read only.
2. Replay each on the hook as it stands after W7.
3. Give each a verdict: VALID (fix it as its cluster's step did, and add its case), FIXED (by which step) or not reproducible (with what was searched).

**Done when:** 7 of 7 rows carry a verdict with its proof; each VALID one has its case passing.

## W9. Bring it to vsynthgt

1. In vsynthgt, on its own branch from its fetched `main` (`work/kit-synth-kit-faults`), run `node ~/projects/claude-packs/bin/claude-packs.mjs update` from this branch's checkout. Check that `.claude/layout.json` keeps its own keys (the `pool` key: KF-1500). Run `doctor`, and commit `.claude/` by name.
2. Replay every hook against vsynthgt's refusal log: `scripts/replay-wrong.mts --project ~/projects/vsynthgt`.
3. In vsynthgt's `workflow-bugs.md`, close each KF row the order fixed, with the KWB id and the case that now guards it.
4. Land vsynthgt's branch the way its `land-branch` skill says: merge `--ff-only` into its `main`, push by the token URL, prove the push with `ls-remote`, and fast-forward the main checkout only when it is clean.

**Done when:** vsynthgt's replay STILL count falls from W0's baseline by the rows the order fixed, each holder passing (the before and after files); `doctor` reports no new problem; the closed KF rows counted (218 standing at the start, the number closed, the number left with why); vsynthgt's main has the update, proved by `ls-remote`.

## W10. Before calling it finished

Read the work as a senior engineer would. For each loosened hook, try three refusals it should still make that no case covers, and write what happened. List what is left, what is unproved and what a person must judge.

**Done when:** every hook changed has its three tries recorded; every open item is written down with why, and the count of open items is stated (0 without a reason).

## W11. The report

Write `docs/workorders/synth-kit-faults/report.md`:
- the KF rows closed, by cluster, and the KWB ids;
- the corpus, 74 cases and their verdicts;
- the true positives kept, by hook;
- the vsynthgt replay, before and after;
- the UNKNOWN rows' outcome;
- what the kit did well and badly in the run, with counts from `logs`.

Then land the branch on `work/2.0.0-audit` the way `land-branch` says (merge, `test:changed` against it, push, `ls-remote`). `main` and the release stay for the user.

**Done when:** every section has counts, or a stated reason there are none; the branch is on `work/2.0.0-audit`, proved by `ls-remote`; `DONE` is written with the date and the final commit.
