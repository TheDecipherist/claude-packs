<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# reset-before-apply

`reset-before-apply`, a lesson check of the `sound-design` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/sound-design/checks/reset-before-apply.json)

A patch applied over what the last one left carries state the machine would have cleared.

The rule it holds: [reset-before-apply](../../rules/sound-design/reset-before-apply.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`, `**/tests/**`, `**/test/**`, `**/probes/**`, `**/gates/**`, `**/*_test.*`, `**/*.test.*`.

## The pattern

Flags `i`.

```
\b(?:(?:apply|load|recall)(?:Patch|Program|Preset)|setPatch|setProgram|setPreset)\s*\([^)]*\)\s*(?:const\s*)?(?:override\s*)?\{(?!(?:[^{}]|\{[^{}]*\})*?(?:\{[^{}]*)?\breset\w*\s*\()
```

## Refused

```
void Voice::applyPatch(const Patch& p) {
    if (p.legato) { glide = p.glide; }
    cutoff = p.cutoff;
}
```

## Passes

```
void Voice::applyPatch(const Patch& p) {
    if (p.legato) { glide = p.glide; }
    resetState();
    cutoff = p.cutoff;
}
void Proc::setCurrentProgram(int i) {
    index = i;
}
void Proc::setPresetName(const String& n) {
    name = n;
}
void Proc::loadPresetList() {
    list.clear();
}
```
