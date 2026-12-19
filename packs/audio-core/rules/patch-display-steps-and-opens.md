---
# concepts: ui, painter, panel-spec
paths:
  - "placeholder"
---

# The edit layer's patch display has previous and next arrows, and a click on it opens the presets page

An edit layer was designed from AI mock-ups and built with its main patch display (the LCD naming the current patch) and nothing beside it: no way to step to the next patch, and a click on the display did nothing. The mock-ups never drew arrows, so no census listed them, and the gap was found only in the finished app (KWB-454). Stepping through patches and getting to the bank are the two things a player does at that display.

<constraints>
Always do:
- Draw a previous arrow on the left of the main patch display and a next arrow on its right, in every edit layer, whatever the mock-up shows. They are the house's arrows (`panel-icons`), sized by kind (`panel-sizes-by-kind`), with live hit areas as large as the drawn arrows.
- Make each arrow load the previous or next patch by the same load the browser uses: the same reset, the same undo step (`undo-one-gesture-one-step`), the same notification to every control, and the display names what loaded. One function loads a patch, called by the browser, by both arrows and by the host's program change.
- Wrap or stop at the bank's ends as the machine does, and say which in `docs/editor/decisions.md`. An arrow at a stopping end is drawn disabled, never dead and lit.
- Open the edit layer's presets page (its presets tab) on a click on the display itself. The click lands anywhere on the display that is not an arrow.
- Prove both through the real editor at its peer (`a-control-is-proved-through-its-input`): a press on each arrow changes the loaded patch and the name shown, and a click on the display shows the presets page. Plant "arrow does nothing" and "display click opens nothing" and see each red.
- Ask for the arrows in the mock-up prompt (`design-the-edit-layer`), and correct a mock-up that lacks them before it is approved. In the look gate they are census rows that the picture may omit: draw them anyway and list them in the look report's `waivers` as a house law.

Never do:
- Build the patch display as a label with no arrows and no click, or leave the arrows out because the mock-up or the reference picture does not show them.
- Give an arrow its own load, one that skips the reset or the undo step the browser's load takes.
- Step by changing the index alone and leave the controls, the display or the sound on the old patch.
</constraints>

## Check
No lesson check or hook: which component is the main patch display, and what its arrows load, is the project's own meaning, and a pattern that guessed it would refuse correct code or pass a display with dead arrows. The proof is the gate above through the real editor with its two planted faults, `design-the-edit-layer` step 10, and the census row in `analyse-reference-look`.
