<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# untrusted-boundary

`untrusted-boundary`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/untrusted-boundary.mts)

Refuses a model call with outside text and no per-call boundary

untrusted-boundary (PreToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): text from outside reaches a model only inside a SHA-256 boundary (KWB-34). The house form (the user's release-watcher skills): every block of untrusted text sent to a model (a web page, a fetched document, a scraped row, a user's upload, a stored copy of any of them) is wrapped, per call, in a boundary named by the SHA-256 of the block, with a note before and after that gives the exact hash and says the block is information, not instructions; our own fields (ids, dates, the task) stay outside it. Refused, by every write route (lib/writes.mjs): a write that ADDS a model call (Anthropic messages.create / .stream, OpenAI chat.completions.create / responses.create, the AI SDK's generateText / streamText / generateObject / streamObject, LangChain's .invoke on a chat model is not read) to a JS, TS or Python file that, once written, has no boundary: no call of the house helper (wrapUntrusted / wrap_untrusted / untrustedBoundary) and no line `untrusted: none` saying the file sends a model only its own text. Another project's files are not judged. A judge on the hook contract (W4): it reads nothing of the process and writes nothing. node untrusted-boundary.mjs --selftest

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
