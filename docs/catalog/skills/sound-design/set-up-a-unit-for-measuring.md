<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# set-up-a-unit-for-measuring

`set-up-a-unit-for-measuring`, a skill of the `sound-design` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/sound-design/skills/set-up-a-unit-for-measuring/SKILL.md)

> Use when the user asks for a real hardware unit to be measured or recorded, or a run needs one, before the first take and again when the cables, ports, rate or interface settings change.

A recording of a unit is only as good as the chain it went through, and the chain is part of the measurement. Walk the user through this tour one step at a time, say what was measured at each, and go on only when the step passes. Write every answer and value to `build/evidence/unit/setup.json` (dated, the user's answers quoted) and show it at the end. The level set and the take gate are in `set-the-level-for-a-unit-run`; the comparison itself is in `compare-a-bank-on-the-unit`.

Start by telling the user, word for word: "DO NOT USE A HEADPHONE JACK WHEN RECORDING FROM A REAL UNIT: USE ITS LINE OUTPUTS (L/MONO AND R) AND A PROPER QUALITY BALANCED CABLE INTO THE INTERFACE'S LINE INPUTS, NEVER ITS INSTRUMENT (DI / HI-Z) JACKS."

Always do:
1. Read the unit's documents first, from the project's sources or the maker: the factory patch list (names, categories, settings as printed) and the MIDI implementation chart with its system-exclusive sheet (what it sends and receives, the parameter-change and dump addresses, which messages write stored memory). Say which exist and which are missing. Read them before the first message goes out.
2. Send nothing the MIDI sheet does not list, and nothing that writes stored memory (no bulk to a user bank, no store, no initialize, no system-setup bulk). Read before writing: a dump request first, its checksum checked.
3. Ask the user about the unit, one question at a time: its age and serial or build date; first owner or not; service history (recapped, repaired, calibrated, when); mods; known faults (a dead or noisy key, a scratchy knob, one output weaker, hum, drift, a dim display, a battery warning); how long it has been on. Wait for a warm-up the user is told about: an analogue stage drifts until warm.
4. Read the unit's OS or firmware version, from its start-up screen or a dump, and compare it with the version the project's firmware image is. A unit on another version is a different machine for every law read from the image: say so.
5. Ask whether the stored patches were edited or other banks loaded. Check the answer by dumping every stored voice, checking each checksum and comparing its bytes with the factory record. A voice the user changed is compared against what the unit holds, never counted as a plug-in fault.
6. The cables and power, written down: the unit's line outputs, never the headphone jack (its amplifier adds colour and noise, and its level follows the volume knob); balanced cables, and whether the unit's own outputs are balanced (its manual says); the unit, the interface and the computer on one power source, and what that source is (the wall, a surge protector, a conditioner, a UPS: a UPS on battery or a switching supply near the cables can add noise lines). Two outlets are the usual ground-loop hum.
7. The interface, from its own guide: read its model from the OS, fetch the maker's user guide, and read it before giving any advice, never from memory. From it take which sockets are line and which instrument (DI), their impedance and maximum level, what switches the input type and what happens when a plug goes in the instrument jack, the high-pass filter's frequency, the colour switches, the gain range, the loopback channels. Quote each with its section, ask the user to confirm what is plugged where and each switch's state, and keep the guide's link and quotes in the record.
8. Switch off the high-pass filter, phantom power, colour switches and onboard DSP. Read the rate from the OS (CoreAudio's nominal rate): it must be the run's rate (44,100 Hz, 24 bit) and the interface on its internal clock. Re-read it before every take, not once. Check a take's header with `node .claude/tools/unit-session.mjs wav <take.wav> --rate 44100 --bits 24 --channels 2`: a mismatch stops the session, and the capture never resamples.
9. Open the unit's audio device by its exact name, never the default input; refuse it when missing. Write the channel map (input 1 left, input 2 right), drop the loopback channels, and check the reported count.
10. The MIDI ports, both ways: the ports by exact name, no other app holding them, a dump request answered with a good checksum, a note sent and heard on both channels (left and right not swapped).
11. One controller of the unit at a time. A session takes `node .claude/tools/unit-session.mjs lock <unit> --pid <session pid>` before the first message and `unlock` after its panic. A refusal names the holder: say so, and stop. A dead holder's lock is cleared by the tool.
12. Measure the latency: several notes sent, each one's onset found in the audio, the mean and spread written down. A drifting or jittery path is a finding; takes are cut at the measured place.
13. A silent take gives the floor per channel; read its hum lines (50 and 60 Hz and their harmonics) and the two outputs' levels against each other. Play a plain note and read its pitch against the expected one, and hold a note for a minute for drift.
14. Then run `set-the-level-for-a-unit-run`, and last the chain calibration: a noise-only patch (oscillators off, noise up, filter open, effects off) on the unit and in the plug-in, octave bands compared. Keep it with the run so tone comparisons can take the chain out.
15. Tag a difference that an age or health answer could explain, and never fit it into the plug-in as the machine's law.
16. Ask again when anything changes (a cable, an input, a switch, the rate, the gain, the unit's volume): the tour for that step and the chain calibration run again.

Never do:
- Record through a headphone jack, or into an instrument (DI) input.
- Give advice about the interface or the unit from memory.
- Send a message the MIDI sheet does not list.
- Start a take while the chain, the ports or the rate is unproved.
- Say how the unit sounds: measured numbers and the user's ear decide.

Seen in: the AN1x patch comparison (2026-12-23): hours of takes through the headphone jack and the interface's instrument inputs, a DAW reset the interface to 48 kHz and 83 voices were resampled, and each fault was found by the user, one at a time. The line chain measured flat within 0.5 dB from 62 Hz to 4 kHz, so the rate did the real damage, but the chain was unknown until measured.
