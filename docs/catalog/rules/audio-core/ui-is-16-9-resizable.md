<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# The editor is designed on a 16:9 canvas and resizes at that fixed aspect

`ui-is-16-9-resizable`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/ui-is-16-9-resizable.md)

A layout made in pixels at one size cannot resize: the window either stays fixed or its parts slide apart. A layout made on a fixed-aspect canvas resizes as one picture, scaled.

Always do:
- Design every page of the editor on one 16:9 canvas, every place and size a fraction of the canvas or a token in canvas units, never a pixel count of one window.
- Make the window resizable with its aspect fixed at 16:9 (a resize corner, and the host's resize where the host allows it), with a minimum size at which every text stays at or above its floor (`panel-sizes-by-kind`).
- Scale every drawing from the canvas: text, strokes, knobs, glows and hit areas grow and shrink together.
- Where the instrument's own face has another shape (a 19-inch rack front is about 3.6 to 1), draw it at its true shape inside the 16:9 canvas, and give the rest of the canvas to what belongs there (a keyboard, a browser), never stretch the face.
- When a layer covers the whole editor (the EDIT layer, the SETTINGS layer, an expanded display), resize the window so the layer fits: an exact 16:9 (within one pixel), its aspect locked to 16:9 while the layer shows, as wide as the panel's window was unless that is taller than the display holds, clamped to the layer's own limits. The panel may have another shape (a rack front, a panel with a keyboard); a layer is never drawn inside the panel's window.
- When the layer closes, give back the panel's own window size and its resize limits.
- Remember the size the user last chose, per installation, and open at it.
- Prove it in a gate: open the editor at three sizes, the smallest, the default and a large one, and find the same layout scaled (every control's place as a fraction equal within a pixel, nothing clipped, every text at or above its floor); planted "a part laid out in fixed pixels" seen red. Prove the layers in the `layers` report of `app-proof` (`the-launched-app-proves-the-step`): the window before, with each layer open and after closing it; planted "the shape not applied" and "the size not restored" seen red (KWB-379).

Never do:
- Ship an editor at one fixed size, or one whose aspect drifts when it is resized.
- Open a full-window layer in the panel's window with the panel's shape, or leave the window at the layer's size after it closes.
- Stretch the instrument's face to fill the canvas.
