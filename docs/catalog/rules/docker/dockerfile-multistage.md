<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# The image is built in stages: dependencies and build, then a small runtime with production modules only

`dockerfile-multistage`, a rule of the `docker` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/docker/rules/dockerfile-multistage.md)

Always do:
- Build in a first stage (install, compile), and copy only the output and production dependencies into a slim final stage that runs as a non-root user.
- Pin the base images by version, and copy the lockfile before the source so the dependency layer caches.

Never do:
- Ship dev dependencies, the source tree, `.env` or the build tools in the final image.
