<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every synth's panel and full-window layers carry the maker's mark on one line after the synth's name

`maker-mark-after-the-name`, a rule of the `instrument-shell` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/instrument-shell/rules/maker-mark-after-the-name.md)

The user (2026-12-21): "it should be on one line maybe we put it after the JUPITER 80 text. and the entire thing should be the same font". The maker's name is the project's own, read from `layout.json` `"maker"`.

Always do:
- Draw the mark as "by" and the maker's name on ONE line, right after the synth's own name or logo lettering, in the SAME lettering as that name, a little smaller. Where the synth's name sits at the top left (as most do), the mark follows it there.
- Carry it on the panel and in the header of every full-window layer (the edit layer, the settings layer).
- Draw it in code from one shared component (the name's lettering is made once and the mark calls it, in the shared drawing helpers where the house keeps them), never from an image.
- Leave the build stamp (`build-stamp-on-the-panel`) in its own place; the mark never covers it.
- Put a "maker mark" row in the look census of every page and layer, so the look gate asks for it.

Never do:
- Draw the mark in a separate face (an outline face, a script) or in a separate corner.
- Use a picture of the lettering, or a second drawing of it on another page.
- Hide the mark behind a menu, or let a layer cover it.
