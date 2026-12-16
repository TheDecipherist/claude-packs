---
# hook: lsp-ready.mjs
---

# A definition or a caller is asked of the language server, not searched for as text

A text search finds the name in comments, strings and other things that share it, and misses a renamed import; each wrong hit is a file read for nothing.

<constraints>
Always do:
- Use the `LSP` tool, where it is there, for a definition, every reference to a symbol, a type or a file's symbols. Load it with ToolSearch when it is listed but not loaded.
- Before changing a function's signature or removing it, list its references there first.
- Search text for what is text: a message, a config key, a comment, a file type no server reads.
- When `lsp-ready` says a server is missing, tell the user in one line, with its command, and go on with a text search.

Never do:
- Install a language server's program on the user's machine without their yes.
- Take an empty answer from a server that has just started as proof that nothing calls the function: check it once with a text search.
</constraints>

## Check
The `lsp-ready` hook says at session start which of the project's languages have no working server.
