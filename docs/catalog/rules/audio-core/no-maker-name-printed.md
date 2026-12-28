<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A product never prints the hardware maker's name, logo or trademark

`no-maker-name-printed`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/no-maker-name-printed.md)

A rebuild's panel was drawn from a photo's census, and the photo's census held the hardware maker's logo, so the panel printed the maker's name (KWB-561). A product drawn from a machine takes its sections, controls and labels, drawn its own way; the maker's name and logo are a trademark it cannot carry.

Always do:
- Leave the hardware maker's name and logo out of everything the product shows: the panel, the editor's strings, the window title, the about box, the README's pictures, the preset names (`presets-are-named-and-neutral`).
- Leave it out of every image prompt and every mock-up the studio sends: describe the machine by its sections, controls, colours and layout, never by its maker ("in the style of a <maker> synth" makes the model draw the logo). Text in double quotes is printed, and so is a maker named in a description.
- Keep a photo's logo in the measured record of the photo (the design grid, the look analysis), and leave it out where the record becomes the product: the generator that turns the grid into the panel skips it by name, with this rule as the reason; the look report lists it as a waiver.
- Keep this apart from the product's own maker mark (`maker-mark-after-the-name`): "by" and the product's author, never the hardware's maker.
- Add a maker the built-in list lacks with `layout.json` `"guards": { "makers": { "extra": [...] } }`; let a word through that the list holds but the project uses in another sense with `"allow"`, saying why in the decisions.

Never do:
- Print, draw or describe the hardware maker's name, logo or wordmark in the product or in a prompt.
- Ask an image model for a machine by its maker's name, or attach a picture and tell the model to keep its logo.

## Check
`census-first` refuses an edit-layer prompt that names a maker anywhere in the text a model reads (notes and comments aside), from the shared list in the hooks lib (`maker-names`). The mock-up studio refuses to send such a prompt, whatever the project's own checker or its switched-off checks say. A project's own gate reads its product's strings (one rebuild's `no_brand_test.py`: every literal under the app's sources).
