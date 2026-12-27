<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-no-float-loop-counter

`cpp-no-float-loop-counter`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-no-float-loop-counter.json)

A float counter drifts, so the trip count depends on accumulated rounding. Count integers and compute the value.

The rule it holds: [cpp-numbers-and-casts](../../rules/cpp/cpp-numbers-and-casts.md).

, leaving out `**/build/**`.

## The pattern

Flags ``.

```
\bfor\s*\(\s*(?:const\s+)?(?:float|double)\s+\w+\s*=[^;\n]*;[^;\n]*;\s*\w+\s*(?:\+=|-=|\*=|/=|\+\+|--)
```

## Refused

```
for (float mag = lo; mag <= hi + 1e-4f; mag += 0.06f) {
```

## Passes

```
for (int k = 0; k < steps; k++) { const float mag = lo + float (k) * step; }
for (float v : values) total += v;
```
