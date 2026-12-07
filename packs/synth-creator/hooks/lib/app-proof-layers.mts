// E of app-proof: a full-window layer (EDIT, SETTINGS, any layer over the whole editor) takes the window (KWB-379). The panel
// may have another shape (a rack front, a panel with a keyboard), so the window opens the layer at an exact 16:9, its aspect
// locked while the layer shows, as wide as the panel's window was unless the display holds less, clamped to the layer's own
// limits; closing it gives back the panel's window size and resize limits. A report names each layer:
//   "layers": { "edit": { "before": {w,h,min,max}, "display": {w,h}, "limits": {min:{w}, max:{w}}, "open": {w,h,aspect_locked}, "after": {w,h,min,max} } }
// Each layer also names the way back (KWB-427): "return": { "control": "SOUND tab", "through": "peer" }, the control the layer was closed by,
// pressed through the window's peer; a layer the harness closed by a call, or one with no control to close it, is the user's trap.
// A project with no layer yet gives "none": "[deferred] why" and an empty "layers".
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const sized = (v: unknown): v is { w: number; h: number } => isObj(v) && num(v['w']) && num(v['h']);
const TAGGED = /^\s*\[[^\]]+\]\s*\S/;
const width = (limits: unknown, key: string): number | undefined => {
  const box = isObj(limits) && isObj(limits[key]) ? limits[key] : {};
  return num(box['w']) ? box['w'] : undefined;
};

/** The width a layer's window is due: the panel's, held to what the display holds at 16:9, then to the layer's own limits. */
export const dueWidth = (before: number, display: { w: number; h: number }, limits: unknown): number => {
  const held = Math.min(before, display.w, Math.floor((display.h * 16) / 9));
  return Math.max(width(limits, 'min') ?? 0, Math.min(width(limits, 'max') ?? Infinity, held));
};

/** Why one layer's before, open and after break the law, or null. */
function layerFault(name: string, r: Obj): string | null {
  const { before, after, open, display } = r;
  if (!sized(before) || !sized(display) || !sized(open) || !sized(after)) return `${name}: it needs "before", "display", "open" and "after", each { w, h } (the panel's window, the display, the layer's window, the panel's window after closing)`;
  const due = dueWidth(before.w, display, r['limits']);
  const same = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const back = isObj(r['return']) ? r['return'] : {};
  if (typeof back['control'] !== 'string' || !back['control'] || back['through'] !== 'peer') return `${name}: it has no way back by its own control: close it by pressing a control of the layer through the window's peer ("return": { "control": "<its name>", "through": "peer" }), never by a call`;
  const [o, a, b] = [open as Obj, after as Obj, before as Obj];
  if (Math.abs(open.h - (open.w * 9) / 16) > 1) return `${name}: opened at ${open.w} x ${open.h}, not an exact 16:9 (one pixel allowed): a layer drawn in the panel's own window has the wrong shape`;
  if (o['aspect_locked'] !== true) return `${name}: its aspect was not locked to 16:9 while the layer showed ("open.aspect_locked": true)`;
  if (Math.abs(open.w - due) > 1) return `${name}: opened ${open.w} wide, but ${due} was due: as wide as the panel's window was (${before.w}), unless the display holds less (${display.w} x ${display.h} at 16:9) or the layer's limits say so`;
  if (after.w !== before.w || after.h !== before.h) return `${name}: closed at ${after.w} x ${after.h}, not the panel's ${before.w} x ${before.h}`;
  if (!same(a['min'], b['min']) || !same(a['max'], b['max'])) return `${name}: the panel's resize limits did not come back after closing (min and max of "after" equal "before")`;
  return null;
}

/** E: every layer takes the window at 16:9 and gives the panel's size back (KWB-379). `wanted` are the layers the project owes. */
export function layers(r: Obj, wanted: readonly string[]): string | null {
  const rows = isObj(r['layers']) ? r['layers'] : {};
  const named = Object.keys(rows);
  if (!named.length) return typeof r['none'] === 'string' && TAGGED.test(r['none']) ? null : 'it measured no layer ("layers": { "edit": ..., "settings": ... }); a synth with none yet says "none": "[deferred] why"';
  const absent = wanted.find((n) => !isObj(rows[n]));
  if (absent) return `it has no "${absent}" layer`;
  return named.map((n) => layerFault(n, isObj(rows[n]) ? rows[n] : {})).find((f): f is string => f !== null) ?? null;
}
