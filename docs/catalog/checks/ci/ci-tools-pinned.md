<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ci-tools-pinned

`ci-tools-pinned`, a lesson check of the `ci` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ci/checks/ci-tools-pinned.json)

A floating tool version changes the build under you, and the Dockerfile that pins it no longer matches.

The rule it holds: [ci-covers-what-ships](../../rules/ci/ci-covers-what-ships.md).

It reads `.github/workflows/*.yml`, `.github/workflows/*.yaml`.

## The pattern

Flags `m`.

```
^\s*(?:version|node-version|python-version|go-version):\s*['\"]?latest\b
```

## Refused

```
      - uses: pnpm/action-setup@v4
        with:
          version: latest
```

## Passes

```
      - uses: pnpm/action-setup@v4
        with:
          version: 9.15.0
```
