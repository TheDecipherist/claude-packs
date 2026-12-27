<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# world-no-libm

`world-no-libm`, a lesson check of the `stellix` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/stellix/checks/world-no-libm.json)

libm sin/cos/exp/pow differ in the last bits between Apple, MSVC and glibc; the world must replay bit-identically on Mac and Windows. Use the house world-math functions.

The rule it holds: [world-fp-determinism](../../rules/stellix/world-fp-determinism.md).

, leaving out `@world_math`.

## The pattern

Flags ``.

```
\bstd::(sin|cos|tan|asin|acos|atan2?|exp2?|expm1|log(2|10|1p)?|pow|sinh|cosh|tanh|hypot|cbrt)\s*\(|(?<![\w:.>])(sinf?|cosf?|tanf?|atan2f?|expf?|logf?|powf?)\s*\(
```

## Refused

```
const double a = std::sin (phase) * radius;
```

## Passes

```
const double a = wm::sin (phase) * radius;
```
