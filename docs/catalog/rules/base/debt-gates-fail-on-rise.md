<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A count-of-debts gate keeps a floor, fails only on a rise, names its exemptions

`debt-gates-fail-on-rise`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/debt-gates-fail-on-rise.md)

A count that must be zero today blocks all work; a count with no floor drifts up unseen. The floor makes the debt visible and stops it growing.

Always do:
- Keep the floor in a checked-in baseline file; the gate fails when the count is above it.
- Lower the floor with a `--bless` run that writes a diff someone reads. See the gate red once by setting the floor one below the count.
- List each exemption by name with its reason, and hold the bar at zero for everything not on the list.
- Give every exclusion and every skipped test the condition that ends it.

Never do:
- Raise the floor to get a gate green: fix the debt or name the exemption.
- Leave an exclusion or a skip with no end condition.
