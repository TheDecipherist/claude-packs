## Fixed

- `update` no longer holds a hook or check back silently: it ends red and `doctor` fails until each is switched on (`update --all`, or `enable`) or declined with a reason (`"declined"` in layout.json) [KWB-610]
- base, `check-before-doing`, `learn-as-you-go` and `doctor`: a logged bug's `kit:` prevention that does not run in the project is said, with the command that switches it on, instead of being taken as done [KWB-611]

## Added

- `inventory`: every hook, check, rule and skill of the installed packs that the project does not run, and why [KWB-610]

## Changed

- audio-core: `coupling-gate`, `crash-gate`, `cpu-gate`, `census-first`, `speed-plan-first`, `settings-layer` and `release-lock`, and synth-creator: `app-proof` and `chart-first`, are on by default, in existing projects too; `update` says which report each needs. See docs/decisions.md [KWB-612]
