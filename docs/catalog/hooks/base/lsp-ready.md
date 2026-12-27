<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# lsp-ready

`lsp-ready`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/lsp-ready.mts)

Says which of the project's languages have no working language server on this machine, and the one command that installs what is missing; it refuses nothing

lsp-ready (SessionStart): says which of the project's languages have no working language server on this machine, and the one command that installs what is missing. It refuses nothing, and says nothing once every language is served. A project that wants no such notice names hooks/lsp-ready.mjs in layout.json "disable". What is looked for, and where: lib/lsp.mts.

## When it runs

- SessionStart
