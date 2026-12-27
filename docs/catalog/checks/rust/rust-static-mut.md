<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rust-static-mut

`rust-static-mut`, a lesson check of the `rust` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/rust/checks/rust-static-mut.json)

A static mut is a data race the compiler stopped checking. An extern declaration has no initializer and is left alone.

The rule it holds: [rust-unsafe-is-proved](../../rules/rust/rust-unsafe-is-proved.md).

It reads `**/*.rs`, leaving out `**/tests/**`, `**/test/**`, `**/benches/**`, `**/examples/**`, `**/fixtures/**`, `**/test_data/**`, `**/testdata/**`, `**/fuzz/**`, `**/xtask/**`, `**/target/**`, `**/vendor/**`, `**/build.rs`, `**/tests.rs`, `**/test.rs`, `**/*_test.rs`, `**/*_tests.rs`, `**/test_*.rs`.

## The pattern

Flags ``.

```
(?<!')\bstatic\s+mut\s+\w+\s*:[^;=]*=
```

## Refused

```
static mut COUNT: u32 = 0;
```

## Passes

```
static COUNT: AtomicU32 = AtomicU32::new(0);
```
