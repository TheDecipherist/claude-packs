---
# hook: app-proof.mjs
---
# A step that touches sound or UI is proved on the app the user opens, by five gates every synth has

A synth was called 16 of 20 steps done, every gate green, while the app opened from the Dock played no note, beeped at its keys, crashed on Bluetooth MIDI, changed nothing audible for most controls and never followed a patch change. Every gate built its own processor and wired its own inputs. These gates are what `done-means-fresh-evidence`, `control-reaches-every-surface`, `a-control-is-proved-through-its-input`, `keys-belong-to-the-keyboard` and `editor-paints-what-changed` and `ui-is-16-9-resizable` ask for, made into reports `app-proof` reads (KWB-372 to KWB-377, KWB-379).

<constraints>
Always do:
- Keep five gates from the first sound, each writing its report to `build/evidence/app/<name>.json` with `"code"` (`node .claude/hooks/app-proof.mjs --key <name>`), `"verdict"` and its `"plants"` seen red:
  1. **launched**: build the processor exactly as the standalone holder does, from the user's stored state, with no environment variable (as the Dock or the rack launches it). Send a computer-keyboard key at the top-level window's peer with nothing focused, and a MIDI note: each sounds above a floor, with factory content loaded as the app loads it. Read the built bundle's Info.plist for the usage description of every service the app's features touch (microphone, Bluetooth MIDI); `can-open --usage <key>` reads it. Plants: no content, the listener on the editor, a plist key missing.
  2. **controls**: on a loaded factory patch, move one control of each template through its real input path: a fresh note's audio changes, and a held note's where the firmware or the spec says the parameter is live. Keep "moved N of M" as a floor that only rises, with a tagged reason (`[gap] ...`) for every control not moved. Plant: one control unhooked.
  3. **follows**: after a load from each source (a UI arrow or browser, a program change, a host or restored state, a panel palette), every surface's resolved state (screen, lamps, edit-layer controls) equals a fresh open on that patch. Render each in a fresh process and compare resolved states: a fresh render repaints everything, so pixels alone pass a stale surface. Plant: a surface that skips following.
  4. **voices**: read each voice mode's law (mono, legato, poly) from the firmware or the spec, with its source tag, and play every factory patch against it. Plant: a mode that plays the wrong way.
  5. **layers**: open each full-window layer (EDIT, SETTINGS, any layer over the whole editor) in the real editor and record the window before, with the layer open, and after closing it: open is an exact 16:9 within one pixel, its aspect locked, as wide as the panel's window was unless the display holds less at 16:9, clamped to the layer's own limits (`layers.<name>.limits`); after closing, the panel's size and its resize limits are back (`ui-is-16-9-resizable`). The report is `"layers": { "<name>": { "before", "display", "open", "after" } }`; a synth with no layer yet says `"none": "[deferred] why"`. Plants: the shape not applied, the size not restored.
- Run these gates yourself, on the code as it stands, before ticking, finishing or landing a step that changed what makes sound or draws the UI. A report an agent wrote is a claim until the lead has run the gate again.
- Turn a gate off only where the unit has nothing for it (an effect with no voices: `"appProof": { "voices": false }`; a layer a project names itself: `"appProof": { "layers": { "layers": ["edit"] } }`), with the reason in the project's decisions.

Never do:
- Count calls into an input queue, a parameter written by the test, or a harness that wires its own content as proof that the app the user opens does anything.
- Report a table's "moved N of M" as done while N is below M without a tagged reason per control.
- Tick a step on harness evidence: `app-proof` refuses the tick, the `step finish` and the landing without fresh passing reports.
</constraints>
