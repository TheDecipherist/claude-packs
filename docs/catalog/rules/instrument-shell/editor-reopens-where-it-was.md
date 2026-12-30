<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# The editor reopens where it was closed

`editor-reopens-where-it-was`, a rule of the `instrument-shell` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/instrument-shell/rules/editor-reopens-where-it-was.md)

A host deletes a plug-in's editor when its window closes, and the editor held where the user was: a user in a DAW closed the window on an edit page and got the panel back every time.

Always do:
- Keep the editor's view state (the layer, the page, the tab and sub-tab, a browser's place) in the processor, which outlives the editor, never in the editor.
- Append it to the saved state, so a project saved with the window open reopens there; a state from before it opens on the first page.
- Restore it when the editor is made, before the first paint.
- Gate it with `.claude/tools/view-state-gate.h`: the editor made as a host makes it, moved by clicks at its peer, deleted and made again, then the project saved and reloaded; its plant `view-state-not-restored` seen red.

Never do:
- Restore only from the saved state: closing the window saves nothing in many hosts.
- Call a new layer, page or tab done while the gate does not read it back.
