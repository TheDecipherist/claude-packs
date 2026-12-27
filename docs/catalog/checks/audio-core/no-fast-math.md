<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-fast-math

`no-fast-math`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/no-fast-math.json)

Fast-math and FMA contraction let the compiler assume no NaN/Inf and reorder or fuse operations: isfinite guards vanish and results differ between Mac and Windows.

The rule it holds: [build-flags-safe](../../rules/audio-core/build-flags-safe.md).

It reads `**/CMakeLists.txt`, `**/*.cmake`, `**/CMakePresets.json`, `**/*.xcconfig`.

## The pattern

Flags ``.

```
-ffast-math|-Ofast\b|/fp:fast|/fp:contract|-ffp-contract=(fast|on)|-funsafe-math-optimizations|-ffinite-math-only|-fassociative-math
```

## Refused

```
target_compile_options(Synth PRIVATE -O3 -ffp-contract=fast)
```

## Passes

```
target_compile_options(Synth PRIVATE -O3)
```
