// Reads the packs shipped in this npm package and plans which file goes where in a project.
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { notInstalled, readText, slash, walk } from '../packs/base/hooks/lib/files.mts';
import { readJson } from '../packs/base/hooks/lib/json.mts';
import type { Layout, PackManifest } from '../packs/base/hooks/lib/types.d.mts';

// A hook's file as a project holds it: the emitted .mjs (its .mts source never installs, d-2) or a Python hook (W2.5).
export const HOOK_FILE = /\.(?:mjs|py)$/;

export const PACKS_DIR: string = join(dirname(fileURLToPath(import.meta.url)), '..', 'packs');
const CLAUDE_DIRS = ['rules', 'checks', 'hooks', 'tools'];
// A tool's own config, read from the project's root: the project's once written, so a pack's file never replaces it.
const PROJECT_ROOT_FILES = [['clang-tidy', '.clang-tidy'], ['clippy.toml', 'clippy.toml']] as const;

/** One file the installer copies: where it is in the package and where it goes, relative to the project's root. */
export interface PlannedFile { src: string; rel: string; userOwned?: boolean }

/** What the planner reads of a layout: where skills go and what the project switched off. */
export type PlanLayout = Partial<Pick<Layout, 'folders' | 'disable'>>;

// Packs from a team's own repository (lib/custom-packs.mjs): name -> the folder it was fetched to.
const CUSTOM = new Map<string, string>();
export const registerPack = (name: string, folder: string): Map<string, string> => CUSTOM.set(name, folder);
export const customPacks = (): string[] => [...CUSTOM.keys()];
export const packRoot = (name: string): string => CUSTOM.get(name) ?? join(PACKS_DIR, name);

/** The stock packs of the package, then the custom ones registered. */
export function availablePacks(): string[] {
  return [...readdirSync(PACKS_DIR).filter((d) => existsSync(join(PACKS_DIR, d, 'pack.json'))), ...CUSTOM.keys()];
}

/** A pack's manifest. A custom pack's hooks are listed as opt-in. Throws on an unknown pack, or a pack.json that is not JSON. */
export function readPack(name: string): PackManifest {
  const file = join(packRoot(name), 'pack.json');
  if (!existsSync(file)) throw new Error(`unknown pack "${name}" (available: ${availablePacks().join(', ')})`);
  const pack = readJson<PackManifest>(file);
  if (pack === null) throw new Error(`pack ${name}: ${file} is not valid JSON`);
  // What the pack holds off, each piece with its reason (KWB-626): everything else of a pack is on.
  const off = Object.keys(pack.offByDefault ?? {});
  if (!CUSTOM.has(name)) return off.length ? { ...pack, optIn: [...(pack.optIn ?? []), ...off] } : pack;
  // A hook runs code on every tool call, so somebody else's hook is off until the project names it in "enable".
  const hooks = join(packRoot(name), 'hooks');
  return { ...pack, optIn: [...(pack.optIn ?? []), ...(existsSync(hooks) ? readdirSync(hooks).filter((f) => HOOK_FILE.test(f)).map((f) => `hooks/${f}`) : [])] };
}

// A pack's files as the installer copies them: never a byte-code cache, and never what only the kit's build reads (a .mts, a
// .d.mts, a source map, the build's memory: d-2, W2.3).
const packFiles = (dir: string): string[] => walk(dir, notInstalled);

