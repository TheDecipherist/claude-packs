---
# concepts: drawn-ui, native-ui, ui, painter
paths:
  - "**/ui/**"
  - "**/editor/**"
  - "**/screen/**"
  - "**/screens/**"
  - "**/painter/**"
  - "**/painters/**"
  - "**/views/**"
  - "**/components/**"
  - "**/widgets/**"
  - "**/*Editor*.cpp"
  - "**/*Editor*.h"
  - "**/*Editor*.hpp"
  - "**/*Editor*.mm"
  - "**/*LookAndFeel*.cpp"
  - "**/*LookAndFeel*.h"
  - "**/*LookAndFeel*.hpp"
  - "**/*LookAndFeel*.mm"
  - "**/*Painter*.cpp"
  - "**/*Painter*.h"
  - "**/*Painter*.hpp"
  - "**/*Painter*.mm"
  - "**/*Screen*.cpp"
  - "**/*Screen*.h"
  - "**/*Screen*.hpp"
  - "**/*Screen*.mm"
  - "**/*Widget*.cpp"
  - "**/*Widget*.h"
  - "**/*Widget*.hpp"
  - "**/*Widget*.mm"
  - "**/*.css"
  - "**/*.scss"
  - "**/*.html"
  - "**/*.tsx"
  - "**/*.jsx"
  - "**/*.vue"
  - "**/*.svelte"
---

# A page drawn from a reference picture matches its look, measured, not only its layout

A page judged by eye lands flat and plain beside its mock-up: the analysis measured positions, the side by sides compared positions, and no gate measured glow, depth or type. This one rule holds for a page drawn in code as for a page of markup and styles.

