---
# concepts: ui, painter
paths:
  - "placeholder"
---

# Every synth's panel and full-window layers carry the maker's mark at the top right

The user (2026-12-21): the maker's name goes at the top right of every synth, in the hollow-outline lettering of the VC-1 card logo. The name is the project's own, read from `layout.json` `"maker"`.

<constraints>
Always do:
- Draw the mark on the panel and in the header of every full-window layer (the edit layer, the settings layer), at the top right: "by" in small plain capitals, then the maker's name in wide geometric capitals drawn as hollow outlines: a thin light stroke, open insides.
- Draw it in code from one shared component (the outline lettering is made once and every page and layer calls it, in the shared drawing helpers where the house keeps them), never from an image.
- Place it with the build stamp (`build-stamp-on-the-panel`) as one top-right group: the mark first, the stamp small beside it or under it, so neither covers the other.
- Put a "maker mark" row in the look census of every page and layer, so the look gate asks for it.

Never do:
- Use a picture of the lettering, or a second drawing of it on another page.
- Hide the mark behind a menu, or let a layer cover it.
</constraints>
