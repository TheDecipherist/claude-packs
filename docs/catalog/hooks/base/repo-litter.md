<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# repo-litter

`repo-litter`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/repo-litter.mts)

Refuses `git add` of a big file, a working screenshot in the root, or a debug dump

PreToolUse (Bash): what lands in git stays in its history for ever. `git add` of a file over the size limit, a working screenshot in the repo root or a debug dump is refused. One real repo carried 991 MB, with 22 screenshots in its root and 64 MB files. Limits are in layout.json "guards": { "repoLitter": { "maxFileMb": 10, "allow": ["<glob>"] } }. `--selftest` proves it. A judge on the hook contract (typescript order W4). The limit and the root-screenshot test live in lib/litter.mts, where the CLI reads them too; they are re-exported here so lib/repo-weight.mjs keeps its import until the CLI moves (wave 2).

## When it runs

- PreToolUse, on `Bash`
