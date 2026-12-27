<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ledger-ids

`ledger-ids`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/ledger-ids.mts)

Refuses a `git commit` or `git merge` that leaves one ledger ID (`bugs.md`, `workflow-bugs.md`) on two rows: a merge reviving a stale row, two branches on one number

ledger-ids (PreToolUse, Bash; 2.0.0): a ledger keeps one row an ID. Git merges a bug log hunk by hunk, so a merge brings back a row the trunk moved or removed (bandwarp WB-1110: a stale open copy of a bug fixed on the trunk, and a branch's old numbers beside the new numbers they were renamed to), and two branches that each took the next number leave one ID on two rows. Each was found by reading, never by a check. Refused: a `git commit` whose staged ledger heads an ID with two rows where HEAD's does not, and a `git merge <ref>` whose merged tree (git merge-tree, git's own merge, built aside before anything is touched) does the same. A double HEAD already holds is old debt and passes (debt-gates-fail-on-rise); a merge that conflicts in a ledger is judged at its commit, once resolved. The ledgers are layout.json `guards.ledgerIds.files` (default bugs.md and workflow-bugs.md), a row a line `- **<ID> `, its ID capitals, a dash and digits.

## When it runs

- PreToolUse, on `Bash`
