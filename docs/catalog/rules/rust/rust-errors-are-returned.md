<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# An error is returned; a panic states why it cannot happen

`rust-errors-are-returned`, a rule of the `rust` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/rust/rules/rust-errors-are-returned.md)

Always do:
- Return `Result` from anything that can fail, and pass it up with `?`.
- Give a library its own error type, by hand or with `thiserror`, so a caller can match on it.
- In an application, use `anyhow` with `.context(...)` saying what was being attempted.
- Write `.expect("why this cannot fail")` for a true invariant. The message is the proof.

Never do:
- `.unwrap()` in library code. Tests, `main.rs` and `src/bin/` may.
- Return `Result<T, String>` or `Box<dyn Error>` from a public function.
- Drop a `Result` with `let _ =` on a state change.

## Check
`rust-unwrap-in-library`, `rust-string-as-error`.
