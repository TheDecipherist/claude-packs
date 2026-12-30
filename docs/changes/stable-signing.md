## Added

- audio-core: the rule `builds-are-signed-stably`, `.claude/tools/make-dev-signing.sh` (the user makes one signing identity per machine) and `.claude/tools/sign-dev.cmake` (signs each built bundle with it), so macOS keeps its permission answers across builds [KWB-602]
- The project's CLAUDE.md block carries a pack's `notes` lines; audio-core's says builds are signed with one stable local identity [KWB-602]
