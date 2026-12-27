<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A test imports the code it proves

`tests-can-fail`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/tests-can-fail.md)

Always do:
- Import the real module under test, and call it.
- See a new test fail with the code broken.

Never do:
- Copy the code into the test, or test a hand-made copy of the behaviour.

## Check
`test-imports-the-source`.
