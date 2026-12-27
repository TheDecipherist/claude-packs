<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Zod 4 schemas live only in the schemas folder, written once and imported everywhere

`zod-4-schemas`, a rule of the `zod` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/zod/rules/zod-4-schemas.md)

Always do:
- Write every request, response, record and form shape as a Zod 4 schema in the schemas folder, exported, and take its type with `z.infer`.
- Give the API's routes these schemas (a Zod type provider), and the web app the same ones for its forms.

Never do:
- Write `z.object` anywhere else (`schemas-only` refuses it), or a second shape of the same thing.
- Use Zod 3 for new code.
