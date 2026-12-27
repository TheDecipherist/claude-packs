<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# One owner holds the notes: exclusion between note sources lives in the state

`one-owner-of-the-notes`, a rule of the `instrument-shell` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/instrument-shell/rules/one-owner-of-the-notes.md)

When the keyboard, MIDI, an arpeggiator and a sequencer can all play, and each decides for itself whether to yield, they sound together or cut one another off.

Always do:
- Keep one note owner in the shared state, naming which source may play now.
- Make every source ask that state, and release its held notes when it loses the claim.

Never do:
- Let each source check the others in its own code.
- Hand a source the notes with another still sounding.
