<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# tests-run-in-a-temp-folder

`tests-run-in-a-temp-folder`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/tests-run-in-a-temp-folder.json)

A test target whose run environment names a path under the user's home reads and may write the user's own files, so it passes or fails by what this user has done in the app. Give the test copies in a fresh temporary folder, made by the test harness's one helper, and name that folder in place of the user's paths before the code under test starts.

The rule it holds: [tests-never-touch-user-files](../../rules/base/tests-never-touch-user-files.md).

It reads `**/CMakeLists.txt`, `**/*.cmake`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/node_modules/**`.

## The pattern

Flags `m`.

```
^[^#\n]*(?:\bENVIRONMENT(?:_MODIFICATION)?\b|-E\s+env\b)[^#\n]*(?:/Users/|/home/|\$ENV\{(?:HOME|USERPROFILE)\}|"~/|=~/|[A-Za-z]:[/\\]Users[/\\])
```

## Refused

```
set_tests_properties (gate PROPERTIES ENVIRONMENT "APP_BANK=/Users/someone/Documents/app/bank.dat")
```

## Passes

```
set_tests_properties (gate PROPERTIES ENVIRONMENT "APP_BANK=${CMAKE_CURRENT_BINARY_DIR}/sandbox/bank.dat")
```
