<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rust-string-as-error

`rust-string-as-error`, a lesson check of the `rust` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/rust/checks/rust-string-as-error.json)

An error the caller cannot match on can only be printed. A public function returns a type of its own.

The rule it holds: [rust-errors-are-returned](../../rules/rust/rust-errors-are-returned.md).

It reads `**/*.rs`, leaving out `**/tests/**`, `**/test/**`, `**/benches/**`, `**/examples/**`, `**/fixtures/**`, `**/test_data/**`, `**/testdata/**`, `**/fuzz/**`, `**/xtask/**`, `**/target/**`, `**/vendor/**`, `**/build.rs`, `**/tests.rs`, `**/test.rs`, `**/*_test.rs`, `**/*_tests.rs`, `**/test_*.rs`, `**/main.rs`, `**/bin/**`.

## The pattern

Flags ``.

```
\bpub\s+(?:async\s+)?fn\b[^{;]*?->\s*(?:std::result::)?Result<(?:[^<>(),;{]|\([^()]*\)|<(?:[^<>]|<(?:[^<>]|<[^<>]*>)*>)*>)*,\s*(?:String|&\'static\s+str|Box<dyn\s+(?:std::error::)?Error\b[^>]*>)\s*>
```

## Refused

```
pub fn parse(s: &str) -> Result<Port, String> { Err(s.to_string()) }
```

## Passes

```
pub fn parse(s: &str) -> Result<Port, ParseError> { Err(ParseError::Empty) }
```
