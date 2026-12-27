<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-no-using-namespace-in-header

`cpp-no-using-namespace-in-header`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-no-using-namespace-in-header.json)

A using directive in a header changes name lookup in every file that includes it.

The rule it holds: [cpp-headers-declare](../../rules/cpp/cpp-headers-declare.md).

It reads `**/*.h`, `**/*.hh`, `**/*.hpp`, leaving out `**/build/**`.

## The pattern

Flags `m`.

```
^using[ \t]+namespace\b
```

## Refused

```
using namespace app;
```

## Passes

```
namespace e = app::engines;
void f() {
    using namespace detail;
}
```
