<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A project builds on every platform it claims, from a fresh clone

`cpp-builds-everywhere`, a rule of the `cpp` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/cpp/rules/cpp-builds-everywhere.md)

Always do:
- Make a fresh clone configure with no setup: use a local dependency if it is there, and fetch a pinned version if not.
- Build on each platform you ship for, in CI where you can. A Linux binary proves nothing on Windows.
- Build a console tool as a console app: a GUI target wants `WinMain` on Windows.
- Use fonts that exist everywhere, or ship one.
- Build with `-Wshadow`, which MSVC reports as C4456 anyway.

Never do:
- Commit a `:Zone.Identifier` file: legal on Linux, an invalid path that breaks checkout on Windows.
- Hard-code a path that exists on one machine, with no fallback.
- Rely on a compiler extension.
