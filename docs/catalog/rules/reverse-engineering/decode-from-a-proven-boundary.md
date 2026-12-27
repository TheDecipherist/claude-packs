<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A listing counts only from an address a vector or a call target reached

`decode-from-a-proven-boundary`, a rule of the `reverse-engineering` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/reverse-engineering/rules/decode-from-a-proven-boundary.md)

A linear sweep from an address picked by hand desyncs without an error: the listing reads as code and is fiction after the first misread length.

Always do:
- Start a listing at an address a vector, a reset entry or a call target reaches, and follow from there.
- With no proven boundary, count instruction encodings instead of decoding: a count carries no desync.
- Read a conditional by what the code intends, and check each branch target against the raw bytes.
- Suspect swapped operands when a result is always zero or constant.
- Trust a counted pattern only when an independent fact pins one member of it.

Never do:
- Disassemble from an address you picked and call the result a finding.
- Read a branch's meaning off the mnemonic alone.
