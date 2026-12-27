<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A finding is withdrawn in place, with the same evidence a claim needs

`findings-are-withdrawn-in-place`, a rule of the `reverse-engineering` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/reverse-engineering/rules/findings-are-withdrawn-in-place.md)

Always do:
- Mark a withdrawn finding where it stands, with what overturned it.
- Hold a withdrawal to the bar of a claim: run the mapping over the whole table, and every source again.
- Treat a flat distribution as a sign the decode is wrong.
- Follow a withdrawal to everything built on it: code that still includes the table, and other repos' copies of the finding.
- Put a correction into the extraction tool as an assertion that names the old reading, so it cannot quietly reverse.
- Keep a sound the user likes when the finding under it is withdrawn, tagged `[EAR]` as ours, and offer both in one flat list; remove it only after a listen and the user's word.
- Mark a guess about a cause a guess, in the words "guess" or "not checked", where it is first stated, in a report to the user as in a note. A guess in a report that reads as a finding is read as one.
- When a statement is overturned, say so first in the next report, in the same words as the claim and beside it ("I said HOLD was fixed; it is not"), with what overturned it. The correction goes at the top, never into a "still open" list, where it reads as a new item and the earlier claim stands.

Never do:
- Delete a wrong finding: the next reader will make the same mistake.
- Withdraw on two rows.
- Leave an overturned claim standing in the report that made it, or correct it only in a list of what is open.
- Retract a finding on a comment, a variable name or "it seemed fine": none of them is evidence. State what disagreed and how it was checked.
