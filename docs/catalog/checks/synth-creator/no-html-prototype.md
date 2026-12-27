<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-html-prototype

`no-html-prototype`, a lesson check of the `synth-creator` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/synth-creator/checks/no-html-prototype.json)

Tried on three house projects and dropped each time. An HTML page compiles in a second, which is the whole appeal, but it is a second design: the page and the C++ panel each become a source of truth, nothing holds one to the other, and they drift; every change is made twice or in the wrong place, and the build matches whichever design it read last. The reference picture is the design. It is measured into numbers once (`analyse-reference-look`), the panel is one table drawn in code from those numbers (`ui-drawn-in-code`, `no-shipped-images`), and the look gate compares the rendered panel to the picture element by element, depth rows included. One picture, one table, one gate. A page in the middle is a copy the shape law would refuse anywhere else, and it is the one copy of the design no hook reaches: not an image, not C++.

The rule it holds: [ui-drawn-in-code](../../rules/synth-creator/ui-drawn-in-code.md).

It reads `**/*.html`, `**/*.htm`, leaving out `docs/**`, `**/tests/**`, `**/test/**`, `**/build/**`, `**/_deps/**`, `**/JUCE/**`, `**/third_party/**`, `**/node_modules/**`.

## The pattern

Flags `im`.

```
^[ \t]*(?:<!doctype[ \t]+html\b|<html[\s>])
```

## Refused

```
<!DOCTYPE html>
<html>
<body><div class="knob" id="cutoff"></div></body>
</html>
```

## Passes

```
<div class="note">A fragment the build embeds is not a page.</div>
```
