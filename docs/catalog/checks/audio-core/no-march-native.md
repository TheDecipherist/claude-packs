<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-march-native

`no-march-native`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/no-march-native.json)

-march=native/-mcpu=native tunes for the build machine; the shipped plugin can crash with illegal instructions on users' CPUs.

The rule it holds: [per-sample-code-inlinable](../../rules/audio-core/per-sample-code-inlinable.md).

It reads `**/CMakeLists.txt`, `**/*.cmake`, `**/CMakePresets.json`, `**/*.xcconfig`.

## The pattern

Flags ``.

```
-m(arch|cpu|tune)=native
```

## Refused

```
target_compile_options(Synth PRIVATE -O3 -march=native)
```

## Passes

```
target_compile_options(Synth PRIVATE -O3)
```