/** A pack's files as the installer copies them. Skills go to the pack's own folder (lazy-loaded nested skills) when it declares one. */
export function planFiles(name: string, layout: PlanLayout): PlannedFile[] {
  const pack = readPack(name);
  const root = packRoot(name);
  const plan: PlannedFile[] = [];
  // A rule that states a hook's law ("# hook: <file>" in its frontmatter) goes where its hook goes: held or left out with it (0.10.0).
  const ruleHook = (src: string): string | undefined => (readText(src) ?? '').match(/^---\n(?:[^\n]*\n)*?# hook:\s*(\S+)\s*\n(?:[^\n]*\n)*?---/)?.[1];
  const off = (src: string): boolean => {
    const rel = relative(root, src);
    if (isDisabled(layout, rel)) return true;
    const hook = /^rules[\\/][^\\/]+\.md$/.test(rel) ? ruleHook(src) : undefined;
    return hook !== undefined && isDisabled(layout, `hooks/${hook}`);
  };
  for (const dir of CLAUDE_DIRS) {
    for (const src of packFiles(join(root, dir))) if (!off(src)) plan.push({ src, rel: join('.claude', relative(root, src)) });
  }
  const skillFolder = pack.skillsIn ? layout.folders?.[pack.skillsIn] : undefined;
  const skillBase = skillFolder ? join(skillFolder.path, '.claude') : '.claude';
  for (const src of packFiles(join(root, 'skills'))) if (!off(src)) plan.push({ src, rel: join(skillBase, relative(root, src)) });
  for (const [file, rel] of PROJECT_ROOT_FILES) if (existsSync(join(root, file))) plan.push({ src: join(root, file), rel, userOwned: true });
  return plan;
}

// Every hook script any pack ships (node .mjs or python3 .py), by file name. settings.json entries
// that run one of these are the package's; every other hook entry is the project's own.
export function kitHookScripts(): Set<string> {
  const out = new Set<string>();
  for (const name of availablePacks()) {
    const dir = join(PACKS_DIR, name, 'hooks');
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (HOOK_FILE.test(f)) out.add(f);
  }
  return out;
}

// layout.disable lists pack items a project switches off because it already has its own:
// "checks/one-seeded-random.json", "hooks/no-shipped-images.mjs", "rules/x.md", "skills/gpu-capture".
export function isDisabled(layout: Partial<Pick<Layout, 'disable'>>, packRel: string): boolean {
  const p = slash(packRel);
  return (layout.disable ?? []).some((d) => p === d || p.startsWith(`${d.replace(/\/$/, '')}/`));
}

// A preset names a stack; `init node-api` installs exactly the packs that stack needs (v7 additions 0.11.0, v8 0.12.0). The
// configuration is then the smallest one that takes those packs (lib/configs.mjs inferConfig): `node` for the node
// presets, `synth-creator` for synth.
export const PRESETS: Readonly<Record<string, readonly string[]>> = {
  'node-api': ['js-ts', 'http-api', 'mongo', 'fastify', 'ai', 'docker'],
  'node-ui': ['js-ts', 'http-api', 'mongo', 'fastify', 'html-ui', 'stored-text', 'ui-craft', 'docker'],
  'next-app': ['js-ts', 'http-api', 'react', 'mongo', 'web', 'stored-text', 'ui-craft', 'ai', 'docker'],
  'mcp-server': ['js-ts', 'mongo', 'ai', 'shell-hooks'],
  'node-cli': ['js-ts', 'tui'],
  'node-lib': ['js-ts'],
  edge: ['nginx', 'docker'],
  synth: ['cpp', 'audio-core'],
  'synth-rebuild': ['cpp', 'audio-core', 'reverse-engineering', 'midi', 'sound-design', 'instrument-shell'],
  'python-app': ['python', 'shell', 'docker'],
  'shell-tools': ['shell'],
  'go-app': ['go', 'shell', 'docker', 'ci'],
  'rust-app': ['rust', 'shell', 'docker', 'ci'],
};

/** `list`: every pack with its version, type and author, then the presets. */
export function listPacks(): number {
  for (const name of availablePacks()) {
    const p = readPack(name);
    const author = typeof p.author === 'object' ? p.author.name : p.author ?? '';
    console.log(`${name.padEnd(14)}${p.version.padEnd(8)}${p.type.padEnd(7)}${author}: ${p.description}`);
  }
  console.log('\npresets (init <preset> installs the packs that stack needs):');
  for (const [name, packs] of Object.entries(PRESETS)) console.log(`${name.padEnd(12)} ${packs.join(', ')}`);
  return 0;
}

/** Base always first, no duplicates, presets expanded, in the order given; every name must be a pack (readPack throws), and every
 *  pack's `requires` must be in the install (sound-design requires audio-core). */
export function normalisePacks(names: readonly string[]): string[] {
  const out = ['base'];
  for (const n of names.flatMap((p) => (Object.hasOwn(PRESETS, p) ? (PRESETS[p] ?? []) : [p]))) if (!out.includes(n)) out.push(n);
  for (const n of out) {
    const missing = (readPack(n).requires ?? []).filter((r) => !out.includes(r));
    if (missing.length) throw new Error(`pack ${n} requires ${missing.join(', ')}: add ${missing.length > 1 ? 'them' : 'it'} to the install`);
  }
  return out;
}

/** The name of every hook, check, rule, skill and tool any stock pack ships (KWB-611): what a `kit: <id>` prevention may name. */
export function kitItems(): string[] {
  const names = availablePacks().flatMap((pack) => planFiles(pack, { folders: {} }).flatMap(({ src }) => {
    const rel = slash(relative(packRoot(pack), src));
    const id = /^(?:hooks|checks|rules|tools)\/([\w-]+)\.\w+$/.exec(rel)?.[1] ?? /^skills\/([\w-]+)\/SKILL\.md$/.exec(rel)?.[1];
    return id ? [id] : [];
  }));
  return [...new Set(names)].sort();
}
