// The mock-up studio's routes (KWB-525): what the page and the CLI ask of the server, as functions of the studio and a request.
// The studio holds the state in memory and writes it whole after every change; the model is read from the project's files on each
// request, so a census edited while the server runs is what the next page view shows.
import { makerFault } from '../../hooks/lib/maker-names.mts';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { builtinChecks, projectChecks } from './mockup-checks.mts';
import type { Fault } from './mockup-checks.mts';
import { estimate, finish, generate, kindOf, newId, queueModels, settingsOf, takeNext } from './mockup-jobs.mts';
import type { Request, Result } from './mockup-jobs.mts';
import { loadModel } from './mockup-model.mts';
import type { Model, PageModel, Places } from './mockup-model.mts';
import { defaultSettings, modelsOf } from './mockup-openart.mts';
import { PARTS, SHARED, assemble, editPrompt, history, savePart, seedParts, seedWebPage } from './mockup-prompts.mts';
import type { PartName } from './mockup-prompts.mts';
import { exportPage, writeState } from './mockup-state.mts';
import type { ImageRec, Job, Shown, State } from './mockup-state.mts';

export interface Studio { root: string; places: Places; state: State; wake: () => void }
export type Body = Record<string, unknown>;
export interface Reply { status: number; json: unknown }
const ok = (json: unknown): Reply => ({ status: 200, json });
const no = (status: number, error: string): Reply => ({ status, json: { error } });
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const now = (): string => new Date().toISOString();
export const imagesDir = (s: Studio): string => join(s.root, s.places.images);

/** The model with every page's parts seeded; the state is saved when a seed was written. */
export function modelOf(s: Studio): Model {
  const model = loadModel(s.root, s.places);
  const before = JSON.stringify(s.state.parts);
  seedParts(model, { synth: s.state.synth, maker: s.state.maker }, now(), s.state.parts);
  for (const page of s.state.webPages) seedWebPage(s.state.parts, page, now());
  if (JSON.stringify(s.state.parts) !== before) save(s);
  return model;
}
export const save = (s: Studio): void => writeState(join(s.root, s.places.state), s.state);

const pageOf = (s: Studio, model: Model, name: string): PageModel | null =>
  model.pages.find((p) => p.name === name) ?? (s.state.webPages.includes(name) ? { name, mode: null, tab: name, sections: [], controls: 0 } : null);

function faultsOf(s: Studio, model: Model, page: PageModel): { prompt: string; faults: Fault[] } {
  const { text, pieces } = assemble(s.state.parts, page.name, { synth: s.state.synth, maker: s.state.maker });
  const faults = s.places.check ? projectChecks(s.root, s.places.check, page.name, text)
    : builtinChecks({ pieces, page, model, exempt: s.places.exempt, maxLabel: s.places.maxLabel, synth: s.state.synth });
  // a maker's name is refused whatever the project's checker or its switched-off checks say (rule no-maker-name-printed)
  const maker = makerFault(text);
  return { prompt: text, faults: [...(maker ? [{ check: 'maker-name', text: maker }] : []), ...faults.filter((f) => !s.places.off.includes(f.check))] };
}

export function stateView(s: Studio): Reply {
  const model = modelOf(s);
  const names = [...model.pages.map((p) => p.name), ...s.state.webPages];
  const pages = names.map((name) => {
    const page = pageOf(s, model, name);
    const imgs = s.state.images.filter((i) => i.page === name);
    const shown = Object.values(s.state.shown[name] ?? {}).filter((v) => v === 'shown').length;
    return { name, kind: kindOf(s.state, name), controls: page?.controls ?? 0, shown, faults: page ? faultsOf(s, model, page).faults.length : 0,
      approved: imgs.filter((i) => i.status === 'approved').length, pending: imgs.filter((i) => i.status === 'pending').length, base: s.state.bases[name] ?? null };
  });
  const models = s.state.openart.models;
  const defaults = models.length ? { edit: defaultSettings(models, 'edit'), web: defaultSettings(models, 'web') } : null;
  return ok({ synth: s.state.synth, maker: s.state.maker, pages, defaults, models, modelsAt: s.state.openart.at, style: s.state.style,
    unknown: model.unknown, unplaced: model.unplaced.length, open: s.state.jobs.filter((j) => j.status === 'queued' || j.status === 'taken') });
}

