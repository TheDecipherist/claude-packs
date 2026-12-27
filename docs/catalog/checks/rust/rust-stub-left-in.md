<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rust-stub-left-in

`rust-stub-left-in`, a lesson check of the `rust` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/rust/checks/rust-stub-left-in.json)

A stub or a debug print compiles, so it ships. `unimplemented!` stays allowed: it is a decision, not a leftover.

The rule it holds: [rust-lints-are-the-gate](../../rules/rust/rust-lints-are-the-gate.md).

It reads `**/*.rs`, leaving out `**/tests/**`, `**/test/**`, `**/benches/**`, `**/examples/**`, `**/fixtures/**`, `**/test_data/**`, `**/testdata/**`, `**/fuzz/**`, `**/xtask/**`, `**/target/**`, `**/vendor/**`, `**/build.rs`, `**/tests.rs`, `**/test.rs`, `**/*_test.rs`, `**/*_tests.rs`, `**/test_*.rs`.

## The pattern

Flags ``.

```
\b(?:todo|dbg)!\s*[(\[{]
```

## Refused

```
fn load() -> Config { todo!() }
```

## Passes

```
fn load() -> Result<Config> { read_config() }
```
