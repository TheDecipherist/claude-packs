<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rust-if-chain-is-a-match

`rust-if-chain-is-a-match`, a lesson check of the `rust` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/rust/checks/rust-if-chain-is-a-match.json)

Three branches on one value are a match, which the compiler can hold to every case. A comparison a pattern cannot express is left alone.

The rule it holds: [repeats-become-templates](../../rules/base/repeats-become-templates.md).

It reads `**/*.rs`, leaving out `**/tests/**`, `**/test/**`, `**/benches/**`, `**/examples/**`, `**/fixtures/**`, `**/test_data/**`, `**/testdata/**`, `**/fuzz/**`, `**/xtask/**`, `**/target/**`, `**/vendor/**`, `**/build.rs`, `**/tests.rs`, `**/test.rs`, `**/*_test.rs`, `**/*_tests.rs`, `**/test_*.rs`.

## The pattern

Flags ``.

```
\bif\s+([\w.]+)\s*==\s*(?:[A-Z]\w*::[A-Z]\w*|"\s*"|-?\d[\w.]*)\s*\{(?:[^{}]|\{[^{}]*\})*\}\s*else\s+if\s+\1\s*==\s*(?:[A-Z]\w*::[A-Z]\w*|"\s*"|-?\d[\w.]*)\s*\{(?:[^{}]|\{[^{}]*\})*\}\s*else\s+if\s+\1\s*==\s*(?:[A-Z]\w*::[A-Z]\w*|"\s*"|-?\d[\w.]*)\s*\{
```

## Refused

```
if kind == Kind::A {
    1
} else if kind == Kind::B {
    2
} else if kind == Kind::C {
    3
}
```

## Passes

```
match kind {
    Kind::A => 1,
    Kind::B => 2,
    Kind::C => 3,
    _ => 0,
}
```
