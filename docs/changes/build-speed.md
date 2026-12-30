## Added

- cpp pack: the rule `cpp-generators-declare-their-inputs` and the tool `build-idle`, which judges a built Ninja folder: every generator has `restat` and declares its script and imports, a build with nothing changed does nothing, one touched file is one compile (KWB-616).

## Fixed

- synth-creator pack, `buildq`: a build of a project with `CONFIGURE_DEPENDS` globs is sized (the glob check runs first), links are not counted, and a build with no work starts at once and takes no cores (KWB-615).
- `clean`: each tracked content is read once, only worktrees with something to clear are judged, it says what it is reading, stops at 60 s with nothing deleted, and one run at a time (KWB-617).
- global `version-pin-guard`: a copy of a dependency file into a git-ignored folder pins nothing (KWB-618).
