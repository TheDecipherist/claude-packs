<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# keep-werror

`keep-werror`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/keep-werror.json)

Warnings stay errors on our own targets; removing -Werror lets real bugs through as warnings.

The rule it holds: [build-flags-safe](../../rules/audio-core/build-flags-safe.md).

## The pattern

Flags ``, mode `require`.

```
-Werror\b
```

## Refused

```
target_compile_options(Synth PRIVATE -Wall -Wextra)
```

## Passes

```
target_compile_options(Synth PRIVATE -Wall -Wextra -Wpedantic -Werror)
```
