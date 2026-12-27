<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-secret-in-image

`no-secret-in-image`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/no-secret-in-image.json)

ENV/ARG values live in image layers and show in `docker history`. Build secrets use RUN --mount=type=secret; runtime secrets are injected at run time.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

## The pattern

Flags `mi`.

```
^\s*(ENV|ARG)\s+\w*(SECRET|PASSWORD|PASSWD|TOKEN|API_KEY|APIKEY|PRIVATE_KEY|MONGODB_URI|DATABASE_URL)\w*\s*=?\s*\S
```

## Refused

```
ENV MONGODB_URI=mongodb+srv://x
ARG NPM_TOKEN
```

## Passes

```
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci
ENV NODE_ENV=production
```
