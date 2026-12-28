<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Build only what the plug-in plays: every part of the machine gets its fate before the engine is written

`build-only-what-the-plugin-plays`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/build-only-what-the-plugin-plays.md)

A hardware unit carries a great deal a plug-in never uses: jacks the host replaces, sensors a mouse replaces, a second output nobody hears. One firmware-run synth computed its headphone output every sample with nothing reading it, and ran two background engines for a screen while nothing sounded (61 % of a core, three times the engine); its speed was found afterwards, one measured step at a time (KWB-560). What is never built costs nothing and needs no optimising.

Always do:
- Before the first engine source, write the speed plan (`docs/speed-plan.md`, or where `layout.json` `"speedPlan": { "file" }` says): a table `| part | on the machine | in the plug-in | why |`, one row for every output, input, port, sensor, control surface, display, storage and background job the machine has (read them off the rear panel, the service manual's block diagram and the manual's connections page). The fate is one of `built`, `not built`, `value only`, `stub`, `on demand`; the why names what the plug-in has in its place, or the measurement that decided it.
- Split every physical part from the value it feeds. The jack, the sensor, the scan, the debounce and the converter go; the value stays wherever a stored patch or the sound depends on it, delivered by the host (MIDI, a parameter, an automation lane, a bus), and the row says by which.
- Take these fates unless the machine's own case says otherwise, and write the case when it does:

  | part | fate in the plug-in | why |
  |---|---|---|
  | headphone output | not built | the host's output is the headphones; it is the main mix again |
  | extra line or assignable outputs | not built, or `built` as the plug-in's extra output buses | only if the plug-in offers multi-out; never computed while no bus reads it |
  | audio inputs (external in, vocoder, sampling in) | `on demand` as a side-chain bus, or not built | built only where a factory patch or a feature the user wants uses them |
  | digital audio ports (S/PDIF, ADAT, word clock) | not built | the host is the converter and the clock |
  | MIDI THRU | not built | the host routes MIDI |
  | MIDI OUT | `value only`: what the plug-in sends to the host (an arpeggio, a controller) | the port itself is the host's |
  | MIDI IN | `value only`: the host's events, fed where the firmware reads its serial port | no UART timing beyond what the firmware's law needs |
  | footswitch, pedal and breath jacks | `value only`: a MIDI controller fed where the firmware reads the jack | the jack and its ADC go |
  | ribbon, wheels, joystick, aftertouch strip | `value only`: MIDI and panel values fed where the firmware reads the sensor | patches route them, so the value path stays; the sensor, its scan and its calibration go |
  | knobs, sliders, buttons, encoders | `value only`: parameters fed at the firmware's input handler | the panel scan, the key matrix and the debounce go; a control whose value no patch stores and no sound uses may go whole (say which) |
  | LEDs, LCD contrast and backlight | not built | the editor draws state from the model |
  | battery, backup RAM, memory protect | `stub` | answer as present and full, so the firmware does not complain |
  | disk, card, cassette and dump-to-tape ports | not built; or `on demand` as file import | the plug-in loads files |
  | demo songs, test and service modes, power-on self-test | `stub` or not built | keep only what sets state the sound reads |
  | screen previews and background engines (scene shadows, meters) | `on demand`: they run only while they are shown and something sounds | `hidden-under-a-layer-is-idle` |
  | the analog output stage, the DACs' filters | built | they are the sound |

- Stub a missing peripheral where the firmware expects it: answer the way an idle, healthy part answers, so the firmware runs its sound code unchanged. A firmware that waits on a part that is not there is fixed by the stub, never by patching the firmware.
- Keep the plan with the build: a part that changes fate (a bus added, a jack the user wants) changes its row first, then the code.
- Keep the plan's own count honest: the machine's connections page and block diagram each name parts; every one has a row.

Never do:
- Build a part, a port or a background job no row gives the fate `built` or `on demand`.
- Drop a value a stored patch routes (a ribbon assignment, a pedal's destination) because its sensor has no place in a plug-in: the value path stays, by the host.
- Compute an output, an input or a preview while nothing reads it.

## Check
`speed-plan-first` refuses the first write of engine source (the layout's audio, engines and dsp folders, as `cpu-gate` reads them) until the speed plan exists in the file's own checkout with its four columns, a fate from the list in every row and a why in every row. The `plan-for-speed` skill writes the plan and then ranks the speed work.
