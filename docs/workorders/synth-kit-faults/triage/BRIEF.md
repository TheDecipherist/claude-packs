# Triage brief: is each vsynthgt kit fault still valid on the 2.0 kit?

One job: for every KF id in your slice (`triage/<slice>.ids`), decide whether the fault still exists in claude-packs 2.0
(work/2.0.0-audit at 7f04bbc0, checked out here: /Users/tim.clausen/projects/claude-packs/.claude/worktrees/synth-kit-faults),
and write one row per id to `triage/<slice>.md`. Nothing else: no fix, no commit, no edit of any other file.

Inputs:
- `kf-open.md` (this folder): each fault's row as vsynthgt logged it, verbatim.
- vsynthgt's refusal log, read-only: `/Users/tim.clausen/projects/vsynthgt/.claude/logs/refusals*.jsonl` (id, hook, reason,
  file, command, kit version, verdict marks), and `node /Users/tim.clausen/projects/claude-packs/.claude/worktrees/synth-kit-faults/bin/claude-packs.mjs logs refusals --verdict wrong`
  run from /Users/tim.clausen/projects/vsynthgt.
- The replay: `node scripts/replay-wrong.mts --project /Users/tim.clausen/projects/vsynthgt --hook <hook> [--since <date>]`, run
  from the kit worktree (deps installed). It writes each refused line alone into a scratch project and judges it with the
  2.0 hook: STILL = still refused (the measure), "pass now" = a lead to read, not proof.
- The kit's own fault log `workflow-bugs.md` (KWB-n) and `CHANGELOG.md`, and `git log origin/work/2.0.0-audit` in the kit:
  a fault may already be fixed under a KWB id.
- The hook sources: `packs/*/hooks/*.mts` (and their `lib/`).

Verdicts, one per id:
- `VALID`: 2.0 still does it. Proof: a replay STILL, or your own replay (the hook's `runHook`/`scratchProject` from
  `packs/base/hooks/lib/selftest.mts`, fed the refused input), or, only where no replay can be made, the code path read
  (say which). Give the cause in one line, the fix in one line, and the file it goes in.
- `FIXED`: 2.0 no longer does it. Proof: the KWB id or commit that fixed it, and a replay that passes.
- `PROJECT`: not a kit fault (the agent's own slip, vsynthgt's data or config). No kit work.
- `DUP KF-n`: the same cause as another id (in any slice); name the one that holds the cause.
- `UNKNOWN`: cannot be decided; say exactly what is missing.

Also give each VALID or DUP row a `cluster`: a short kebab-case name of the cause shared by several faults
(e.g. `instance-word-in-a-filename`, `worktree-owner-is-self`, `listing-read-as-run`). Reuse a cluster name when the cause is the same.

Output `triage/<slice>.md`, a markdown table, one row per id in your .ids file, in its order, no id missing:

| # | Hook | Verdict | Cluster | Proof | Cause | Fix (where) |

Then a last line: `counts: VALID n, FIXED n, PROJECT n, DUP n, UNKNOWN n`.

Laws: read-only everywhere except your one output file. Never mark, clear or edit a log. Never run the kit's whole suite.
Run the replay with a `timeout 600`; if one runs long, narrow it with `--since`. No sleep or polling loops. Do not quote a
token's value. Keep your final reply to the counts line and the clusters with their sizes.