export function pageView(s: Studio, name: string): Reply {
  const model = modelOf(s);
  const page = pageOf(s, model, name);
  if (!page) return no(404, `no page "${name}"`);
  const shown = s.state.shown[name] ?? {};
  const parts = Object.fromEntries(PARTS.map((part) => {
    const own = history(s.state.parts, name, part);
    const shared = SHARED.includes(part) ? history(s.state.parts, null, part) : [];
    return [part, { scope: SHARED.includes(part) ? (own.length ? 'override' : 'shared') : 'page', versions: own.length || !SHARED.includes(part) ? own : shared, shared }];
  }));
  const settings = settingsOf(s.state, name);
  const checked = faultsOf(s, model, page);
  exportPage(s.root, s.places, name, checked.prompt, s.state);
  return ok({ ...page, kind: kindOf(s.state, name), header: model.header, parts, ...checked,
    sections: page.sections.map((sec) => ({ ...sec, controls: sec.controls.map((c) => ({ ...c, shown: shown[c.key] ?? null })) })),
    images: s.state.images.filter((i) => i.page === name), base: s.state.bases[name] ?? null, style: s.state.style,
    settings: typeof settings === 'string' ? null : settings, settingsProblem: typeof settings === 'string' ? settings : null });
}

export function savePartRoute(s: Studio, b: Body): Reply {
  const part = str(b['part']) as PartName;
  if (!PARTS.includes(part)) return no(400, `no part "${part}"`);
  const page = str(b['page']) || null;
  if (page === null && !SHARED.includes(part)) return no(400, `${part} is a page's own part: name the page`);
  const model = modelOf(s);
  savePart(s.state.parts, b['shared'] === true ? null : page, part, str(b['text']), str(b['note']) || 'edited in the studio', now());
  save(s);
  const target = page ?? model.pages[0]?.name;
  const view = target ? pageOf(s, model, target) : null;
  const result = view ? faultsOf(s, model, view) : { prompt: '', faults: [] };
  if (view) exportPage(s.root, s.places, view.name, result.prompt, s.state);
  return ok(result);
}

const VERDICTS = ['pending', 'approved', 'declined'];
const SHOWN = ['shown', 'missing', 'wrong'];
export function imageRoute(s: Studio, b: Body): Reply {
  const img = s.state.images.find((i) => i.id === str(b['id']));
  if (!img || !VERDICTS.includes(str(b['status']))) return no(400, 'an image id and a status: pending, approved or declined');
  img.status = str(b['status']) as ImageRec['status'];
  if (img.status !== 'approved' && s.state.style === img.id) s.state.style = null;
  if (img.status !== 'approved' && s.state.bases[img.page] === img.id) delete s.state.bases[img.page];
  save(s);
  return ok(img);
}

/** The approved style picture every later page attaches, or a page's base picture its edits change: both must be approved. */
export function pinRoute(s: Studio, b: Body, what: 'style' | 'base'): Reply {
  const id = b['id'] === null ? null : str(b['id']);
  const img = s.state.images.find((i) => i.id === id);
  if (id !== null && img?.status !== 'approved') return no(409, 'approve the picture first');
  if (what === 'style') s.state.style = id;
  else if (img) s.state.bases[img.page] = img.id;
  else delete s.state.bases[str(b['page'])];
  save(s);
  return ok({ style: s.state.style, bases: s.state.bases });
}

/** A picture from disk as the style reference (the user's own approved picture): copied in, recorded approved, no remote address. */
export function styleFileRoute(s: Studio, b: Body): Reply {
  const file = str(b['file']);
  if (!file || !existsSync(file)) return no(400, `no picture at ${file}`);
  const id = newId('img');
  mkdirSync(imagesDir(s), { recursive: true });
  copyFileSync(file, join(imagesDir(s), `${id}${extname(file) || '.png'}`));
  const settings = { model: '', aspect: '', resolution: '', quality: '' };
  s.state.images.push({ id, page: str(b['page']) || '(style)', job: '', mode: 'page', action: 'from disk', section: null, change: null, prompt: '', settings,
    references: [], file: `${id}${extname(file) || '.png'}`, url: str(b['url']) || null, status: 'approved', parent: null, credits: null, at: now() });
  s.state.style = id;
  save(s);
  return ok({ style: id });
}

export function shownRoute(s: Studio, b: Body): Reply {
  const page = str(b['page']);
  const value = str(b['value']);
  if (!page || !str(b['key'])) return no(400, 'a page and a control key');
  const marks = { ...s.state.shown[page] };
  if (SHOWN.includes(value)) marks[str(b['key'])] = value as Shown; else delete marks[str(b['key'])];
  s.state.shown[page] = marks;
  save(s);
  return ok(marks);
}

