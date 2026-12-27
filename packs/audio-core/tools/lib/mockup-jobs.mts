// The mock-up studio's job queue (KWB-525): how a click in the page reaches the OpenArt MCP. An MCP tool is called only by Claude in
// the session, so the server never generates: it queues a job in the state, and the session's `mockup.mjs watch` (a background job
// that ends when a job is queued) hands it to Claude, who calls the OpenArt tools and posts the answer back (`mockup.mjs done`).
//   cost      openart_model_cost for the settings: every generation first shows its estimated credits (the user's credits are spent
//             only on their click, the decision of 2026-12-26); an answer is kept per settings and action.
//   generate  openart_generate_image with the job's prompt, settings and references, then openart_creation_wait; refused here until
//             the cost of the same settings is known and the click confirmed that very number.
//   models    openart_model_list and openart_model_form_get: the models, aspects, sizes and qualities the page offers.
// A page prompt attaches the approved style picture (one reference image, write-an-image-prompt rule 2); an edit attaches the page's
// approved base picture and asks for ONE section to change.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import type { Model } from './mockup-model.mts';
import { costKey, defaultSettings, settingsFault } from './mockup-openart.mts';
import type { PageKind, Settings } from './mockup-openart.mts';
import { assemble, editPrompt } from './mockup-prompts.mts';
import type { ImageRec, Job, Ref, State } from './mockup-state.mts';

export interface Request { page: string; mode?: 'page' | 'edit'; section?: string; change?: string; settings?: Partial<Settings>; confirmCredits?: number }
export type Outcome = { ok: true; job?: Job; credits?: number } | { ok: false; status: number; error: string };

let serial = 0;
export const newId = (prefix: string): string => `${prefix}-${Date.now().toString(36)}${(serial++).toString(36).padStart(2, '0')}`;
const fail = (status: number, error: string): Outcome => ({ ok: false, status, error });

export const kindOf = (state: State, page: string): PageKind => state.kinds[page] ?? (state.webPages.includes(page) ? 'web' : 'edit');

/** The settings of a request: the page kind's defaults from the server's lists, with what the click chose over them. */
export function settingsOf(state: State, page: string, given: Partial<Settings> = {}): Settings | string {
  const base = defaultSettings(state.openart.models, kindOf(state, page));
  if (!base) return 'no OpenArt model list yet: the session posts it (mockup.mjs models), or no Nano Banana model is in it';
  const s = { ...base, ...Object.fromEntries(Object.entries(given).filter(([, v]) => typeof v === 'string' && v)) } as Settings;
  return settingsFault(state.openart.models, s) ?? s;
}

const refOf = (state: State, imagesDir: string, role: Ref['role'], id: string | null | undefined): Ref[] => {
  const img = state.images.find((i) => i.id === id);
  return img ? [{ role, image: img.id, file: join(imagesDir, img.file), url: img.url }] : [];
};

/** What a request would send: the prompt, its one reference picture and the OpenArt action, or why it cannot be sent. */
export function draft(state: State, model: Model, imagesDir: string, req: Request): { prompt: string; references: Ref[]; action: string } | string {
  if (!model.pages.some((p) => p.name === req.page) && !state.webPages.includes(req.page)) return `no page "${req.page}"`;
  const vars = { synth: state.synth, maker: state.maker };
  if (req.mode === 'edit') {
    const base = state.bases[req.page];
    if (!base) return 'an edit changes the page\'s approved base picture: approve one and make it the base first';
    if (!req.section || !req.change?.trim()) return 'an edit names its section and the change';
    return { prompt: editPrompt(req.section, req.change), references: refOf(state, imagesDir, 'base', base), action: 'image2image' };
  }
  const references = refOf(state, imagesDir, 'style', state.style);
  return { prompt: assemble(state.parts, req.page, vars).text, references, action: references.length ? 'image2image' : 'text2image' };
}

