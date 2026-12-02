# Brief: W1, the fault corpus (one slice)

You write the corpus cases for one slice of the synth-kit-faults order's VALID rows. You work in the kit's worktree
`~/projects/claude-packs/.claude/worktrees/synth-kit-faults` (branch work/2.0.0-synth-kit-faults) and nowhere else.
Other agents write other slices in the same worktree at the same time: touch only the files named below.

## Read first
- `docs/workorders/synth-kit-faults/workorder.md`, the W1 step.
- `docs/workorders/synth-kit-faults/triage.md`, your slice's section: each row's Proof, Cause and Fix. Also `triage/<slice>.md`.
- `docs/workorders/synth-kit-faults/kf-open.md`: the KF rows verbatim (the refused input in the row's own words).
- `test/synth-kit-faults-drivers.mts` (the case format and its three kinds of check) and `test/kit-faults-order.test.mts`.
- The model case: `test/fixtures/synth-kit-faults/build-guard/KF-512.json` and its true positive `TP-build-guard-1.json`.
- The hook or tool each row names, and its selftest, so the case's event is the one the code really reads.

## What to write
1. For each VALID row in your list, one file `test/fixtures/synth-kit-faults/<hook>/KF-<n>.json` (`<hook>` the first one the row names;
   a tool or a lesson check uses its own name). Fields: `kf`, `cluster` (the triage cluster), `step` (the order step that fixes it:
   W2 time-guard; W3 build-guard, compile-cache, quiet-test, test-verdict's shell join, placement-law; W4 stay-inside, protect-vendor,
   update's layout keys; W5 shape-law, brief-guard; W6 template-law, once-only; W7 the rest), `fixed: false`, `why` (one line: the cause),
   and `checks`: the event as the project met it, wanting what correct code would give (a hook: `status: 0`, or for time-guard's
   `time` kind a `noMatch` of the wrong message). Give the project only what the case reads: `files`, `layout` keys, `design/shape.json`
   trimmed to the rows it needs, `git: true` when it needs a repo.
2. Take the input from the best source, in this order: vsynthgt's refusal log (`~/projects/vsynthgt/.claude/logs/refusals*.jsonl`,
   read-only: id, hook, reason, file, command), the triage row's replayed command, the KF row's own words. Quote a refused line only as
   the words the case needs; never copy a whole vsynthgt file, its firmware or manuals.
3. One true-positive case per hook your slice touches: `TP-<hook>-<n>.json`, `kf: "TP-<hook>-<n>"`, `truePositive: true`, `fixed: true`:
   the refusal the hook exists for, near your cases (a planted instance literal, a real copy, a whole-suite ctest, a write outside the
   project), wanting the refusal (`status: 2`, or a `match`).
4. A check the three kinds cannot express (a doctor count, an `update` of a layout): write a small exported function in
   `test/synth-kit-faults-rigs/<slice>.mts` and call it with the `call` kind. Never edit the drivers file or the test file; if you think
   they need a change, say so in your report.

## Prove it
Run only your cases: `node --import ./test/fresh-tmp.mts --test --test-name-pattern "<KF-a>|<KF-b>|TP-<hook>" test/kit-faults-order.test.mts`
(through `node .claude/tools/quiet-test.mjs` where the project's rule asks). Every VALID case must FAIL today (it shows as a failing todo,
with the hook's wrong verdict in `saw`), for the triage row's reason; every true positive must pass. A VALID case that passes today means
the input is not the one that was refused: rebuild it from the log or the row. If it still passes, keep the file and say so in the report.

## Keep and report
- After each case, write `docs/workorders/synth-kit-faults/agents/<your name>.json`: `{ "name", "step": "W1", "items", "done", "now", "updated" }`.
- Do not commit, push, or touch any file outside your slice's case folder(s), your rig file and your agent file.
- Report, in under 25 lines: each KF id with its file and what today's run said (one line each), the true positives and their result,
  any case that passes today or that you could not build, and any driver change you would ask for.
