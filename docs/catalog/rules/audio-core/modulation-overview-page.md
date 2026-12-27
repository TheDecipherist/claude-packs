<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every synth has a modulation page in settings that shows every route

`modulation-overview-page`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/modulation-overview-page.md)

A modulation page is the easiest way to get a proper overview, and drag and drop is the easiest way to make a route: a synth gets both.

Always do:
- Give every synth a modulation overview page in settings that lists every route: source, destination, depth and any second source.
- Keep it in step with the knobs: a route made by drag and drop shows there, and one removed there is removed on the knob (`control-reaches-every-surface`).
- Keep drag and drop from a source onto a knob as well (`modulation-by-drag-and-drop`).
- Read an empty second source as unity, not zero; patching the same source and destination twice edits the route instead of stacking one; test that a fresh route is audible.

Never do:
- Ship the page without drag and drop, or drag and drop without the page.
