<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# CI builds and tests every language the repo ships, with pinned tools and stated permissions

`ci-covers-what-ships`, a rule of the `ci` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/ci/rules/ci-covers-what-ships.md)

Always do:
- Run a build and the tests for every language in the repo, and build the images.
- Pin actions and tools to a version.
- State `permissions:` at the top of each workflow, as narrow as it needs.

Never do:
- Use `version: latest` for a tool.
- Treat a language CI never runs as tested.

## Check
`ci-tools-pinned`, `ci-permissions-stated`.
