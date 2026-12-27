<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-numbers-pi

`cpp-numbers-pi`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-numbers-pi.json)

A constant typed by hand comes in several spellings and precisions. std::numbers has them.

The rule it holds: [cpp-numbers-and-casts](../../rules/cpp/cpp-numbers-and-casts.md).

, leaving out `**/build/**`.

## The pattern

Flags ``.

```
(?<![\w.])(?:3\.14159\d*|6\.2831\d*|1\.5707\d*|0\.70710\d*|1\.41421\d*|2\.71828\d*|0\.69314\d*)(?:[fFlL])?\b
```

## Refused

```
const float tau = 2.0f * 3.14159265f;
```

## Passes

```
const float tau = 2.0f * std::numbers::pi_v<float>;
```
