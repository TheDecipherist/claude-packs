<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# write-an-image-prompt

`write-an-image-prompt`, a skill of the `base` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/base/skills/write-an-image-prompt/SKILL.md)

> Use when writing or revising a prompt for an AI image model: a mock-up, a page or edit-layer picture, an icon, or a reference picture.

An image model paraphrases, invents and blends unless every part of the prompt is exact. Each rule below came from a picture that came back wrong ("OPPER" for a label, a working name printed as a title, a ramp where solid blocks were meant).

Always do:
1. **Quote every text.** Each text the picture should show (a label, a name, a value, a title) is written in double quotes. Say in the prompt: "text in double quotes is printed exactly as written, and no other text appears anywhere."
2. **Attach exactly ONE reference image.** Name it above the prompt. Everything else the model should copy from another source is said in words.
3. **Measure colours, never guess.** Take each colour from the reference by script: the median of a small box, set against the picture's own white and black. Name each element's colour. Where the real object has solid colour blocks, say so: "every button of a block is the same colour, no gradient". A phrase such as "runs through" makes the model blend a ramp.
4. **Count and arrange in capitals, exactly.** "EXACTLY THREE", "on ONE line", "ONCE", "EXACTLY FOUR COLUMNS". List each group's members in order. Say what must not appear once, in the closing hard rules (rule 11).
5. **Keep real elements real.** A famous or real element keeps its real names and its real job. Never relabel it to do another job (a tone-category strip relabelled as waves said the wrong thing).
6. **Write from a census.** Build the prompt from a list of what the picture must hold (for an edit layer, the census of `design-the-edit-layer`, with its pages: the hook `census-first` refuses a saved edit-layer prompt whose quoted labels are not census rows). Use placeholder names only, never a factory preset's name.
7. **Save before showing.** Write the prompt to the project first (`docs/editor/prompts/<page>.md`, or the project's design docs), marked `<!-- audience: outside -->`. Keep every version, the newest first; mark each superseded one with the user's note that superseded it. Record each taste decision with the user's own words.
8. **Check every picture that comes back** against the census, element by element. List its slips and carry them into the next version as corrections. A slip the build will not copy is a waiver, not a new prompt.
9. **Show the whole prompt** to the user in one fenced block, with the one reference image to attach named above it.
10. **Describe a long row as plain grouped bullets, with no numerals.** One bullet a section, its members in order; a special member is described by what it IS ("a short, wide grey button, wider than it is tall, its name written horizontally above it"); each bar or bracket is placed by the section it lies under. Never put numerals or list numbers where labels are described: the model prints them as labels ("11", "23", "31" came back on buttons).
11. **Keep a capitalised negation away from every label and control.** The model prints what it reads near a label ("and NO lamp" came back as the text "NO" under four buttons). Say what a control is; put what must not appear once, in the closing hard rules, away from every label.
12. **A plugin page's header always includes the main volume knob** (`main-volume-knob`): describe it as a knob in the header, with its quoted label.
13. **Every page's prompt includes the maker's mark** (`maker-mark-after-the-name`): "by" and the maker's name, in quotes, on ONE line right after the product's own name at the top left, in the same lettering as that name, a little smaller.
14. **Name no hardware maker** (`no-maker-name-printed`): describe the machine by its sections, controls, colours and layout, never by the name of the company that made it, and print no logo or wordmark; the only "by" line is the product author's own mark (item 13). `census-first` refuses a prompt that names a maker.
14. **Never chain pictures.** Attach one real reference; never a generated picture as the next prompt's reference: each round drifts the colours and habits (a page colour went from #282F3F to #181D29 over eight pictures, and borders grew round every box).
15. **Pin what is not changing.** Every colour is a measured hex value, never "the same colours as the image"; say that colours, borders, spacing, fonts and sizes stay exactly as in the reference, and only what is named changes. Put forbidden things once at the end, away from labels.
16. **Measure each returned picture** by script against the pinned hex values; a drift is a slip carried into the next version. Keep every version with its picture and the note that replaced it.

Never do:
- Leave a label, a name or a value unquoted, or write a text the picture should not show.
- Write NO, NEVER or a numeral beside a label or control.
- Attach a second image, or describe a look in words while also attaching it.
- Send a prompt the user has not seen, or one not yet saved in the project.
- Write a new prompt for a slip the build does not copy.

## Output
The path of the saved prompt, the one reference image to attach, and the prompt in one fenced block.
