## Fixed
- base: `kit.mjs clean`, `worktree prune-builds` and the delete guard of `inside-the-project` keep a test's input cache: a folder under build/ that a tracked test or tool reads (by its path, its parent, its name as a path part or a pattern), each reported with its size and the file that reads it (KWB-598).
- base: `clean --apply` takes nothing in a folder holding committed evidence (KWB-598).

## Added
- base: `guards.disk.keep` in layout.json lists paths no cleanup takes, for what a scan of tests and tools cannot see (KWB-598).
