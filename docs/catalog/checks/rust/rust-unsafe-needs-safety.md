<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rust-unsafe-needs-safety

`rust-unsafe-needs-safety`, a lesson check of the `rust` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/rust/checks/rust-unsafe-needs-safety.json)

An unsafe block with no stated reason cannot be reviewed.

The rule it holds: [rust-unsafe-is-proved](../../rules/rust/rust-unsafe-is-proved.md).

It reads `**/*.rs`, leaving out `**/tests/**`, `**/test/**`, `**/benches/**`, `**/examples/**`, `**/fixtures/**`, `**/test_data/**`, `**/testdata/**`, `**/fuzz/**`, `**/xtask/**`, `**/target/**`, `**/vendor/**`, `**/build.rs`, `**/tests.rs`, `**/test.rs`, `**/*_test.rs`, `**/*_tests.rs`, `**/test_*.rs`.

## The pattern

Flags `m`.

```
^(?<!(?:^|\n)[ \t]*//[^\n]*[Ss][Aa][Ff][Ee][Tt][Yy][^\n]*\n(?:[ \t]*//[^\n]*\n)*)(?![ \t]*//)(?![^\n]*//[^\n]*SAFETY)[^\n]*\bunsafe\s*\{
```

## Refused

```
fn f(p: *const u8) -> u8 {
    unsafe { *p }
}
```

## Passes

```
fn f(p: *const u8) -> u8 {
    // SAFETY: the caller passes a live pointer, checked in new().
    unsafe { *p }
}
```
