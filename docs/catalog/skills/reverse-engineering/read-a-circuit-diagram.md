<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# read-a-circuit-diagram

`read-a-circuit-diagram`, a skill of the `reverse-engineering` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/reverse-engineering/skills/read-a-circuit-diagram/SKILL.md)

> Use when a schematic, circuit diagram or service-manual sheet has to be read, when a sound or a behaviour has to be traced to parts, or when the chips on a board need their datasheets read.

Mermaid is the map and a SPICE netlist is the model. An image of a schematic is the most exact source a rebuild has, and the easiest to half-read: a value too small to see at full view, a hand note, a capacitor nobody modelled. Each image gets its own report, so several agents can work at once, and a README ties them together.

A page that shows the machine's own screen (a test-mode page, a menu, an LCD) is not a circuit, but it is read with the same care: its report comes from `read-a-screen-image`, by the same tiling, in `screens/` beside the circuit reports.

Reports, netlists and chip pages go into the reference library (the user, 2026-11-14): `<out>` is `~/projects/reference-library/service-manuals/<brand>/<model>/circuits/`. Only items 8 and 10 stay in the project's `docs/`.

Always do:
1. One image, one report: `<out>/<NN>-<what it shows>.md`, numbered in the images' order. Never two images in one report, and never two agents on one image.
2. Read at full resolution. Cut the image into overlapping tiles (about 1,100 px, 100 px overlap), read every tile, then the whole image for layout. Zoom twice into any tile where a value or a pin number is not plain. Write each tile's name beside what was read from it.
3. Write the report with these sections, in order:
   - **Source:** the file, the sheet's number and title block, revision, and board.
   - **What it does:** one paragraph.
   - **Diagram:** a Mermaid `flowchart` of the signal: each chip and stage a node named by its reference (`UX15 TL082 pole mixer`), each net an edge with its name or value, the inputs and outputs, and each connector with its pins. Keep it readable: one chart per stage when the sheet is dense.
   - **Parts:** a table of every resistor, capacitor, diode, transistor, chip, trimmer, switch and connector: reference, type, value and tolerance as printed, and what it connects to. Give the count.
   - **Chips:** a table of each chip: reference, part number, function here, and a link to its library page `chips/<maker>/<part>/<PART>.md`.
   - **Nets:** each named net, where it goes, and every line that leaves the sheet, with the sheet it goes to.
   - **Laws:** what the parts compute, each as formula, values and result: gains, dividers, corner frequencies (1/(2 pi R C)), time constants, current sources, scales such as volts per octave, offsets and limits.
   - **Notes on the drawing:** hand notes, brackets, revision marks, "not used", jumpers and options.
   - **Not read:** what could not be read, the tile, and why.
   - **For the build:** what code that rebuilds this must hold, as a list of facts with their reference.
4. Write a SPICE netlist for every analog stage, which is the exact model the Mermaid chart is not: `netlists/<NN>-<stage>.cir`, one stage a file. Every part with its reference, value and the two nodes it joins, nodes named by the sheet's nets and pins, a chip as a behavioural subcircuit from its datasheet and marked so, and a `.control` block that sweeps or steps what matters: a filter's response, a corner, a level, a gain. Digital logic needs none. Simulate with `ngspice -b`, and set the result against the code's own response at the same settings. A difference is a misread or a fault in the code, and either is worth finding.
5. Sort the parts first (`file-a-service-manual`): `filed` and `variant` are recorded, not read. Write a `new` part's page once per part number in the library: `chips/<maker>/<part>/<PART>.md` (maker from `tools/makers.mjs`) with `seen-in.json`, its data sheet converted beside it by `pdf-to-md`; one agent per chip. Find the datasheet where `gather-sources/datasheet-sources.md` says, in its order (the library, the archive, the maker, alldatasheet, the other archives). Save it outside the repo, and read it with `pdf-to-md`, images included. Record its function, pinout, every figure in its tables with units and conditions, its equations, the curves read as numbers, its typical application, and what a model must hold that an ideal part would not: offsets, drift, temperature, distortion, noise, limits, leakage. Say which figures are typical and which are guaranteed.
   When the data sheet lacks a curve a model needs, such as a taper, a law between two end points, or behaviour with temperature or level, look further before calling it a gap: a reissue or a pin-compatible copy (a modern clone's data sheet often has the graphs the original lacked), the maker's application notes, other instruments' service manuals that use the chip, and measurements others have published. Save what you find beside the data sheet, say which part each curve is from, and tag a copy's curve as a lead for the original, never as the original's. If nothing has it, the law stays a `[gap]`, with the list of what was searched.
6. Write `README.md` in `<out>`: a table of every report (image, sheet, title, one line), the chips with links, a Mermaid map of how the sheets join through their connectors, the netlists and what each simulates, and everything not read.
7. Bring them in at once: `build-index.mjs` and `ingest.mjs` in the library, commit there, and check `chip-search` finds each chip page. Check the work. Every part on the image is in its table, so count them. Every connector pin is found on its other sheet. Every value in Laws and in a netlist is one the image shows.
8. Last, set the reports against the code that rebuilds the circuit. Make a table of each law and value: where the code holds it, and whether it matches, differs or is missing. That table is the point of the whole exercise.
9. Let the parts list beat the block diagram for any value, and let arithmetic arbitrate a scan artefact (`1/760` against `67,737,600 / 88,200 = 768`). Read the notes printed on a sheet, and the switch, not its legend. Before a printed voltage becomes a ratio, name the stage it drives and whether the next part is linear in it, and confirm by counting a period off a trace.
   More checks, each one a misread that happened: `reading-heuristics.md` (beside this file).
10. Keep `change-order.md` in the project's `docs/`, from the first report on: one row for every finding that touches the code, a netlist, a test or a source not yet read. Each row has an ID, the finding, the report it comes from, an action (CHANGE, VERIFY, MEASURE, DECIDE, DOC or FIND), what the user heard that it may explain, and an evidence column. Add a report's rows the moment it lands, before the next agent starts. Order the rows by what is likely to be heard first. A row is closed only with its evidence: the test, the measurement or the commit. A finding left out stays in the list, with why, so nobody adds it back by mistake.

Never do:
- Guess a value, or fill one in from a "typical" circuit. Write `[?]` with the tile instead.
- Read a sheet from its OCR text, or at screen size only.
- Leave out a hand note, a part marked "not used" or an option: they explain units that differ.
- Copy a datasheet, a manual page or an image into the repo. Link the source, and keep the file outside.
- Write a report, netlist or chip page into the project.
- Call a sheet read while its "Not read" list has rows nobody followed up.
- Drop a finding because it looks small, or leave it only inside its report: a finding not in the change order is lost by the time the code is changed.

A diagram, in the form the reports use:

```mermaid
flowchart LR
  VCO1[U1 CEM3374 VCO 1] -- SAW1 --> MIX[UX15 TL082 mixer]
  VCO2[U1 CEM3374 VCO 2] -- PULSE2 --> MIX
  MIX -- VCF IN --> VCF[UX10 CEM3372 VCF]
  VCF -- "VCF OUT, CX48 2.2 uF" --> VCA[CEM3372 VCA]
  VCA --> J1[(J1 pin 4 VOICE OUT)]
```

## Files beside it

- [reading-heuristics.md](../../../../packs/reverse-engineering/skills/read-a-circuit-diagram/reading-heuristics.md)
