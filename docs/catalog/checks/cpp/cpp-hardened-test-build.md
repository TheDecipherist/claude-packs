<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-hardened-test-build

`cpp-hardened-test-build`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-hardened-test-build.json)

Standard library hardening turns an out-of-range index into a stop instead of silent memory access. A test build should have it.

The rule it holds: [cpp-absent-and-failed-are-types](../../rules/cpp/cpp-absent-and-failed-are-types.md).

It reads `**/CMakePresets.json`.

## The pattern

Flags ``, mode `needs`.

```
"CMAKE_CXX_FLAGS"\s*:
```

## Refused

```
{"CMAKE_CXX_FLAGS": "-O2"}
```

## Passes

```
{"CMAKE_CXX_FLAGS": "-D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_FAST"}
```
