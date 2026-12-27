<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-drawn-in-code

`ui-drawn-in-code`, a lesson check of the `synth-creator` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/synth-creator/checks/ui-drawn-in-code.json)

Nothing is pre-rendered: the UI is drawn in code, so it scales to any size and a control changes in one place. No images, sprites or embedded assets. A project that draws art it reads at run time (its own firmware's bitmaps) names that source in .claude/layout.json guards.instrument.artwork; its drawImage calls then pass, and a shipped asset (ImageCache, BinaryData) never does.

The rule it holds: [ui-drawn-in-code](../../rules/synth-creator/ui-drawn-in-code.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/tests/**`, `**/test/**`, `**/probes/**`, `**/build/**`, `**/_deps/**`, `**/JUCE/**`.

## The pattern

Flags ``.

```
\bdrawImage(?:At|Within|Transformed)?\s*\(|\bImageCache::|\bBinaryData::|\bImageFileFormat::
```

## Refused

```
g.drawImageAt (ImageCache::getFromMemory (BinaryData::knob_png, BinaryData::knob_pngSize), 0, 0);
```

## Passes

```
g.fillEllipse (bounds.reduced (2.0f));
```
