// What a commit of a synth project is about, for scripts/work-hours.mts: what its subject says first, and where it says nothing, the files
// it changed. A folder alone is not enough: a filter lives in an engine, on an editor page and in a gate as well as in src/dsp/filter.

export const TOPIC = {
  filters: 'Filters and amp', modulation: 'Envelopes, LFOs and modulation', effects: 'Effects', engines: 'Sound engines and oscillators',
  routing: 'Voices, MIDI and routing', panel: 'Panel and screens', params: 'Parameters and presets', bugs: 'Fixing logged bugs',
  tests: 'Tests', rest: 'Planning, notes and the rest',
} as const;
export type Topic = (typeof TOPIC)[keyof typeof TOPIC];
type Row = readonly [Topic, RegExp];

/** The first tier with a match wins; a subject that names two topics of one tier is shared between them. */
const SAID: readonly (readonly Row[])[] = [
  [
    [TOPIC.filters, /\b(filters?|tvf|cutoff|resonan\w*|ladder|cosm|comb)\b/i],
    [TOPIC.modulation, /\b(envelopes?|env|lfos?|modulat\w*|mod (matrix|grid|wheel)|matrix|step mod\w*|tva|adsr)\b/i],
    [TOPIC.effects, /\b(effects?|fx|mfx|reverb|hall|chorus|delay|vocoder|distortion|phaser|flanger|eq|multitap)\b/i],
    [TOPIC.engines, /\b(oscillators?|osc|pcm|variphrase|ap ?-?(synth|engine)|analog|waveforms?|wavetables?|noise|dsp ?voice|engines?)\b/i],
  ],
  [
    [TOPIC.routing, /\b(midi|voices?|arp\w*|routing|routes?|polyphony|sysex|clock|transport|keyboard)\b/i],
    [TOPIC.params, /\b(param\w*|presets?|patch\w*|banks?|nvram)\b/i],
    [TOPIC.panel, /\b(panel|screens?|pages?|editor|knobs?|ui|layout|cards?|buttons?|lcd|leds?|lamps?|popups?|standalone)\b/i],
  ],
  [[TOPIC.tests, /\b(gates?|tests?|bench\w*|plants?|oracle)\b/i]],
];

const CHANGED: readonly Row[] = [
  [TOPIC.filters, /^src\/.*(filter|cosm|comb)|^src\/dsp\/(eq|tva|limiter|pan)/i],
  [TOPIC.modulation, /^src\/.*(envelope|lfo|modulat|matrix|stepmod|modgrid)|^src\/dsp\/(mod|smooth)/i],
  [TOPIC.effects, /^src\/dsp\/(fx|reverb|chorus|delay|delayline|vocoder|distortion|sends|tonefx)/],
  [TOPIC.engines, /^src\/(engines\/|dsp\/(oscillator|wsp|convert|rateconvert|hostrate|oversample))/],
  [TOPIC.routing, /^src\/audio\//],
  [TOPIC.params, /^src\/(params|model)\//],
  [TOPIC.panel, /^src\/(app|ui)\/|^panel\//],
  [TOPIC.tests, /^(tests|bench)\//],
];

const FIXED = /\bfix(ed|es)?\b/i;
const BUG_ID = /\b(B|KF|BUG)-\w*\d+/;

/** One file a commit changed, and by how many lines. */
export interface Change { file: string; lines: number }

function byFiles(changes: readonly Change[]): Map<Topic, number> {
  const shares = new Map<Topic, number>();
  for (const { file, lines } of changes) {
    const topic = CHANGED.find(([, re]) => re.test(file))?.[0];
    if (topic !== undefined) shares.set(topic, (shares.get(topic) ?? 0) + lines);
  }
  if (shares.size > 1) shares.delete(TOPIC.tests);   // a gate written with its code is part of that work
  return shares;
}

/** What a commit's time is shared between, by weight; the planning row where neither its subject nor its files name a topic. In an effects
 *  unit the engines are its effects. */
export function topicsOf(subject: string, changes: readonly Change[], effectsUnit = false): Map<Topic, number> {
  if (FIXED.test(subject) && BUG_ID.test(subject)) return new Map([[TOPIC.bugs, 1]]);
  const said = SAID.map((tier) => tier.filter(([, re]) => re.test(subject)).map(([topic]) => topic)).find((found) => found.length > 0) ?? [];
  const files = byFiles(changes);
  const onlyTests = said.every((topic) => topic === TOPIC.tests);
  const shares = said.length > 0 && (!onlyTests || files.size === 0) ? new Map<Topic, number>(said.map((topic) => [topic, 1])) : files;
  if (effectsUnit && shares.has(TOPIC.engines)) {
    shares.set(TOPIC.effects, (shares.get(TOPIC.effects) ?? 0) + (shares.get(TOPIC.engines) ?? 0));
    shares.delete(TOPIC.engines);
  }
  return [...shares.values()].some((v) => v > 0) ? shares : new Map([[TOPIC.rest, 1]]);
}
