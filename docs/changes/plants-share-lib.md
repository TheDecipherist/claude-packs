## Added

- cpp: the rule `cpp-a-plant-compiles-only-its-file`: a test plant compiles only the file its fault lives in and links the rest from one shared OBJECT library, the framework is one static library, and the shipped product keeps its own compile (KWB-591).
- cpp: `build-preflight/build-speed-and-size.md`, the record of the build measures, the targets a project is held to, how to measure each, and what to do when one is missed (KWB-591).

## Changed

- cpp: the size watch also speaks under its total limit: a source compiled by more than 8 targets, or a build folder over 10 GB (`guards.disk.folderGb`), and it names the record. `kit.mjs clean` names them too (KWB-591).
- cpp, skill `build-preflight`: one more step, count the targets that compile the app's main source (KWB-591).
