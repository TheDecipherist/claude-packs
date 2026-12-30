// What the follows and controls reports may also say, kept apart from app-proof-report.mts: each key is judged when the report
// holds it, and owed unless the layout turns it off with a reason (KWB-626: `appProof.follows.entries`, `.pictures`, `appProof.controls.reset`).
//   follows.entries  (KWB-505): every patch-change entry point (header arrows, arrow keys, browser, program change) goes through ONE
//                    function, `{ "<entry>": { "via": "<function>" } }`, all equal; a step moves from the REMEMBERED place of the last
//                    load (its bank and index), never a guess from a program number or a hash of the bytes, so a step after a load
//                    from a non-factory bank stays in that bank: `"step": { "place": "remembered", "bank_kept": true }`.
//   follows.pictures (KWB-510): a drawn picture of a parameter (routing diagram, scene card, knob drawing) reads that parameter:
//                    `{ "<picture>": { "parameter": "<id>", "changed": true } }`, the parameter moved through its real input.
//   controls.reset   (KWB-509): a double click on one control of each template, moved off its default first, gives the parameter's
//                    default (INIT's value), never the value it was bound or last loaded with: `templates.<t>.reset: "default"`.
//   controls.display (KWB-578, KWB-579): owed unless the layout turns it off (KWB-626): no control shows its raw stored number where its
//                    display law says otherwise, a centred ring lights from its zero, and a modulated or automated control shows the
//                    applied value on its own ring (KWB-580): `"display": { "raw_shown": 0, "centred_ring": "zero", "mod_ring": "live" }`.
import type { Proof } from './app-proof-report.mts';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v);
const listed = (names: readonly string[]): string => names.map((n) => `"${n}"`).join(', ');
const NONE = /^none:\s*\[(gap|deferred)\]\s*\S/;
const seen = (r: Obj, plant: string): boolean => isObj(r['plants']) && r['plants'][plant] === 'red';
const unseen = (r: Obj, plants: readonly string[]): string | null => {
  const miss = plants.filter((p) => !seen(r, p));
  return miss.length ? `its gate was not seen red on ${listed(miss)} ("plants"): a gate never seen to fail proves nothing` : null;
};

/** A report key the layout owes is absent, or present and not judged here: null when it passes. */
function owed(r: Obj, key: string, on: boolean): string | null | 'judge' {
  const v = r[key];
  if (v === undefined) return on ? `it has no "${key}" and the layout owes it (layout appProof): say "none: [deferred] why" where the unit has none` : null;
  return typeof v === 'string' ? (NONE.test(v) ? null : `"${key}" says "${v}": a string must read "none: [gap|deferred] why"`) : 'judge';
}

/** KWB-505: one function loads a patch, whichever entry point asks; a step moves from the remembered place. */
export function entriesFault(r: Obj, proof: Proof): string | null {
  const o = owed(r, 'entries', proof.entries);
  if (o !== 'judge') return o;
  const rows = isObj(r['entries']) ? Object.entries(r['entries']) : [];
  const vias = rows.map(([e, v]) => [e, isObj(v) && typeof v['via'] === 'string' ? v['via'] : ''] as const);
  const unnamed = vias.filter(([, v]) => !v).map(([e]) => e);
  const fns = [...new Set(vias.map(([, v]) => v).filter(Boolean))];
  const step = isObj(r['step']) ? r['step'] : {};
  return unnamed.length ? `entry point ${listed(unnamed)} names no function ("entries": { "<entry>": { "via": "<function>" } })`
    : rows.length < 2 ? 'it lists fewer than two patch-change entry points ("entries": the arrows, the browser, the program change)'
    : fns.length > 1 ? `the patch-change entry points do not share one load: they go through ${listed(fns)}; one function loads a patch (KWB-505)`
    : step['place'] !== 'remembered' ? 'a step did not move from the remembered place of the last load ("step.place": "remembered"): never guess it from a program number or a hash of the bytes'
    : step['bank_kept'] !== true ? 'a step after a load from a non-factory bank left that bank ("step.bank_kept": true)'
    : unseen(r, ['second-path', 'guessed-place']);
}

/** KWB-510: a picture of a parameter changes when the parameter is moved through its real input. */
export function picturesFault(r: Obj, proof: Proof): string | null {
  const o = owed(r, 'pictures', proof.pictures);
  if (o !== 'judge') return o;
  const rows = isObj(r['pictures']) ? Object.entries(r['pictures']) : [];
  const dead = rows.filter(([, v]) => !isObj(v) || typeof v['parameter'] !== 'string' || v['changed'] !== true).map(([p]) => p);
  return !rows.length ? 'it lists no drawn picture of a parameter ("pictures": { "<picture>": { "parameter", "changed": true } })'
    : dead.length ? `the picture ${listed(dead)} did not change when its parameter was moved through its real input, or names no parameter: a drawn control is a real control, a drawn state reads its parameter (KWB-510)`
    : unseen(r, ['static-picture']);
}

/** KWB-509: a double click returns a control, moved off its default first, to the parameter's default. */
export function resetFault(r: Obj, proof: Proof): string | null {
  const templates = isObj(r['templates']) ? Object.entries(r['templates']) : [];
  const walked = templates.filter(([, t]) => isObj(t) && t['reset'] !== undefined);
  if (!walked.length) return proof.reset ? 'no template walked a double click ("templates.<t>.reset": "default"); the layout owes it (appProof.controls.reset)' : null;
  const bad = walked.filter(([, t]) => !isObj(t) || t['reset'] !== 'default').map(([n]) => n);
  return bad.length ? `a double click on ${listed(bad)} did not return the parameter's default (INIT's value): it went to the value the control was bound or last loaded with (KWB-509)`
    : unseen(r, ['reset-to-bound-value']);
}

/** KWB-578 to KWB-580: a control shows its display law's text, a centred ring starts at its zero, a modulation ring is live. */
export function displayFault(r: Obj, proof: Proof): string | null {
  const o = owed(r, 'display', proof.display);
  if (o !== 'judge') return o;
  const d = isObj(r['display']) ? r['display'] : {};
  const [raw, ring, mod] = [d['raw_shown'], d['centred_ring'], d['mod_ring']];
  const set = (v: unknown): boolean => typeof v === 'string' && NONE.test(v);
  const plants = ['raw-value', ...(set(ring) ? [] : ['ring-from-start']), ...(set(mod) ? [] : ['static-mod-ring'])];
  return raw !== 0 ? `${String(raw)} controls show their raw stored number where the display law says otherwise ("display.raw_shown": 0, read from the launched app; KWB-579)`
    : ring !== 'zero' && !set(ring) ? `a centred control's ring does not light from its zero ("display.centred_ring": "zero", or "none: [gap|deferred] why"; it says "${String(ring)}"; KWB-578)`
    : mod !== 'live' && !set(mod) ? `a modulated or automated control does not show the applied value on its own ring ("display.mod_ring": "live", or "none: [gap|deferred] why"; it says "${String(mod)}"; KWB-580)`
    : unseen(r, plants);
}
