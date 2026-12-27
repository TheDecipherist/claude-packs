<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# editor-frame-bench

`editor-frame-bench`, a skill of the `audio-core` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/audio-core/skills/editor-frame-bench/SKILL.md)

> Use when an editor feels slow, a load or a control lags, a change touches drawing, timers or what a write or a load updates, or before calling a drawn page finished.

An editor drawn with the toolkit can feel slow while the GPU idles: the cost is the work before drawing (components repainted that did not change, curves recomputed on every knob step, paths rebuilt every frame). Measure it, then fix what the numbers point at (`editor-paints-what-changed`), then measure again.

Always do:
1. Name the renderer the editor's window uses: on Windows `ComponentPeer::getCurrentRenderingEngine()` and its name from `getAvailableRenderingEngines()` (JUCE 8 and later make Direct2D the default, GDI under Wine), on a Mac CoreGraphics, or OpenGL if a context is attached. Write it beside every number.
2. Build a bench that runs the real editor off screen, through the project's quiet test runner (`test-quietly`), never on the user's desktop. For each page, at the opening size:
   - **idle:** no input for two seconds. Count paints and timer ticks; time each.
   - **dragging:** one knob dragged through its range over two seconds, by its own input path.
   - **sounding:** a note held, so every live meter and screen moves.
   - **editing:** one control written through its own input, then another that greys others out. Time the whole message-thread work from the write until it settles (listeners, greyed-out checks, layout, paint), and count the controls it updated against the controls that read the written value (KWB-433).
   - **loading:** a patch or preset loaded, the next one by its own step control. Time it until it settles, and count the page layouts against the pages.
   Time each `paint()` of each component, each timer or vblank callback and each listener callback with a steady clock, on the message thread.
3. Report, per page and case: the paints per second, the components repainted per frame, and the paint time and the callback time at p50 and p99. Give the slowest components by name. A counter that did not run is "invalid", never 0.
4. Hold the budget, as a house proposal until the project's work order sets its own:
   - idle: no component repaints when nothing moved;
   - dragging: a frame's paint at p99 within 4 ms at the opening size, and a callback within 2 ms;
   - sounding: only the moving meters and screens repaint, each frame's paint at p99 within 4 ms;
   - editing: one write within 8 ms at p99, and no more controls updated than read the value;
   - loading: one load within 100 ms at p99, and each page laid out once.
5. Plant a fault (repaint every component every tick; update every control on every write and lay a page out per control on a load: `update-all`) and show the bench turn red, then remove it. A bench that cannot fail proves nothing.
6. Write the numbers to the project's evidence, before and after each change to drawing, as `frame-time.txt` with the renderer, the machine and the page size.
7. Turn the budget into a test the gate runs, so a later change that repaints everything again fails.
8. Write the idle, editing and loading numbers into each look report's `frame` rows, and `update-all` seen red into `frame_plants` (the form is in look-gate's `lib/look-frame.mts`): `look-gate` refuses a passing report without them.

Never do:
- Judge speed by eye, by "feels fine", or by an average frame rate.
- Reach for a heavier renderer (an OpenGL context, a GPU canvas) before the needless work is gone and the bench still says over budget.
- Measure on a debug build and report it as the editor's speed: say which build.
