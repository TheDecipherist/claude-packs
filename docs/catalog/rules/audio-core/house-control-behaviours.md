<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every control behaves the house way

`house-control-behaviours`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/house-control-behaviours.md)

Taken from two reference synths. A synth shipped without double-click reset because no list said what a control must do, and
later with dropdowns that stepped instead of opening and a page where only one control worked, because the gates walked
INIT and never pressed a dropdown.

Always do:
- Give every control (knob, slider, switch, segmented button, drag handle, and any on-screen object that holds a value) all of these, built once in the shared control piece:
  1. Double click returns it to its parameter's default, the value INIT gives it: read from the parameter, never from the value the control was bound with or last loaded with (that goes back to the loaded patch, or to nothing when the control is rebound after each edit) (KWB-509).
  2. Fine drag with a modifier key (Shift on Mac and Windows) for small steps.
  3. The mouse wheel moves it by a fixed step.
  4. Its value is readable while it is moved, in the parameter's own value-to-text.
  5. It never takes keyboard focus, so the computer keyboard keeps playing notes.
  6. One gesture is one undo step.
- Give every choice control (dropdown, select, menu, any control drawn with a chevron or that holds one of a list of values) a real list:
  a press opens the list with every choice and the current one marked; choosing one sets it, and Escape or a press outside closes it.
  It never steps to the next value on a press. The ‹ › arrows beside a list may step, as their own controls.
- Give every browser of things to load (presets, programs, performances, banks, samples, files) the same gestures: a single click selects the row (and may audition it, where the unit auditions); a double click on a row loads it at once, with no LOAD press; Return loads the selected row; the arrow keys move the selection only where the browser has the keyboard (`keys-belong-to-the-keyboard`); a LOAD button, where there is one, is a second way, never the only one. A load from the browser is the same load as from the button or the panel: the same reset, the same undo step, the display naming what loaded. Prove it in the behaviour gate through the real editor: a double click at the peer loads its row, a single click only selects, and the planted "double click selects only" is seen red (supernova2_monitor's B-187: the user had to press LOAD after a double click).
- Size every control of a kind the same, in whole pixels, at any window width: round the kind's size once and the place apart. A box rounded out from a fractional place comes out a pixel wider for some, and the row looks uneven though one class drew it.
- Keep a kind narrower than the tightest row it sits in, and hold that with a gate: buttons wider than their row's pitch overlap.
- Give any on-screen keyboard these three, as a project's own behaviour test proves:
  1. A key lights for every note sounding, whatever played it: MIDI, QWERTY, the mouse or the host. Read that from the one place every note passes, never from the mouse handler.
  2. A KB OCT header above the keyboard: a down button, a small display reading 0, -12, +12, and an up button. It moves what the on-screen keys and QWERTY play, never MIDI or a host's notes, and a key lets go of the note it started, wherever the octave has moved since.
  3. DOUBLE and TRIPLE beside KB OCT, always the two together with it. DOUBLE adds a whole voice an octave up, TRIPLE a whole voice an octave down, and both can be on. Each extra voice has its own filter and envelopes and sounds as if that octave were played, equal pitches are never merged, and a note-off stops every voice its key started. They light their extra keys, a little dimmer.
- Let the on-screen keyboard and QWERTY play the unit's own note map (a drum machine's pads start at 36), and print the map.
- Spring the pitch wheel back to centre on release, and leave the mod wheel where it was put.
- Give each action its own feedback; a radio group never shows two lit cells; a click outside a menu only closes it, and never acts on what lies under it; buttons over a continuum write its one parameter.
- Show each value by its parameter's display law, and light a centred control's ring from its zero (`values-shown-by-their-law`).
- Show modulation and automation on a ring outside the value ring, the knob left at the user's setting (`modulated-controls-show-it`).
- Check a new or changed control against this list with the `new-panel-control` skill, and walk one control of each template through the real window in the behaviour gate.
- Walk a double click on one control of each template in the behaviour gate: move it away from its default first, double click it through the peer, and require the parameter's default (INIT's value). Report it as `templates.<t>.reset: "default"` and see the plant `reset-to-bound-value` red (`app-proof`'s controls report, owed unless the layout turns off `appProof.controls.reset`, KWB-626).
- Make a drawn picture of a parameter (a routing diagram, a scene card, a knob drawn as a picture, a mode lamp) read that parameter: its resolved state is a function of the parameter's value, repainted when the value changes by any route (a control, a load, the host). A picture painted whatever the parameter says is a decoration, and a drawn control with no live parameter behind it is not a control (KWB-510). Prove it in the follows gate: change the parameter through its real input, read the picture's resolved state, and require it to change (`pictures: { <picture>: { parameter, changed: true } }`; plant `static-picture` seen red).
- Walk one control of each template in the real window, on a loaded patch and not only on INIT: it moves its value and the sound or
  the picture, and a choice control opens its list. Prove the rest by a read, not a walk (`test-the-template-once`), plus one cheap pass of every control through its real input path, since a read cannot see one unhooked (twelve controls on one machine were each caught only by working them): a table check that every
  control is built from its template and its binding reaches a live parameter, which is what catches a control wired to nothing. The gate is red on a planted control that does nothing and on a planted dropdown
  that steps instead of opening.
- When a project's reference synth does a behaviour differently, copy it and write down what was copied.
- Audit each group of bools against the order the engine reads them, so two cannot be lit at once, and never draw a power mark on a choice whose first member is Off.
- Show on a shortcut or favourite pad whether it holds something (filled or empty), resolve its target once into a cache, and refresh the cache on the pad's own change events.
- Let a macro or morph handle write the controls and store nothing of its own: its position is read back from them, and it never writes a control that is a property of the instrument (key track).
- Give the three feedback cases their look: a preset saved flashes its name once, a reset animates the needle about 120 ms, a section switched off dims to 40% with its header bar at full strength.

Never do:
- Draw a control by hand on one page instead of using the shared piece.
- Give one page a behaviour the others lack.
- Draw a control, or a picture of a parameter's state, that is not wired to the parameter.
