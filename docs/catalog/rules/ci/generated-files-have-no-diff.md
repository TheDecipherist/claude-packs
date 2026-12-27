<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Regenerating a generated file gives no diff

`generated-files-have-no-diff`, a rule of the `ci` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/ci/rules/generated-files-have-no-diff.md)

Always do:
- Regenerate generated headers and tables in CI, and fail on `git diff --exit-code`.

Never do:
- Trust a generated file nobody regenerates: modes once stayed clamped for weeks, with everything green.
