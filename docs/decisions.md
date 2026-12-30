# Decisions

## Where the gates live, and when they switch on {#gate-placement}

2026-12-30. The gates that stop faults a user finds in the app had shipped and were not running in a synth project set up before them: `update` held each back, and only one line of its output said so.

| Gate | Pack | Why there | On |
|---|---|---|---|
| `coupling-gate`, `crash-gate`, `cpu-gate` | `audio-core` | they judge audio and editor code; every synth and effect installs it, and nothing else has that code | by default |
| `census-first`, `speed-plan-first`, `settings-layer`, `release-lock` | `audio-core` | each is about a plug-in's editor, engine, settings or saved state | by default |
| `app-proof`, `chart-first` | `synth-creator` | they judge the built app of a synth and its map; the configuration installs the pack with every synth | by default |

None moves to `base`: a project with no audio or app has nothing for them to judge. None moves to `reverse-engineering` or `instrument-shell`: a new synth built from no hardware needs them as much.

"By default" (`onByDefault`) means on in new projects and switched on by `update` in existing ones, with a line naming the report each now needs (`needs` in pack.json). Every other new hook or check still never switches on by itself: it is held back, and `update` ends red and `doctor` fails until the project switches it on (`update --all`, or `enable`) or declines it with a reason (`"declined": { "<piece>": "<why>" }`). Opt-in pieces stay opt-in and ask nothing.
