// The mock-up studio's tests share one small synth project (KWB-525): a census of two tables (a mode and the HEADER), with the label,
// start and source columns; a page map in both entry forms ("Section: a; b" and "Section > Name"); a shape with one many concept;
// a params.csv that maps two of the controls. `project()` writes it into a fresh folder and returns the folder.
import { fresh, join, put } from '../../kit-cli.mts';

export const CENSUS = `# A census {#census}

### VOICE {#census-voice}

| name | section | kind | range | label | start | source |
|---|---|---|---|---|---|---|
| Filter Cutoff Frequency | FLT Type | knob | 0-127 | CUTOFF | 127 | [MAN p.40] |
| Filter Resonance | FLT Type | knob | 0-127 | RESO | 0 | [MAN p.40] |
| Filter Type | FLT Type | choice | LPF24A, LPF24D, LPF12, HPF, BPF, BEF, LPF18, LPF6 | TYPE | LPF24A | [DATA p.36] |
| Element Switch | ELEMENT ON/OFF | switch | off, on | ON | on | [DATA p.35] |
| Element Level | OSC Out | knob | 0-127 | LEVEL | 100 | [DATA p.37] |
| Insertion | OSC Out | choice | thru, ins1, ins2 | INSERTION | ins1 | [DATA p.37] |
| Voice Name | GEN Name | text | 10 characters | NAME | Init Voice | [DATA p.33] |
| Volume | QED Level | knob | 0-127 | VOLUME | 100 | [DATA p.33] |
| Level | LFO | knob | 0-127 | LFO LEVEL | 64 | [MAN p.50] |

### HEADER {#census-header}

| name | section | kind | range | source |
|---|---|---|---|---|
| Master Volume | Header | knob | 0-127 | [MAN p.7] |
| PANEL | Header | switch | panel, edit | [MAN p.7] |
`;

export const PAGES = `# Pages {#pages}

| page | controls |
|---|---|
| VOICE SOUND | FLT Type: Filter Cutoff Frequency; Filter Resonance; Filter Type |
| VOICE SOUND | ELEMENT ON/OFF: Element Switch |
| VOICE SOUND | OSC Out > Element Level; Insertion |
| VOICE COMMON | GEN Name: Voice Name |
| VOICE COMMON | QED Level: Volume |
| VOICE COMMON | LFO > Level |
| HEADER | Header: Master Volume; PANEL |
`;

export const SHAPE = JSON.stringify({ concepts: { element: { shape: 'many', count: 4, words: ['element', 'elements'] } } });
export const PARAMS = 'id,block,name\nflt.cutoff,FLT Type,Filter Cutoff Frequency\nosc.level,OSC Out,Element Level\n';

/** A fresh synth project holding the census, pages, shape and params above; `without` leaves files out by their path. */
export function project(without: readonly string[] = []): string {
  const dir = fresh('mockup-');
  const files: Record<string, string> = {
    'docs/editor/census.md': CENSUS,
    'docs/editor/pages.md': PAGES,
    'design/shape.json': SHAPE,
    'data/params.csv': PARAMS,
    '.claude/layout.json': JSON.stringify({ name: 'TESTSYNTH' }),
  };
  for (const [rel, text] of Object.entries(files)) if (!without.includes(rel)) put(join(dir, rel), text);
  return dir;
}
