<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# The edit layer's patch display has previous and next arrows, and a click on it opens the presets page

`patch-display-steps-and-opens`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/patch-display-steps-and-opens.md)

An edit layer was designed from AI mock-ups and built with its main patch display (the LCD naming the current patch) and nothing beside it: no way to step to the next patch, and a click on the display did nothing. The mock-ups never drew arrows, so no census listed them, and the gap was found only in the finished app (KWB-454). Stepping through patches and getting to the bank are the two things a player does at that display.

Always do:
- Draw a previous arrow on the left of the main patch display and a next arrow on its right, in every edit layer, whatever the mock-up shows. They are the house's arrows (`panel-icons`), sized by kind (`panel-sizes-by-kind`), with live hit areas as large as the drawn arrows.
- Make each arrow load the previous or next patch by the same load the browser uses: the same reset, the same undo step (`undo-one-gesture-one-step`), the same notification to every control, and the display names what loaded. One function loads a patch, called by the browser, by both arrows and by the host's program change.
- Route every way a patch changes through that one function, and name it in the follows proof (`entries: { <entry>: { via: <function> } }`, all equal): the header arrows, the arrow keys, the browser, the host's program change. A second path (the arrows falling back to the factory list while the browser loads from its own source) is a second place to be wrong (KWB-505).
- Remember where the last load came from (its bank and its index) and step from that place, so a Next after a load from a non-factory bank stays in that bank. Never rebuild the place after the fact from the session's program number or from a hash of the patch's bytes: both guess, and a guess lands in the factory bank.
- Wrap or stop at the bank's ends as the machine does, and say which in `docs/editor/decisions.md`. An arrow at a stopping end is drawn disabled, never dead and lit.
- Open the edit layer's presets page (its presets tab) on a click on the display itself. The click lands anywhere on the display that is not an arrow.
- Prove both through the real editor at its peer (`a-control-is-proved-through-its-input`): a press on each arrow changes the loaded patch and the name shown, and a click on the display shows the presets page. Plant "arrow does nothing" and "display click opens nothing" and see each red.
- Ask for the arrows in the mock-up prompt (`design-the-edit-layer`), and correct a mock-up that lacks them before it is approved. In the look gate they are census rows that the picture may omit: draw them anyway and list them in the look report's `waivers` as a house law.

Never do:
- Build the patch display as a label with no arrows and no click, or leave the arrows out because the mock-up or the reference picture does not show them.
- Give an arrow, a key or a program change its own load, one that skips the reset or the undo step the browser's load takes.
- Guess the place of the loaded patch from a program number or a hash of its bytes.
- Step by changing the index alone and leave the controls, the display or the sound on the old patch.

## Check
No lesson check or hook: which component is the main patch display, and what its arrows load, is the project's own meaning, and a pattern that guessed it would refuse correct code or pass a display with dead arrows. The proof is the gate above through the real editor with its two planted faults, `design-the-edit-layer` step 10, and the census row in `analyse-reference-look`.

Where a pattern cannot hold the one-function law, `app-proof`'s follows report does (`app-proof-behaviour`, owed unless the layout turns off `appProof.follows.entries`, KWB-626): its `entries` all name one function, its `step` reads `place: remembered` and `bank_kept: true`, and its plants `second-path` and `guessed-place` were seen red. A report without the keys passes only where the layout turns them off with a reason; a unit with no patch change writes `"entries": "none: [deferred] why"`.
