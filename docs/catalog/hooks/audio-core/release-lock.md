<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# release-lock

`release-lock`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/release-lock.mts)

Freezes what a saved patch or a DAW song depends on at the first release (ranges, choice order, program numbers); after that only additions pass

The release lock: what a saved patch or a DAW song depends on is frozen at the first release, and only additions pass after it. node release-lock.mjs --release   the release step: write .claude/release.lock.json (every parameter's kind, range, step and skew, each choice list in order, the patch format, the factory bank's program numbers) and the id lock (param-id-lock). Run it before tagging; run it again at each later release to lock the additions. It refuses while the sources hold a change the lock would refuse. node release-lock.mjs --status    exit 1 when a `v*` git tag exists and no release lock was written (run by hand or by a release script; doctor does not run it) (as PostToolUse hook)             exit 2 when a write changes a locked fact: a range, step count or skew, a choice inserted, moved or removed, the patch format, a program's number. Additions pass. Before the release (no lock file) nothing is judged. The parameter ORDER is never locked: JUCE hashes each VST3 ParamID from its string id. node release-lock.mjs --selftest  proves it How the hook knows a release happened: the lock file's presence. The release step writes it, and a `v*` tag is what --status reads to say the step was missed. Settings: .claude/release-lock.config.json { "patchFormat": ["<regex, one group>"], "programs": { "file": "data/factory.csv", "number": 0, "name": 1 } }; the ids are read as param-id-lock reads them. A file is judged in its own checkout: an agent worktree keeps its own lock.

## When it runs

- PostToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
