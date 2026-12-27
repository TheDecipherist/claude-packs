<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rust-unwrap-in-library

`rust-unwrap-in-library`, a lesson check of the `rust` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/rust/checks/rust-unwrap-in-library.json)

A failure the caller could handle becomes a panic with no reason. Return it with `?`, or say why it cannot happen with `.expect("...")`.

The rule it holds: [rust-errors-are-returned](../../rules/rust/rust-errors-are-returned.md).

It reads `**/*.rs`, leaving out `**/tests/**`, `**/test/**`, `**/benches/**`, `**/examples/**`, `**/fixtures/**`, `**/test_data/**`, `**/testdata/**`, `**/fuzz/**`, `**/xtask/**`, `**/target/**`, `**/vendor/**`, `**/build.rs`, `**/tests.rs`, `**/test.rs`, `**/*_test.rs`, `**/*_tests.rs`, `**/test_*.rs`, `**/main.rs`, `**/bin/**`.

## The pattern

Flags ``.

```
(?<!\.lock\(\)|\.read\(\)|\.write\(\))\.unwrap\(\)
```

## Refused

```
let n = text.parse::<u32>().unwrap();
```

## Passes

```
let n = text.parse::<u32>()?;
```
