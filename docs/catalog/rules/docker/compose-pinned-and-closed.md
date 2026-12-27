<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Compose: images are pinned, and a database has auth

`compose-pinned-and-closed`, a rule of the `docker` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/docker/rules/compose-pinned-and-closed.md)

Always do:
- Pin every image to a version.
- Start a database with auth on, even on a private network.
- Make a health check test what the service needs.

Never do:
- Use `:latest`, or a major tag alone.
- Write a health route that always says ok.

## Check
`compose-image-pinned`, `compose-db-needs-auth`, `health-checks-nothing`.
