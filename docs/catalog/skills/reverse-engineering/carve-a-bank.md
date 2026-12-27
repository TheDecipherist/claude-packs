<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# carve-a-bank

`carve-a-bank`, a skill of the `reverse-engineering` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/reverse-engineering/skills/carve-a-bank/SKILL.md)

> Use when factory banks are to be cut out of a flash or ROM image whose record layout is known or guessed, before any bank count is stated.

A bank is a run of valid records, not a pair of offsets. The count of banks is a fact to settle from the manual before the image is cut.

Always do:
1. Settle the bank counts from the manual first: banks A and B may hold copies of C and D.
2. Carve by record validity: every byte in the layout's range (under 128 for a 7-bit, sysex-derived record; an 8-bit flash record uses the full byte) and the name at a fixed offset, and keep the run's start, length and the records it holds.
3. Check the first carved name against an independent reader, such as the emulator's default patch.
4. Suspect any reading that needs a skipped slot, and recheck the stride.

Never do:
- Carve at offsets fitted to two records.
- State a bank count the manual does not support.
