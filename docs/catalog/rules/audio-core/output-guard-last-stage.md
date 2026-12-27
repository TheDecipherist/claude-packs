<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every unit's last stage is an output guard that mutes a runaway, says so, and offers a way back

`output-guard-last-stage`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/output-guard-last-stage.md)

A filter went unstable in a shipped synth and sent full-scale noise to the user's speakers for 30 seconds. The output limiter held every sample under its ceiling (a limiter shapes a loud signal, it does not stop one), the NaN guard looked only at filter state, and nothing muted, logged or reported the event. Each of those is a different stage; none of them is the last line.

Always do:
- End `processBlock` with one guard stage, AFTER the output limiter and after every effect: the last thing that touches the buffer. The limiter and `recursive-state-nan-guard` stay; neither replaces the guard, and the guard replaces neither.
- Give the guard three trips, each a named constant stated in the unit's docs, with these defaults unless the unit states others and measures them:
  - a sample that is not finite (`std::isfinite` on every sample of every channel);
  - a peak over the ceiling, default +6 dBFS (2.0 linear), far above any sample the limiter lets through;
  - a level held: the rms over a short window (about 50 ms) above -3 dBFS, held for 0.5 s.
- On a trip, fade the output to silence over about 5 ms (a short ramp, never a hard cut), then hold it muted. A non-finite sample never passes, not even during the fade. The guard stays muted until the user resets it; a sound does not come back by itself.
- Keep the audio thread free of allocation, locks, file writes and logging in the guard. A trip sets an atomic flag and writes one small event (the kind of trip, the peak, the held level) into a slot or a fixed ring; a message-thread timer or a worker reads it and writes the log line, with the time and the trip.
- Tell the user in the editor: a banner, shown while the guard is muted, that says the sound was muted because of a bug and what tripped it, with a reset control. The reset is requested through an atomic from the message thread; the audio thread reopens at its next block, with the detector cleared and a fade in.
- Pass a sound under the limits sample for sample (gain exactly 1 while open). Measure the unit's loudest legal sound (the loudest factory patch, a full chord, the limiter driven to its ceiling) and state its peak and held level next to the limits: the limits sit above it with margin. A unit whose legal output can exceed -3 dBFS rms raises the held level to a stated value; it never turns the trip off.
- Prove it with the proof `guard` (below), and keep the guard's own state finite and its trip free of the audio thread's locks.

Never do:
- Put the guard before the limiter or an effect, so a later stage can still emit a bad sample.
- Make the guard a clamp: `std::clamp`, `jlimit` and a soft clip pass NaN and keep a runaway playing.
- Log, allocate, throw or take a lock in `processBlock` to report a trip.
- Let the guard reopen by itself, or hide the muted state: a silent unit with no word is a second bug.
- Set the limits so wide that nothing trips, or so tight that a loud legal sound does.

## The proof: `build/evidence/app/guard.json`

The guard is an opt-in proof of `app-proof` (the launched-app rule's seventh report): a unit with an output guard turns it on with `"appProof": { "guard": true }` in `.claude/layout.json` (an object may name `code` and `report`), and from then a step that changes the audio or app code is not ticked or landed without a fresh, passing report. Without that key nothing is owed, so an update never switches the law on in an existing project. The gate runs the guard on the unit's own output stage, in a fresh process, and writes:

```json
{ "code": "<node .claude/hooks/app-proof.mjs --key guard>", "verdict": "pass",
  "limits": { "peak_dbfs": 6, "rms_dbfs": -3, "held_s": 0.5, "fade_ms": 5 },
  "legal": { "peak_dbfs": -6, "rms_dbfs": -14 },
  "trips": { "nan": { "muted": true, "fade_ms": 5, "logged": true, "banner": true, "audio_thread_clean": true },
             "runaway": { "muted": true, "fade_ms": 5, "logged": true, "banner": true, "audio_thread_clean": true } },
  "legal_sound": { "tripped": false, "bit_exact": true },
  "reset": { "through": "peer", "control": "RESET", "reopened": true },
  "plants": { "nan-injected": "red", "runaway-noise": "red", "loud-legal-trips": "red" } }
```

- `nan-injected`: a NaN written into one sample mid-block (and one into a filter state): the output is silent within the fade, the event is logged and the banner is up. Seen red when the guard is bypassed.
- `runaway-noise`: full-scale noise (or a stuck feedback loop) for longer than the held time: muted, logged, banner. Seen red when the held-level trip is off.
- `loud-legal-trips`: the loudest legal sound (a chord at the limiter's ceiling) does not trip the guard and leaves the buffer bit for bit as it was. Seen red when the limits are set under the legal level.
- The reset control is pressed through the window's peer and the sound comes back; `audio_thread_clean` is read from the realtime audit (no allocation, lock or file write in the guard's path).

## Check
The lesson check `processor-ends-through-the-guard` refuses a `*Processor.cpp` that defines `processBlock` and names no guard stage at all (`needs` mode). It cannot tell the order of calls, so that the guard runs LAST, after the limiter, is held by the `guard` proof's plant `nan-injected` (a NaN put in after the limiter must still be caught). A processor whose guard lives in another file says so with a comment `output-guard: in <file>`.