<constraints>
Always do:
- Analyse the reference into numbers before drawing anything, with the `analyse-reference-look` skill: layout, colours sampled by script, type, glow and its colour and radius, surfaces and gradients, every control's parts (track, arc, pointer, ticks, value placement), and the gaps between elements. `skill-first` refuses a read of a reference picture or a mock-up until it is loaded.
- Measure every region: its place and size as fractions of the picture, snapped to the grid it implies.
- Sample colours by script, read against the picture's own white and black, never picked by eye.
- Score the typeface against the reference's own words, and record its licence before it ships. Draw every word in the typeface the analysis chose and scored, embedded in the build with its licence row, at the sizes and weights it measured, written as tokens read by name; gate the weight as a row, and plant a bold word in a regular style.
- Measure glow (colour, radius, strength) and spacing (every gap, every divider).
- Gate the look: render off-screen at the reference's size and compare region by region (glow, colour, contrast, position, overlap) against the analysis, with a stated tolerance per measure. A knob count differs or a knob moves past tolerance: the gate fails. Plant a fault for each measure (bloom off, a value overlapping a label) and show it fail.
- Measure the render with the same code that measured the target, and diff each planted fault against the unplanted result: an exit code proves nothing when the gate is already red.
- Measure depth, as rows of the same gate: for each raised or recessed part (a knob, a screen, a button, a strip), its shadow's offset, blur width and darkness against the ground; its bevel's light and dark edge widths and contrast; its lit edge's brightness and width; each against the reference's own. A flat render beside a raised reference fails on these rows, whatever its glow and colour score. Decide per side or pooled from the reference's reads and write it down before fitting; hold out by name, in the report's `held_out`, a reading no token can make (`analyse-reference-look`'s `depth-measure.md`). Draw depth by `depth-is-designed`. Plant depth off on every theme and show it fail.
- Measure size by kind and alignment as rows of the same gate where the project follows a house look with sizes by kind: each control's radius against its kind's token, the hub to satellite ratio, the type floors, the gap between texts, the needle's contrast, shared centres and baselines, each with its tolerance. Plant a wrong radius and show it fail.
- Take a census of the reference: every element it shows (icon, badge, display, drawn diagram, caption, inset section, type name, a number or label printed on a part such as a pad's number) is a row of the gate, found in the render or the gate fails. A typed control shows its type's name, never its number. Plant an icon missing, a display missing and a type shown as a number, and show each fail; `look-gate` refuses a passing report without its `census` and `census_plants`.
- Measure the census, words, units and overlap rows on the states the app really opens in, not only on a state the gate staged: the fresh-open state (the state the app starts in with the user's stored state, no environment) and every factory preset's state, each as a row of the report's `states` (`"fresh-open"`, `"factory-presets"` with `checked` equal to `total`), besides any staged reference state. Plant a report with only a staged state and show it fail (`states_plants`: `staged-state-only`). A look passed 63 of 63 on a staged pattern while the app's own open state printed "0.35", "220.607 HZ" and "SLOT 6" (KWB-423).
- Measure the page's work as well as its look, as the report's `frame` rows: repaints while nothing moves (0), one edit's time at p99 against its budget with the controls it updated no more than the controls that read the edited value, one load's time at p99 against its budget with no more layouts than pages. Plant `update-all` (every control updated on every edit, a layout per control on a load) and show it fail (`frame_plants`). A look passed while every write re-checked every control of nine pages and a load took 1 to 2 s (KWB-433).
- Check geometry exactly, on its own, from the drawn page: rows, columns, spacing, sizes and shared centres. A whole-picture score is a likeness, and never a pass.
- Where the reference is a rack unit, gate each front's aspect against the unit's true shape from the 19-inch table in `analyse-reference-look`'s `grade-the-reference.md`; plant a wrong aspect and show it fail.
- Gate that no two control boxes, legends or text labels overlap (a graph's axis labels, a scale's stations and a caption are labels too), re-run after every spec edit; plant an overlap and show it fail.
- Gate that every drawn word is whole: its width at its font fits the box it is drawn in, with no clipping and no ellipsis, the header's name and every label included; plant a box too narrow for its word and show it fail. A census finds a word that is cut short, so it passes "BANDWAR" for BANDWARP (KWB-414).
- Gate that every control's ink (its ring, arc, cap and value) lies inside its container, and that every shown value is its parameter's own text with the unit the reference prints ("178 HZ", "70%", never a raw "1"); plant a container too narrow for its controls and a raw number, and show each fail. A look passed with a knob's ring over its card's edge and every value unitless; only the user's eye found them (KWB-418).
- Gate that every section the reference titles has its title and a ground that draws; plant a missing title and a missing ground and show each fail.
- Treat a render that is offset as a capture bug before a layout bug: check the capture (crop, scale, origin) first.
- Change a replica's paths only when they are remeasured from the reference; taste goes in the project's own paths, never in a replica's.
- Keep repeated components identical: one component, one size (cards, tabs, knobs). A component never shrinks to fit; the container scrolls.
- Keep text readable: at least 4.5 : 1 contrast for small text, measured, on every fill it can sit on.
- Make live what the reference shows live: a meter, a scope or a screen of the engine's state reads it as it moves. A drawn stand-in that never moves is a fault, not a detail.
- Keep one look report per page at `build/evidence/looks/<name>.json`, its look declared in `.claude/layout.json` `looks`. A look whose code draws several pages names every picture in `references`, and its report holds one `pages` row per picture. `look-gate` refuses to land a page's code without a passing report for its last change (KWB-396).
- Hold each kind of component the picture draws (a tab, a knob, a button, a value box, a graph) as a census row of kind `component` with its crop pair, the reference's crop beside the render's at one size, listed in `side_by_sides` (KWB-395).
- List every place the render departs from the picture in the report's `waivers`, each with why. A departure is never hidden in the gate's own exception data (KWB-397).
- End every drawn page with the user's picture stop on the side by sides: show them, and the user signs with `! node .claude/tools/look-stop.mjs <look>` (several looks at once, or `--due` for every passing look with no stop for its code, KWB-417). `look-gate` refuses the landing without that stop for the code as it stands (KWB-394).

Never do:
- Pass a look on a staged state alone: `look-gate` refuses a passing report without its `states` rows on the fresh-open and every factory preset's state.
- Pass a look whose page does more work than its change needs: `look-gate` refuses a passing report without its `frame` rows.
- Open a reference picture, a mock-up or anything under a `reference/` folder before the `analyse-reference-look` skill is loaded.
- Show the toolkit's default font anywhere a reference names a face, or size a control by eye.
- Land a page drawn from a reference without a passing look report for its code.
- Treat a reference drawing as "layout and control list only". Where a drawing is inconsistent with itself, the written spec picks the right version; it is never a reason to drop the look.
- Pass a page on its measures alone: colour, depth, type size and positions all passed 80 of 80 on a page missing most of its icons, displays and type names (KWB-376).
- Pass a page on a whole-picture score, or report a side by side as passing from positions alone: it is a likeness, read beside the measures.
- Call a page done from a side by side seen by eye.
- Sign, write or fake a look's stop: only the user runs look-stop, and `look-gate` refuses a tool call that tries.
- Change how a page looks against its picture (a tab's name or shape, a control the picture lacks, a colour) on a source's say-so without the user's yes: draw the picture and list the source's case as a waiver.
</constraints>

## Check
The `skill-first` hook refuses a read of a reference before the skill is loaded, and `look-gate` refuses a page's code without a passing look report.
