## Added

- audio-core: `design/time.json`, the time destinations manifest every audio project keeps (each timed parameter and block: rhythm or timbre, host then internal then MIDI, divisions, default, probe); `init` writes it and its first probe into a new project and `doctor` fails an audio project without them (KWB-625).
- audio-core: the tool `sync-probe`: the project renders a case, the kit judges it in audio at the clock's absolute beats (90, 120, 140 BPM, a tempo change with no click, a transport jump, internal, MIDI clock, a planted dead clock) (KWB-625).

## Fixed

- audio-core: sync was rules without enforcement, and is now built in and gated: `time-law` refuses a timed part with no row or a rhythm block off the one clock, `time-gate` refuses a landing or a release without a passing probe for every rhythm row; both are on by default. An existing project: write `design/time.json` (a row for every timed parameter and block), name its renderer under "render", run `sync-probe.mjs --all`, commit the reports, and put each rhythm block on `core::CoreHost` (KWB-625).
