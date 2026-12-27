<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# compare-a-bank-on-the-unit

`compare-a-bank-on-the-unit`, a skill of the `sound-design` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/sound-design/skills/compare-a-bank-on-the-unit/SKILL.md)

> Use when the user owns the real instrument and it is connected to this machine, and every voice of a bank has to be played on it and in the plug-in the same way, logged per voice and fixed by cause.

`compare-to-the-machine` sets a patch beside a recording or a video that already exists. This skill plays the unit itself: the same case set on the hardware and in the plug-in, for every voice, so the differences come with numbers and a cause, not as "it sounds off".

Before the first take, run `set-up-a-unit-for-measuring` (the chain, the rate, the ports, the unit's documents and health) and `set-the-level-for-a-unit-run` (headroom on the loudest sounds, the per-take gate). Run them again whenever the cables, the rate, a gain or the unit's volume changes. This skill does not start recording without a passing setup record.

Always do:
1. Identity first. Per stored voice: a program change, a dump request, the reply's checksum checked, its bytes compared with the factory record. A voice that differs is compared against what the unit holds, marked with why, and never counted as a plug-in fault. Say which voices differ and in what bytes before any audio is judged.
2. One case set, written as data, identical on both sides. Every case starts from a fresh program change, so none inherits the last one's edits or notes. The set: notes low, mid and high at one velocity; one loud-velocity case; a legato pair (glide); a chord (allocation, layers); the mod wheel swept. Then, for each layer, scene or part, each alone, with the filter cutoff and resonance at fixed points and each oscillator alone. These are edit-buffer parameter changes only, and the selection is the last edit, because a sysex edit alone may not reach a held note. Write the skipped cases down with their reason (an oscillator whose stored level is 0 has nothing to hear alone).
3. The unit's safeguards, written before the first note:
   - send only program changes, notes, controllers, edit-buffer edits and dump requests;
   - a panic (all notes off) on every exit, an interrupt included;
   - a guard take that must sound opens every session, so a muted volume or a dead cable is found in seconds, never as 128 silent takes;
   - a peak limit ends the session at once, and that take is never played again; the next session carries on from the next case;
   - velocity, expression and hold times have ceilings;
   - one controller of the unit at a time, enforced: `node .claude/tools/unit-session.mjs lock <unit>` before the first message and `unlock` after the panic, a refusal naming the holder;
   - the sample rate read from the OS and the sources (device by name, channel map) checked before every take, the session stopped on a mismatch, never resampled.
   - no session while the user is at the unit, unless the conversation asks for it (`no-unit-session-while-the-user-is-at-it`).
4. Prove each meter on synthetic signals with absolute answers, and see it red on a planted fault, before it reads a real take. A meter is suspected before the plug-in is.
5. A floor rule: a unit take whose held part is within 10 dB of the session's noise floor (the guard session's silence) is judged on level only, one sided; its other aspects read "under the floor", never a pass and never a fail.
6. ONE level offset for the whole session (interface gain and volume knob): the median over all voices of plug-in minus unit on one fixed case. Remove that one constant.
7. Compare, append and commit after every voice, with its rows (voice, aspect, unit, plug-in, difference, tolerance, verdict) and a line of progress, so a crash costs one voice and a new session resumes from files. Push the branch as you go.
8. Fix while the run continues. The stored takes never need the unit again: a fix is re-rendered and compared against them in seconds. For each cause, write the test red against the stored takes first, fix it, then re-render and re-measure every voice the fix reaches.
9. Group the differences by what the voices use (a mode, a parameter, a route, an effect), and rank the causes by voices spoiled. Two sources before a cause is named: a second voice, a second case or a second reading of the code that shows the same thing. A cause the plug-in does not own (an effect the machine never gave up) is listed with its voices, not fixed.
10. A third-party bank goes through the edit buffer only, after a backup of every stored voice and a byte-for-byte proof, on one voice, that the edit-buffer path plays what the stored path plays. List for the user what was left in the edit buffer.
11. The blend between layers or scenes is its own case. Where the unit morphs or cross-fades (a scene control), one case per voice holds a note and sweeps the controller from 0 to 127. Each layer alone passing says nothing about the path between them.
12. Capture only, render once: while fixes run, record the unit's takes only. Render and compare the plug-in side in one pass at the end with every fix in, since renders go stale with every fix.
13. Worst first, even from a flawed run: rank the voices by the aspects the flaw cannot touch (level, layer balance, pitch, glide, the low bands of a resampled run), re-render them with today's plug-in first, and fix the worst causes before the full run.
14. Record exactly how each voice was tested, from the code that ran it and not from memory: the rig, the safeguards, the cases with notes, velocities, holds and edits, every meter with its tolerance, the session offset, how logging and fixing ran. Write it as a method page for the build's article, and change it when the code changes.

Never do:
- A level offset per voice or per take: it hides the faults the test is for.
- A write to the unit's stored memory: no voice bulk to a user bank, no store, no initialize, no system-setup bulk. Read before writing, always.
- Results only at the end.
- Believe a meter before its self-test, or move a tolerance to pass a voice.
- Give a verdict on a take under the floor.
- Count a voice the unit holds differently as a plug-in fault.
- Trust an error of the same size on nearly every voice: it is a meter until shown otherwise.
- Retry a unit that does not answer: say so, and stop the session.
- Commit a recording or a dump: they stay outside the repo.

Seen in: the AN1x rebuild's patch comparison (128 factory voices, 19 cases each, twelve meters; its method page lists them), where the first causes found were a glide the unit does not have, a balance between two scenes off by up to 29 dB, and a group of takes under the floor.
