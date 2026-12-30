// needs: which packs a project needs, by mechanical true/false tests each pack.json states ("detect"), and what an installed pack still
// lacks ("reports"). The catalog of both is generated from the pack.json files (needs-catalog.mts), so a project knows every pack
// without the kit at hand. Read by the pack-needs hook and by `claude-packs decline`.
//   demanded(project, catalog)    packs not installed, not declined, that a file, a file's content or a layout fact calls for
//   asked(project, catalog, words)  those a prompt's words name: they only ask
//   callsFor(project, catalog, path)  those a path about to be written calls for
//   waiting(project, catalog)     installed gates whose first report does not exist yet
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readText } from './files.mts';
import { gitRun } from './git-run.mts';
import { matchesAny } from './glob.mts';
import { readJson } from './json.mts';

/** `files` and `contains` are facts of the tree, `layout` of layout.json (`a.b` present, or `a.b=value`), `asks` words of a prompt. */
export interface Detect { files?: string[]; contains?: { files: string; pattern: string }[]; layout?: string[]; asks?: string[] }
/** `reports`: per held gate, the globs (or `layout:<key>`) of which one must exist. */
export interface PackNeed { fits: string[]; detect: Detect; reports?: Record<string, string[]> }
export interface Catalog { packs: Record<string, PackNeed>; always: Record<string, string[]> }
export interface Needed { pack: string; why: string }
export interface Project { root: string; installed: ReadonlySet<string>; declined: ReadonlySet<string>; configuration: string; files: () => readonly string[] }

export const DECLINED = join('.claude', 'declined-packs.json');
const MOST_READ = 40;
const INSTALLED = /(^|\/)(\.claude|node_modules)\//;

interface LockPacks { packs?: string[]; configuration?: string }

/** The project at `root`: what its lock and layout say is installed, what was declined, and its tracked files. */
export function projectOf(root: string, catalog: Catalog): Project {
  const lock = readJson<LockPacks>(join(root, '.claude', 'claude-packs.lock.json')) ?? {};
  const layout = readJson<{ configuration?: string }>(join(root, '.claude', 'layout.json')) ?? {};
  const configuration = layout.configuration ?? lock.configuration ?? 'base';
  let files: string[] | null = null;
  return {
    root, configuration,
    installed: new Set(['base', ...(lock.packs ?? []), ...(catalog.always[configuration] ?? [])]),
    declined: new Set(Object.keys(readJson<Record<string, string>>(join(root, DECLINED)) ?? {})),
    files: () => files ??= gitRun(['ls-files', '-z'], { cwd: root, env: process.env, timeoutMs: 5000 }).stdout.split('\0')
      .filter((f) => f && !INSTALLED.test(f)),
  };
}

/** The packs this project could still take: not installed, not declined, and fitting its configuration. */
const open = (project: Project, catalog: Catalog): [string, PackNeed][] => Object.entries(catalog.packs)
  .filter(([name, need]) => !project.installed.has(name) && !project.declined.has(name) && need.fits.includes(project.configuration));

function layoutFact(root: string, fact: string): boolean {
  const [path = '', want] = fact.split('=');
  let at: unknown = readJson(join(root, '.claude', 'layout.json'));
  for (const key of path.split('.')) at = at !== null && typeof at === 'object' ? (at as Record<string, unknown>)[key] : undefined;
  return want === undefined ? at !== undefined : String(at) === want;
}

/** The first evidence that the tree calls for a pack, or null. */
function evidence(project: Project, { files = [], contains = [], layout = [] }: Detect): string | null {
  const fact = layout.find((f) => layoutFact(project.root, f));
  if (fact) return `layout.json has ${fact}`;
  if (files.length) {
    const hit = project.files().find((f) => matchesAny(f, files));
    if (hit) return `the file ${hit}`;
  }
  for (const test of contains) {
    const pattern = new RegExp(test.pattern);
    const hit = project.files().filter((f) => matchesAny(f, [test.files])).slice(0, MOST_READ)
      .find((f) => pattern.test(readText(join(project.root, f)) ?? ''));
    if (hit) return `what ${hit} holds`;
  }
  return null;
}

export const demanded = (project: Project, catalog: Catalog): Needed[] => open(project, catalog).flatMap(([pack, need]) => {
  const why = evidence(project, need.detect);
  return why === null ? [] : [{ pack, why }];
});

export const asked = (project: Project, catalog: Catalog, words: string): Needed[] => open(project, catalog).flatMap(([pack, need]) => {
  const hit = (need.detect.asks ?? []).map((a) => new RegExp(a, 'i').exec(words)).find(Boolean);
  return hit ? [{ pack, why: `the prompt says "${hit[0]}"` }] : [];
});

export const callsFor = (project: Project, catalog: Catalog, path: string): Needed[] => open(project, catalog)
  .filter(([, need]) => !INSTALLED.test(path) && matchesAny(path, need.detect.files ?? []) && !(need.detect.files ?? []).includes('**/*'))
  .map(([pack]) => ({ pack, why: `the file ${path} about to be written` }));

function exists(project: Project, report: string): boolean {
  if (report.startsWith('layout:')) return layoutFact(project.root, report.slice('layout:'.length));
  return existsSync(join(project.root, report)) || project.files().some((f) => matchesAny(f, [report]));
}

export const waiting = (project: Project, catalog: Catalog): string[] => [...project.installed].flatMap((pack) =>
  Object.entries(catalog.packs[pack]?.reports ?? {})
    .filter(([hook, any]) => existsSync(join(project.root, '.claude', hook)) && !any.some((r) => exists(project, r)))
    .map(([hook, any]) => `${pack}: ${hook.replace(/^hooks\/|\.mjs$/g, '')} waits for its first report (${any.join(' or ')})`));
