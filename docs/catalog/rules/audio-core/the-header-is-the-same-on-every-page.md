<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every page and layer has the same header, with volume, octave, patch display, FAV, SAVE and EDIT

`the-header-is-the-same-on-every-page`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/the-header-is-the-same-on-every-page.md)

An edit layer's mock-up prompts were rewritten thirty times, each round finding another default the header lacked: no octave buttons, the favourite star in the tab strip, no save button, the maker's name typed into the picture (KWB-497). The header is decided once, here, and every prompt, census and build starts from it. The parts that have their own rule are named, not repeated.

Always do:
- Draw one header, identical on the panel, the edit layer and the settings layer, holding: the main volume knob (`main-volume-knob`); OCTAVE down and up buttons; the patch display with previous on its left and next on its right, a click on it opening the presets (`patch-display-steps-and-opens`); FAV (a star) and SAVE (a diskette) as a pair of icon buttons right after the next button, never in the tab strip; the maker's mark after the synth's name (`maker-mark-after-the-name`); and EDIT and SETTINGS in the top right corner.
- Let the panel's EDIT open the edit layer, where the same button reads PANEL and goes back. A layer always has its way back by the button that opened it.
- Fill the star when the patch is a favourite, and follow every patch change from every source (arrows, browser, program change, host state). Save to the plug-in's own user bank only, mark unsaved edits, and never write a hardware unit's memory.
- Read the maker's name at run time from the environment variable `SYNTH_MAKER`, never hard-coded in a prompt, a picture or the code, and say in the README how to set it.
- Make a display meant to be dragged (a morph point, envelope handles) a control in the prompt and the census, not only a painted picture.
- Put each header part in the look census of every page and layer: the look gate asks for it, and a picture that omits one is a house-law waiver, drawn anyway.
- Prove FAV and SAVE through the real window's peer (`a-control-is-proved-through-its-input`): the star and the unsaved mark follow every patch change. Plants: "a star that does not follow", "a save that writes nothing".

Never do:
- Put FAV or SAVE in the tab strip, or leave either out because the mock-up lacks it.
- Let one page's header differ from another's.
- Write the maker's name into a picture prompt as typed text that the build copies.

## Check
No lesson check or hook: which component is the header and what its buttons do is the project's own meaning, and a pattern would guess it. The proof is the planted gate above, `design-the-edit-layer` (the census row and the prompt), and the census rows of `analyse-reference-look`.
