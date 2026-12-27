<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Keys are matched by hash, and a stored document is built from named fields

`keys-hashed-input-picked`, a rule of the `mongo` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/mongo/rules/keys-hashed-input-picked.md)

Always do:
- Look up API keys and tokens by their hash.
- Build a stored document from the fields you name.
- Make a filter sanitiser throw on what it cannot pass: one that drops a condition widens the query.
- Put a limit on every list read.

Never do:
- Spread a request object into a write.

## Check
`key-lookup-is-hashed`, `no-input-spread-into-write`.
