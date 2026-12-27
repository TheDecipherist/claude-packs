<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A name that several units share is prefixed with its unit

`cpp-names-are-unique-in-the-tree`, a rule of the `cpp` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/cpp/rules/cpp-names-are-unique-in-the-tree.md)

Two units in one build tree that share a test, target or resource name collide: a CTest property lookup finds the other unit's test, a shared resource name is overwritten, and both pass.

Always do:
- Prefix every test, target, resource and output name with its unit's name.
- Give each test its own working directory.
- Refuse a duplicate test or target name across the tree, in the configure step.

Never do:
- Name a test, target or output with a bare word another unit could also use.
