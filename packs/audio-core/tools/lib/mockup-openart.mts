// The OpenArt side of the mock-up studio (KWB-525): the models, sizes and qualities are the server's own lists (openart_model_list and
// openart_model_form_get, posted by the session), never a list written here. Defaults, the user's decision of 2026-12-26: an edit
// page is 16:9 at 4K on the newest Nano Banana model the list holds; a web page is the tall 9:16 full-page capture (2K, the user's
// ui-mockup skill's size for a design reference). A model the list lacks is never chosen.

export interface ModelInfo { id: string; name: string; aspects: string[]; resolutions: string[]; qualities: string[] }
export interface Settings { model: string; aspect: string; resolution: string; quality: string }
export type PageKind = 'edit' | 'web';

const NANO = /nano[\s_-]*banana/i;
/** How new a Nano Banana model is: its number (3 over 2), Pro between 2 and 3 (the ui-mockup skill rates it above 2 for printed
 *  text), a lite or flash form a little below its number. */
function newness(m: ModelInfo): number {
  const text = `${m.id} ${m.name}`.toLowerCase();
  const after = text.slice(text.search(NANO));
  const n = /banana[\s_-]*(\d+(?:\.\d+)?)/.exec(after);
  const base = n ? Number(n[1]) : /\bpro\b/.test(after) ? 2.5 : 1;
  return base + (n && /\bpro\b/.test(after) ? 0.5 : 0) - (/\b(lite|flash|mini)\b/.test(after) ? 0.25 : 0);
}

/** The newest Nano Banana model the server lists, or null when it lists none (then the user picks; nothing is assumed). */
export function pickDefaultModel(models: readonly ModelInfo[]): ModelInfo | null {
  const family = models.filter((m) => NANO.test(m.id) || NANO.test(m.name));
  return [...family].sort((a, b) => newness(b) - newness(a))[0] ?? null;
}

const pick = (list: readonly string[], want: string): string => (list.includes(want) || !list.length ? want : list.at(-1) ?? want);
const rank = (r: string): number => Number(/(\d+(?:\.\d+)?)/.exec(r)?.[1] ?? 0) * (/k/i.test(r) ? 1000 : 1);

/** A page kind's default settings from the server's lists: the aspect and size the decision names, or the nearest the model has. */
export function defaultSettings(models: readonly ModelInfo[], kind: PageKind): Settings | null {
  const m = pickDefaultModel(models);
  if (!m) return null;
  const aspect = kind === 'edit' ? '16:9' : '9:16';
  const want = kind === 'edit' ? '4K' : '2K';
  const sizes = [...m.resolutions].sort((a, b) => rank(a) - rank(b));
  const resolution = sizes.includes(want) || !sizes.length ? want : sizes.filter((s) => rank(s) <= rank(want)).at(-1) ?? sizes[0] ?? want;
  return { model: m.id, aspect: pick(m.aspects, aspect), resolution, quality: m.qualities.at(-1) ?? '' };
}

/** Why settings are not the server's own, or null: a model it lists, and an aspect, size and quality that model offers. */
export function settingsFault(models: readonly ModelInfo[], s: Settings): string | null {
  const m = models.find((x) => x.id === s.model);
  if (!m) return `the model "${s.model}" is not in OpenArt's list: refresh the models`;
  if (m.aspects.length && !m.aspects.includes(s.aspect)) return `${m.name} has no aspect ${s.aspect} (${m.aspects.join(', ')})`;
  if (m.resolutions.length && !m.resolutions.includes(s.resolution)) return `${m.name} has no size ${s.resolution} (${m.resolutions.join(', ')})`;
  if (m.qualities.length && !m.qualities.includes(s.quality)) return `${m.name} has no quality ${s.quality} (${m.qualities.join(', ')})`;
  return null;
}

/** The key a cost is kept under: the same settings and action cost the same. */
export const costKey = (s: Settings, action: string): string => [s.model, s.aspect, s.resolution, s.quality, action].join('|');

/** The models a session posts, made sure of their shape (an id and lists of strings). */
export function modelsOf(raw: unknown): ModelInfo[] {
  if (!Array.isArray(raw)) return [];
  const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  return raw.flatMap((r: unknown) => {
    if (r === null || typeof r !== 'object') return [];
    const o = r as Record<string, unknown>;
    const id = typeof o['id'] === 'string' ? o['id'] : '';
    return id ? [{ id, name: typeof o['name'] === 'string' ? o['name'] : id, aspects: list(o['aspects']), resolutions: list(o['resolutions']), qualities: list(o['qualities']) }] : [];
  });
}
