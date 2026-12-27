<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A parameter is named for the host as its design names it

`host-parameter-names`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/host-parameter-names.md)

The host shows these names in its automation list; a user finds a parameter by them.

Always do:
- On a rebuild, name each parameter as the machine's own display does (its edit-page strings).
- On our own design, name it `Column . Section . Name`.

Never do:
- Mix the two forms in one unit, except that a rebuild's own extra controls on our edit layer take the second form beside the machine's strings.
