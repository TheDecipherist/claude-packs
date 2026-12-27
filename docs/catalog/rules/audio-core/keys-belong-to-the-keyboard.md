<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# The computer keyboard plays notes, and nothing else takes it, outside a text field the user opened

`keys-belong-to-the-keyboard`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/keys-belong-to-the-keyboard.md)

A key that does anything else steals a note; the user types a value only in a field they opened.

Always do:
- Put the key listener on the top-level window and return true for every note key (the keys that play), or macOS plays its alert before each note; test that no alert sounds.
- Route arrow browsing through the same listener, returning false for every key that is not a note key and not browsing.
- Open a hosted editor as an overlay, never a window, so the keyboard stays live.

Never do:
- Let a control take a plain key outside a text field the user opened.