function queue(state: State, type: Job['type'], req: Request | null, s: Settings | null, d: { prompt: string; references: Ref[]; action: string } | null, credits: number | null): Job {
  const job: Job = {
    id: newId('job'), type, status: 'queued', at: new Date().toISOString(), page: req?.page ?? null, mode: req?.mode ?? 'page',
    section: req?.section ?? null, change: req?.change ?? null, settings: s, action: d?.action ?? '', prompt: d?.prompt ?? '',
    references: d?.references ?? [], credits, error: null, images: [],
  };
  state.jobs.push(job);
  return job;
}

/** The estimated cost of a request: known (the credits), or asked of the session (a cost job, one per settings while it is open). */
export function estimate(state: State, model: Model, imagesDir: string, req: Request): Outcome {
  const s = settingsOf(state, req.page, req.settings);
  if (typeof s === 'string') return fail(409, s);
  const d = draft(state, model, imagesDir, req);
  if (typeof d === 'string') return fail(409, d);
  const known = state.openart.costs[costKey(s, d.action)];
  if (known !== undefined) return { ok: true, credits: known };
  const open = state.jobs.find((j) => j.type === 'cost' && (j.status === 'queued' || j.status === 'taken') && j.settings && costKey(j.settings, j.action) === costKey(s, d.action));
  return { ok: true, job: open ?? queue(state, 'cost', req, s, d, null) };
}

/** A generation, queued only when its cost is known and the click confirmed that number. */
export function generate(state: State, model: Model, imagesDir: string, req: Request): Outcome {
  const s = settingsOf(state, req.page, req.settings);
  if (typeof s === 'string') return fail(409, s);
  const d = draft(state, model, imagesDir, req);
  if (typeof d === 'string') return fail(409, d);
  const known = state.openart.costs[costKey(s, d.action)];
  if (known === undefined) return fail(409, 'the cost of these settings is not known yet: estimate first, so the credits are shown before they are spent');
  if (req.confirmCredits !== known) return fail(409, `the click confirmed ${String(req.confirmCredits)} credits, the estimate is ${known}: confirm the estimate shown`);
  return { ok: true, job: queue(state, 'generate', req, s, d, known) };
}

export const queueModels = (state: State): Job => state.jobs.find((j) => j.type === 'models' && j.status === 'queued') ?? queue(state, 'models', null, null, null, null);

/** The oldest queued job, marked taken. */
export function takeNext(state: State): Job | null {
  const job = state.jobs.find((j) => j.status === 'queued') ?? null;
  if (job) job.status = 'taken';
  return job;
}

export interface Result { credits?: number; images?: { file: string; url?: string | null }[]; error?: string }

/** The session's answer to a job: a cost kept, pictures copied into the references and recorded with the job's exact prompt. */
export function finish(state: State, imagesDir: string, id: string, result: Result): Outcome {
  const job = state.jobs.find((j) => j.id === id);
  if (!job) return fail(404, `no job ${id}`);
  if (result.error) { job.status = 'failed'; job.error = result.error; return { ok: true, job }; }
  if (job.type === 'cost') {
    if (typeof result.credits !== 'number' || !Number.isFinite(result.credits) || !job.settings) return fail(400, 'a cost job is answered with its credits');
    state.openart.costs[costKey(job.settings, job.action)] = result.credits;
    job.credits = result.credits;
  } else if (job.type === 'generate') {
    const images = result.images ?? [];
    if (!images.length || !job.settings || !job.page) return fail(400, 'a generate job is answered with its pictures');
    mkdirSync(imagesDir, { recursive: true });
    for (const img of images) {
      if (!existsSync(img.file)) return fail(400, `no picture at ${img.file}`);
      const rec: ImageRec = {
        id: newId('img'), page: job.page, job: job.id, mode: job.mode, action: job.action, section: job.section, change: job.change,
        prompt: job.prompt, settings: job.settings, references: job.references, file: '', url: img.url ?? null, status: 'pending',
        parent: job.mode === 'edit' ? job.references[0]?.image ?? null : null, credits: job.credits, at: new Date().toISOString(),
      };
      rec.file = `${rec.id}${extname(img.file) || '.png'}`;
      copyFileSync(img.file, join(imagesDir, rec.file));
      state.images.push(rec);
      job.images.push(rec.id);
    }
  }
  job.status = 'done';
  return { ok: true, job };
}