const requestOf = (b: Body): Request => ({
  page: str(b['page']), mode: b['mode'] === 'edit' ? 'edit' : 'page', ...(str(b['section']) ? { section: str(b['section']) } : {}),
  ...(str(b['change']) ? { change: str(b['change']) } : {}), ...(typeof b['confirmCredits'] === 'number' ? { confirmCredits: b['confirmCredits'] } : {}),
  ...(b['settings'] && typeof b['settings'] === 'object' ? { settings: b['settings'] as Request['settings'] } : {}),
});

export function jobRoute(s: Studio, b: Body, kind: 'estimate' | 'generate'): Reply {
  const model = modelOf(s);
  const out = (kind === 'estimate' ? estimate : generate)(s.state, model, imagesDir(s), requestOf(b));
  if (!out.ok) return no(out.status, out.error);
  save(s);
  if (out.job) s.wake();
  return ok(out.credits !== undefined ? { credits: out.credits } : { job: out.job });
}

export function doneRoute(s: Studio, id: string, b: Body): Reply {
  const images = Array.isArray(b['images']) ? (b['images'] as Body[]).map((i) => ({ file: str(i['file']), url: str(i['url']) || null })) : undefined;
  const job = s.state.jobs.find((j) => j.id === id);
  if (job?.type === 'models' && !b['error']) return modelsRoute(s, b, job);
  const result: Result = { ...(typeof b['credits'] === 'number' ? { credits: b['credits'] } : {}), ...(images ? { images } : {}), ...(str(b['error']) ? { error: str(b['error']) } : {}) };
  const out = finish(s.state, imagesDir(s), id, result);
  if (!out.ok) return no(out.status, out.error);
  save(s);
  return ok({ job: out.job });
}

export function modelsRoute(s: Studio, b: Body, job?: Job): Reply {
  const models = modelsOf(b['models']);
  if (!models.length) return no(400, 'models: a list of { id, name, aspects, resolutions, qualities } from openart_model_list and openart_model_form_get');
  s.state.openart = { ...s.state.openart, models, at: now() };
  for (const j of s.state.jobs) if (j.type === 'models' && (j.status === 'queued' || j.status === 'taken' || j === job)) j.status = 'done';
  save(s);
  return ok({ models: models.length });
}

export function refreshModels(s: Studio): Reply { const job = queueModels(s.state); save(s); s.wake(); return ok({ job }); }

export function webPageRoute(s: Studio, b: Body): Reply {
  const name = str(b['name']).trim();
  if (!name) return no(400, 'a web page has a name');
  if (!s.state.webPages.includes(name)) s.state.webPages.push(name);
  s.state.kinds[name] = 'web';
  seedWebPage(s.state.parts, name, now());
  save(s);
  return ok({ name });
}

export function settingsRoute(s: Studio, b: Body): Reply {
  if (str(b['synth'])) s.state.synth = str(b['synth']);
  if (str(b['maker'])) s.state.maker = str(b['maker']);
  if (str(b['page']) && (b['kind'] === 'edit' || b['kind'] === 'web')) s.state.kinds[str(b['page'])] = b['kind'];
  save(s);
  return ok({ synth: s.state.synth, maker: s.state.maker });
}

export function requeueRoute(s: Studio, id: string): Reply {
  const job = s.state.jobs.find((j) => j.id === id);
  if (!job || job.status === 'done') return no(409, 'only a job not done is queued again');
  job.status = 'queued'; job.error = null;
  save(s); s.wake();
  return ok({ job });
}

export const nextJob = (s: Studio): Job | null => { const job = takeNext(s.state); if (job) save(s); return job; };

/** The edit-a-picture prompt a section and a change make, with its checks, before anything is sent. */
export function editPreview(s: Studio, name: string, section: string, change: string): Reply {
  const model = modelOf(s);
  const page = pageOf(s, model, name);
  if (!page) return no(404, `no page "${name}"`);
  const prompt = editPrompt(section, change);
  const faults = builtinChecks({ pieces: [{ part: 'edit', text: prompt }], page, model, exempt: s.places.exempt, maxLabel: s.places.maxLabel, synth: s.state.synth, edit: true });
  return ok({ prompt, faults });
}
