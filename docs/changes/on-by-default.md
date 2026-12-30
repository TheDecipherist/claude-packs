## Changed

- A pack's pieces are on by default: `update` switches on every hook and check of an installed pack, the new ones included; a piece stays off only by a decision with its reason, the pack's `offByDefault` or the project's `declined` in `.claude/layout.json` (KWB-626)
- synth-creator: app-proof owes the guard proof and every part (`follows.entries`, `follows.pictures`, `controls.reset`, `controls.display`) unless the layout sets it `false`; pacing stays owed where the engine is the firmware (KWB-626)
- doctor is red on an `appProof` part set `false` with no reason in `declined["appProof.<name>[.<part>]"]` (KWB-626)

## Fixed

- `new` and the sync seed write the sync probe under the project's tests folder from its layout, not a fixed `tests/` (KWB-631)
- base: the pack manifests name every hook lib and selftest, and two selftest helpers are shared (`withFiles`, `judgedBy`), so the copy floor holds (KWB-628)
