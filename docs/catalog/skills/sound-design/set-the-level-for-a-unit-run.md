<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# set-the-level-for-a-unit-run

`set-the-level-for-a-unit-run`, a skill of the `sound-design` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/sound-design/skills/set-the-level-for-a-unit-run/SKILL.md)

> Use when a unit is about to be recorded in a run, or the gain, volume or chain has changed: the level-set test on the loudest sounds, the per-take gate and the stop rules.

A run set on whatever sound came first clips the loud ones later: one night's gain was set on a soft pad (loudest take -8.0 dBFS at the interface's maximum gain), then 31 takes went over -6 dBFS and one voice took seven at 0.0 dBFS. Run this after `set-up-a-unit-for-measuring` and before the first recorded take. The tool is `node .claude/tools/unit-session.mjs`.

Always do:
1. Run a level-set test before every recording run, and again whenever the chain, the interface gain or the unit's volume changes. Never carry an old one over.
2. Pick the loudest sounds of the set, never the first ones: from an earlier run's peaks when there is one, else from the bank's data (output level, layers, effects levels, resonance, distortion) and the cases that peak highest (the chord, the loudest velocity).
3. Record them at the run's gain and read each take's peak over its whole length, both channels: `unit-session.mjs peak <take.wav> --window -12,-9 --stop -6`. It prints the peak and, when out of the window, how many dB too hot or too quiet.
4. The gain passes only when the loudest take peaks in the window (about -12 to -9 dBFS, a few dB under the run's peak stop) and the silent take's floor sits at least about 60 dB under that peak. Too hot or too quiet: tell the user how far to move the gain, in dB and in knob marks where the knob's law is known, then run the test again.
5. Write the gain on both channels (the same on both), the unit's volume, the loudest take, the floor and the margin into the session record beside the chain answers. The unit's volume stays fixed for the run.
6. Before every take, in the run: re-read the interface's rate from the OS and check the previous take's header (`unit-session.mjs wav`); confirm the device by name and the channel count; and read the lead-in: the floor within a few dB of the calibrated one (a changed gain, a loose cable or a switched input shows), both channels live (a dead channel or a mono cable), the two channels not identical on a stereo sound (a correlation of exactly 1.0 means a splitter or a mono source), no peak over the stop.
7. A take at full scale (0 dBFS) stops the whole run, not only its session, and the user is told. A take over the stop ends its session, and that case is never played again. A restart carries on from the next case and never replays the cases already taken: keep a list of taken cases in files, and read it on start.
8. More than a few peak stops in one run stop it for a new level set.
9. Watch the first ten voices of a corrected run before trusting the rest: the fix should show in the first takes, for example a click gone after a rate fix.
10. Treat an error of the same size on nearly every voice (a tone error of 40 to 58 dB on every voice of a ranking) as a meter fault until shown otherwise: check the level, the rate and the chain before the plug-in.
11. When the chain changes mid-project, play the same cases on the old and the new chain for one voice, compare band by band, and label the old takes for what they still prove. Never delete them.

Never do:
- Set the gain on the first sound of the set.
- Keep recording after a take at 0 dBFS.
- Replay a case that was already taken or already stopped.
- Move the window, the stop or the floor margin to make a gain pass.
- Resample in the capture: record at the device's own rate, written into each take's metadata.

No hook holds the rest: the loudest-sounds choice, the knob guidance and the first-ten-voices look need judgement, so a check would refuse correct work. The tool holds only the header read and the peak window.
