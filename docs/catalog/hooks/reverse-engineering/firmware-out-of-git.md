<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# firmware-out-of-git

`firmware-out-of-git`, a hook of the `reverse-engineering` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/reverse-engineering/hooks/firmware-out-of-git.mts)

PreToolUse (Bash): firmware stays out of git. ROM images, DSP blobs, disassemblies and vendor banks are other people's bytes, and git keeps them for ever, so `git add` of one is refused. A small test fixture is named in layout.json "guards": { "firmware": { "fixtures": ["<glob>"] } }. This is a house policy, not legal advice. `--selftest` proves it. On the hook contract (typescript order W4): `hook(event, ctx)` returns its Verdict.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
