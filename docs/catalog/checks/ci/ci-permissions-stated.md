<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ci-permissions-stated

`ci-permissions-stated`, a lesson check of the `ci` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ci/checks/ci-permissions-stated.json)

With no permissions block a workflow gets the repository default, which can write.

The rule it holds: [ci-covers-what-ships](../../rules/ci/ci-covers-what-ships.md).

It reads `.github/workflows/*.yml`, `.github/workflows/*.yaml`.

## The pattern

Flags `m`, mode `needs`.

```
^on:
```

## Refused

```
on: push
jobs:
  test:
    runs-on: ubuntu-latest
```

## Passes

```
on: push
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
```
