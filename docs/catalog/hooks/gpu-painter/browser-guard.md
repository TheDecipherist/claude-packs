<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# browser-guard

`browser-guard`, a hook of the `gpu-painter` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/gpu-painter/hooks/browser-guard.mts)

Refuses to start a browser for a natively drawn app; its pictures come from the app itself, drawn off-screen

browser-guard: a natively drawn app never starts a browser. Its picture checks come from the app itself, drawn off-screen by the same code as the window, never through a browser (the house law for every GPU-painted synth).

From Tabula 1's browser-guard.py (main 8d5e8b30), made stricter: Tabula allowed one launch script for a batch; this allows none. A PreToolUse hook on Bash, Write, Edit, MultiEdit and NotebookEdit. It refuses (exit 2) when the call starts Chrome or Chromium (the binary, `open -a`, puppeteer or playwright launching or connecting to one), or writes code that would. Looking at processes (ps, pgrep, grep) and words about a browser in .md, .txt, .json pass.

The refusal names the project's own picture command: .claude/layout.json "guards": { "browser": { "pictureCommand" } }. Ported from Python (typescript order W4): on the hook contract, judging a command and every file the call writes by any route (writesOf) through judgeVerdict, so the runner runs it like every other hook and no installed settings.json names python3. `--selftest` shows every rule fire on a planted call and every allowed call pass.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
