<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A definition or a caller is asked of the language server, not searched for as text

`ask-the-language-server`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/ask-the-language-server.md)

A text search finds the name in comments, strings and other things that share it, and misses a renamed import; each wrong hit is a file read for nothing.

Always do:
- Use the `LSP` tool, where it is there, for a definition, every reference to a symbol, a type or a file's symbols. Load it with ToolSearch when it is listed but not loaded.
- Before changing a function's signature or removing it, list its references there first.
- Search text for what is text: a message, a config key, a comment, a file type no server reads.
- When `lsp-ready` says a server is missing, or `toolchain-ready` refuses, run the install it names, as its own command: `node .claude/tools/kit.mjs machine install`. Installing the kit is the user's yes to it: it gets Go and the project's language servers, puts them on PATH and proves each one runs (KWB-487).
- When that install fails, show the user its output and stop: a server that needs `sudo` is theirs to type (`! sudo apt install clangd`).

Never do:
- Go on working on a machine that lacks Go or a server the project needs, or note it and move on: the install comes first.
- Work around `toolchain-ready`: no other route for a write or a command while it refuses.
- Take an empty answer from a server that has just started as proof that nothing calls the function: check it once with a text search.

## Check
The `lsp-ready` hook says at session start which of the project's languages have no working server. The `toolchain-ready` hook refuses every write and command, but the install itself, while this machine lacks Go or one of those servers; `init` and `update` run the install.
