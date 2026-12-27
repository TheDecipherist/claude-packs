<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# disassembler-in-the-library

`disassembler-in-the-library`, a lesson check of the `reverse-engineering` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/reverse-engineering/checks/disassembler-in-the-library.json)

A disassembler serves every machine with its processor: it is written once, in the reference library's toolchain shelf, never inside one project.

The rule it holds: [house-tools-live-in-the-library](../../rules/reverse-engineering/house-tools-live-in-the-library.md).

It reads `**/tools/**/*.py`, `**/tools/**/*.go`, `**/tools/**/*.c`, `**/tools/**/*.cpp`, `**/tools/**/*.mjs`, `**/tools/**/*.ts`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
(?:^|\n)\s*(?:#|//|/\*|"""|\*)[^\n]*\b(?:disassembler|disassembles)\b
```

## Refused

```
# dis6809.py: a 6809 disassembler for this unit
```

## Passes

```
# extract.py: pulls the DSP program out of the image
```
