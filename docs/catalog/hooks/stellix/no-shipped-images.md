<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-shipped-images

`no-shipped-images`, a hook of the `stellix` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/stellix/hooks/no-shipped-images.mts)

Nothing is ever pre-rendered (Stellix spec 0.2). No image file may be added to the source or resources (fonts are allowed: data, not pictures). Test output and goldens live outside them. A project sets its own scope in .claude/layout.json "guards": { "images": { "guarded": [globs], "allowed": [globs] } }: "guarded" replaces the code folders (["**"]: anywhere in the repo), "allowed" replaces the default allowed folders (Stellix: design/reference/** and build/pictures/** only). PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): blocks writing, copying or moving an image into a guarded folder by any route (lib/writes.mjs), and a download or conversion that names one (curl, convert, sips ...). --git-staged: run from a git pre-commit hook; fails if a staged added file is an image. --selftest: proves it.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
