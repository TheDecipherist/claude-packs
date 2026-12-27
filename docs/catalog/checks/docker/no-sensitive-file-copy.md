<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-sensitive-file-copy

`no-sensitive-file-copy`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/no-sensitive-file-copy.json)

COPY of .env, .npmrc, keys or credentials bakes the secret into a layer. Exclude them in .dockerignore and mount at build (--mount=type=secret) or run time.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

## The pattern

Flags `m`.

```
^\s*(?:COPY|ADD)\s+[^\n]*(?:\.env\b|\.npmrc\b|\.pem\b|\.key\b|id_rsa|id_ed25519|id_ecdsa|\bcredentials\b|\.aws/|\.ssh/)
```

## Refused

```
COPY .env .npmrc ./
```

## Passes

```
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci
```
