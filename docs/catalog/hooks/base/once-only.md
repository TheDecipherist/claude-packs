<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# once-only

`once-only`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/once-only.mts)

Refuses a duplicate of code as written

once-only: code that exists once is called, never copied (claude-packs 0.9.0 item 9; KWB-1). Before a source write lands (C++, Python, JS), the lines it adds are compared with the whole repo through an index kept between calls (lib/dup-index.mts, KWB-24: jscpd's whole-repo scan on every write was too slow; only files that changed are read again), at jscpd's thresholds (lib/dup.mts: 50 tokens and 6 lines, a gap of up to 2 lines, so a copy with one line changed is still a copy). doctor's count and `claude-packs dup scan` still run jscpd over the whole repo. A near-duplicate is refused with the existing location and the fix: call it, or extract one function that both call, parameterized over what differs. Generated files, resources, vendored and built code, copy trees and design/shape.json "exclude" are never judged. Every write route (lib/writes.mts): Write, Edit, MultiEdit, NotebookEdit and the shell's >, >>, tee, sed -i, cp, mv, a heredoc. The file is judged as it would be after the write, its old text left out, so editing a file never matches its own old lines. The judge half (typescript order W4, review-2 2.10): this hook refuses and writes nothing (PreToolUse, role judge); the index it reads is brought up to date in memory only. Keeping it up to date after a write that happened is once-only-index (PostToolUse, role recorder), so a write another hook refused never reaches the index. node once-only.mjs --selftest   (the rows are in lib/once-only-selftest.mts)

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
