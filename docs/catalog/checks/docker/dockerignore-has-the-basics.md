<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# dockerignore-has-the-basics

`dockerignore-has-the-basics`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/dockerignore-has-the-basics.json)

Without node_modules, .git, .env and dist in .dockerignore the build context is huge and the host's node_modules, secrets and stale builds land in the image.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

It reads `**/.dockerignore`.

## The pattern

Flags `m`, mode `needs`.

```
[\s\S]
```

## Refused

```
node_modules
```

## Passes

```
node_modules
.git
.env*
dist
coverage
.claude
```
