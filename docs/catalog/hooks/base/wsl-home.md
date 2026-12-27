<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# wsl-home

`wsl-home`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/wsl-home.mts)

Under WSL, says when the project is on a Windows drive (`/mnt/c`), where everything runs far slower, with the command that moves it to the WSL home; silent everywhere else

wsl-home (SessionStart): under WSL, says when the project is on a Windows drive (/mnt/c/...) and how to move it to the WSL home, where it runs many times faster. It refuses nothing, and on macOS, on plain Linux and in the WSL home it says nothing. A project that has to stay there names hooks/wsl-home.mjs in layout.json "disable". What is looked at: lib/wsl.mts.

## When it runs

- SessionStart
