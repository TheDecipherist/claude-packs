<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A unit that runs the machine's real firmware feeds it edits at its own panel's rate: newest only, in time

`edits-paced-like-the-panel`, a rule of the `synth-creator` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/synth-creator/rules/edits-paced-like-the-panel.md)

A rebuild that runs the machine's own firmware on an emulated CPU gives the firmware every edit through a door the hardware never used that fast. The firmware was written for its panel, and its panel is a sampler: a scan reads each control once a pass, through a deadband, and hands the firmware the newest value; whatever the knob passed between two passes is never seen. One rebuild's edit layer queued a parameter change every few milliseconds into the firmware's MIDI input. Each was about 21 ms of work for the firmware, so it fell behind on everything it runs: the effects turned to mud, the sound slowed and paused for seconds after a drag, a held note dropped 27 dB through a fast knob drag (4 dB in one step), and no audio block was ever late (KWB-531). Every synth before it ran its parameters in C++, where the question never came up.

Always do:
- Declare it: a unit whose build links a core of the reference library's `toolchain/emulators/` sets `"guards": { "instrument": { "engine": "firmware" } }` in `.claude/layout.json`. Doctor is red while the core is linked and the key is missing.
- Before the edit layer sends its first edit, read the panel's input path from the firmware and the service manual: how a knob, a switch and the data entry reach the CPU, the scan period, the deadband, and how many values a pass hands on. Write each with its tag (`[FW]` with its address, `[SCH]`, `[SVC]`) where the edit path's code cites it.
- Pass every edit the plug-in makes (a knob, a screen's point, a matrix depth, a choice, a host's automation) through one pacer before the firmware: a spacing per parameter and a spacing across all parameters, both counted in time (samples at the host's rate and block, never in process calls), each no shorter than the panel's own pass and the firmware's apply of one change. Every value between two sent is dropped, never queued: the firmware sees where the control is now.
- Measure the apply per kind of parameter and space each by its own: one kind can cost the firmware several times another. After the 21 ms pacing held every effect, the same rebuild's matrix depths still dropped a held note 40 to 55 dB; they needed 84 ms (42 ms: 15 to 30 dB; 84: within the one-step move). Find the slow kinds by their address in the parameter table, never by a written offset.
- Keep loads, the system record and other barriers out of the pacer's hold: they are sent in their order, never behind a waiting edit.
- Prove it with the proof `pacing` (below), on the launched app at a host block of 128 samples or fewer.

Never do:
- Count the spacing in process calls: two calls are 21 ms at 512 samples and 5 ms at 128.
- Queue every step of a drag, or space each parameter alone: a screen that moves two parameters at once doubles the flood.
- Call the firmware slow, or patch it: it is fed what its panel never sent.
- Take a late block as the only sign: the flood showed in the sound with every block on time.

## The proof: `build/evidence/app/pacing.json`

An opt-in proof of `app-proof`, owed without asking where the layout declares `"engine": "firmware"` (and turned off only by `"appProof": { "pacing": false }` with the reason in the decisions). From then a step that changes the audio, app or params code is not ticked or landed without a fresh, passing report:

```json
{ "code": "<node .claude/hooks/app-proof.mjs --key pacing>", "verdict": "pass",
  "panel": { "source": "[FW docs/firmware/knobs.md#knobs-scan] the A/D scan", "scan_ms": 21, "values_per_scan": 1 },
  "pacing": { "per_parameter_ms": 21, "across_ms": 21, "between": "dropped", "counted_in": "time" },
  "blocks": [64, 128, 256],
  "held": { "worst_dropout_db": 5.2, "bound_db": 12 },
  "arp": { "compared": 42, "moved": 0 },
  "plants": { "flood": "red" } }
```

- `held`: a held note through a fast drag (sixty steps in about half a second) of every control of each page, through the window's peer, judged against the same control moved to the same value in ONE step: a level control (a sustain, a matrix depth to a volume) quietens the note either way, so the flood is the fast drag's dip over the one step's. The worst excess, against a bound (12 dB in the first rebuild).
- `arp`: a running arpeggio's steps during the drag against a reference pass of the same press held still, or `"[gap] <why>"` where the rig cannot see a difference.
- `flood`: every step queued and none dropped; the held-note bound must fail.

## Check
`app-proof` refuses the tick, the finish and the landing without a fresh, passing `pacing` report where it is owed (`packs/synth-creator/hooks/lib/app-proof-pacing.mts`, its selftest's KWB-531 cases); doctor's `firmwareEngineProblems` (`lib/reproduction-law.mts`) is red while a build links `toolchain/emulators/` and the layout does not declare the engine.
