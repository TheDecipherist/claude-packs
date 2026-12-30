// Installs or updates the chosen packs in one project. Never touches ~/.claude, and never
// overwrites anything the user owns or edited:
//   - an existing file the packs didn't create is left alone; the pack's version goes beside it as <file>.pack-new
//   - a pack file the user edited is kept; the new version goes beside it as <file>.pack-new
//   - CLAUDE.md: only the marked claude-packs section is written; settings.json: only our hooks
//   - CLAUDE.md, settings.json and layout.json are backed up before every run
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { wslNotice } from '../packs/base/hooks/lib/wsl.mts';
import { fileURLToPath } from 'node:url';
import { writeCompiledChecks } from '../packs/base/hooks/lib/checks-compiled.mts';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { TABLE_FILE } from '../packs/base/hooks/lib/hook-table.mts';
import { parseJson, readJson } from '../packs/base/hooks/lib/json.mts';
import { scratchFolder } from '../packs/base/hooks/lib/layout.mts';
import { gitIgnores } from '../packs/base/hooks/lib/scratch-advice.mts';
import type { Configuration, Layout, Lock, Logger } from '../packs/base/hooks/lib/types.d.mts';
import { backup, ensureGitignore, MAKER_DOCS } from './backup.mts';
import type { Preamble } from './claude-md.mts';
import { writeClaudeMd } from './claude-md.mts';
import { firstTimeLines } from './first-time.mts';
import { listedPacks, packsFor, resolveConfig } from './configs.mts';
import { withFoundFolders } from './found-folders.mts';
import { buildLayout } from './layout.mts';
import { bodyHash, hashFile, isModified, readLock, unpathed, writeLock } from './manifest.mts';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { PACKS_DIR, normalisePacks, planFiles, readPack, kitItems } from './packs.mts';
import { linkKit, linkedRefusal } from './kit-link.mts';
import { installBinary } from './proxy-install.mts';
import { applyPaths, renderRule } from './rules.mts';
import { isSkillFile, renderSkill } from './skill-render.mts';
import { readSettings, syncSettings, unshippedHooks } from './settings.mts';
import { reportSwitches, switches } from './switches.mts';
import { SYNTH_CONFIG, synthBecause, synthPacks } from './synth.mts';
import { seedTimeManifest } from './time-seed.mts';
import { TS_CHECK, enforceTypeScript } from './ts-project.mts';

const NEW_SUFFIX = '.pack-new';
// the lock says which kit wrote it (AdmiralMCP B-13)
/** The commit of the kit checkout this install comes from, kept in the lock so a project linked by file: knows when its hooks are
 *  behind (KWB-398); nothing for a packed install, which is no git checkout. */
const kitCommitOf = (): { kitCommit?: string } => {
  const r = gitRun(['rev-parse', 'HEAD'], { cwd: fileURLToPath(new URL('..', import.meta.url)), env: process.env, timeoutMs: 5000 });
  const commit = r.ok ? r.stdout.trim() : '';
  return /^[0-9a-f]{40}$/u.test(commit) ? { kitCommit: commit } : {};
};
const KIT_VERSION: string = readJson<{ version: string }>(fileURLToPath(new URL('../package.json', import.meta.url)))?.version ?? '';

function placeBeside(src: string, dest: string, why: string, log: Logger): void {
  copyFileSync(src, dest + NEW_SUFFIX);
  log(`  ${why}: kept yours, new version saved as ${dest.split('/').slice(-3).join('/')}${NEW_SUFFIX}`);
}

// True when the file in the project is the pack's own version of it: the pack file itself, byte for
// byte, or, for a rule, the pack rule whatever its generated `paths:` list says (KWB-545). Such a file is the
// package's whatever the lock says (the user took a .pack-new, or an older install's copy already
// matches), so it is taken over and tracked; a .pack-new beside it would be a copy of itself.
function isPackVersion(src: string, dest: string, rel: string, layout: Layout): boolean {
  if (!existsSync(dest)) return false;
  if (hashFile(src) === hashFile(dest)) return true;
  if (isSkillFile(rel)) { const skill = renderSkill(readText(src) ?? '', layout); return skill !== null && skill === readText(dest); }
  if (!/(^|[\\/])rules[\\/][^\\/]+\.md$/.test(rel)) return false;
  const pack = readText(src) ?? '';
  return renderRule(pack, layout) !== null && unpathed(pack) === unpathed(readText(dest) ?? '');
}

interface Copied { files: Record<string, string>; untouchable: Set<string> }

function copyPackFiles(projectDir: string, packNames: readonly string[], layout: Layout, lock: Lock, force: boolean, log: Logger): Copied {
  const files: Record<string, string> = {};
  const untouchable = new Set<string>();
  for (const name of packNames) {
    for (const { src, rel, userOwned } of planFiles(name, layout)) {
      const dest = join(projectDir, rel);
      const tracked = lock.files[rel] !== undefined;
      const same = !userOwned && isPackVersion(src, dest, rel, layout);
      if (existsSync(dest) && !tracked && !same) {
        // Not ours: The user's own file with the same name. Never overwrite it.
        if (!userOwned) placeBeside(src, dest, `${rel} already exists`, log);
        untouchable.add(rel);
        continue;
      }
      if (!force && !same && isModified(projectDir, rel, lock)) {
        placeBeside(src, dest, `you edited ${rel}`, log);
        const kept = lock.files[rel];
        if (kept !== undefined) files[rel] = kept;
        untouchable.add(rel);
        continue;
      }
      mkdirSync(dirname(dest), { recursive: true });
      const skill = isSkillFile(rel) ? renderSkill(readText(src) ?? '', layout) : null;   // "skillInvocation": "user"
      if (skill === null) copyFileSync(src, dest);
      else writeFileSync(dest, skill);
      rmSync(dest + NEW_SUFFIX, { force: true });
      files[rel] = hashFile(dest);
    }
  }
  return { files, untouchable };
}

function removeDropped(projectDir: string, lock: Lock, files: Readonly<Record<string, string>>, log: Logger): void {
  for (const rel of Object.keys(lock.files)) {
    if (files[rel] !== undefined || rel === join('.claude', 'hooks', TABLE_FILE)) continue;   // the table is written after this
    if (isModified(projectDir, rel, lock)) {
      log(`  left ${rel}: no longer in any pack, but you edited it`);
      continue;
    }
    rmSync(join(projectDir, rel), { force: true });
    log(`  removed ${rel}`);
  }
}

// Rules were rewritten from the layout, so their final hashes go in `files`, and each one's own text is hashed beside it; a file
// left alone keeps what the lock held.
function recordRules(projectDir: string, files: Record<string, string>, untouchable: ReadonlySet<string>, lock: Lock): Record<string, string> {
  const bodies: Record<string, string> = {};
  for (const rel of Object.keys(files)) {
    const file = join(projectDir, rel);
    if (untouchable.has(rel)) {
      const kept = lock.bodies?.[rel];
      if (kept !== undefined) bodies[rel] = kept;
      continue;
    }
    const body = existsSync(file) ? bodyHash(file, rel) : null;
    if (body === null) continue;
    files[rel] = hashFile(file);
    bodies[rel] = body;
  }
  return bodies;
}

/** The folders a layout names, made (a planned one is not made yet). */
export function createFolders(projectDir: string, layout: { folders: Record<string, { path: string; planned?: boolean }> }): void {
  for (const f of Object.values(layout.folders)) if (!f.planned) mkdirSync(join(projectDir, f.path), { recursive: true });
}

// The layout.json a project has now, or null (read before anything is written, to know its configuration). One that is not JSON stops the install.
function currentLayout(claudeDir: string): Layout | null {
  const file = join(claudeDir, 'layout.json');
  if (!existsSync(file)) return null;
  const layout = parseJson<Layout>(readText(file));
  if (layout === null) throw new Error(`${file} is not valid JSON; fix it first, nothing was changed`);
  return layout;
}

// A configuration's preamble is a house-rules object; one without it adds no rules.
function preambleOf(config: Configuration): Preamble {
  const p: unknown = config.preamble;
  const lines = (key: string): readonly string[] => {
    const list = typeof p === 'object' && p !== null && key in p ? (p as Record<string, unknown>)[key] : [];
    return Array.isArray(list) ? list.filter((l): l is string => typeof l === 'string') : [];
  };
  return { always: lines('always'), never: lines('never') };
}

export interface SyncOptions {
  /** Replace files the user edited. */
  force?: boolean;
  /** Make the layout's folders. */
  mkdirs?: boolean;
  /** The layout a first install starts from. */
  seedLayout?: Partial<Layout> | null;
  /** A configuration named now (init --config, `config <name>`); otherwise layout.json's, else the one of its packs. */
  config?: string | null;
  /** Where each custom pack was fetched from. */
  sources?: Lock['sources'] | null;
  log?: Logger;
  /** `update --all`: every held-back hook and check switches on, but the opt-in and the declined ones. */
  all?: boolean;
}
export interface SyncOutcome { packNames: string[]; layout: Layout; config: Configuration }

/** Installs or updates the packs in one project, in this order: resolve the configuration, back up, write the layout,
 *  decide what switches on, copy the pack files, drop the ones no pack has, merge the hooks into settings, rewrite the
 *  rules' paths, write the CLAUDE.md block, write the lock. */
export async function sync(projectDir: string, requested: readonly string[] | null, { force = false, mkdirs = false, seedLayout = null, config: named = null, sources = null, log = console.log, all = false }: SyncOptions = {}): Promise<SyncOutcome> {
  const onWindows = wslNotice(projectDir, process.env);   // before anything is written: it is quicker to move an empty folder
  if (onWindows) log(`  WARNING: ${onWindows.replaceAll('\n', '\n  ')}`);
  const unfit = linkedRefusal(projectDir, join(PACKS_DIR, '..'));
  if (unfit !== null) throw new Error(unfit);
  const claudeDir = join(projectDir, '.claude');
  const lock = readLock(claudeDir);
  const before = currentLayout(claudeDir);
  // a synth gets its configuration and packs whatever was asked for (KWB-613)
  const known = before ?? seedLayout ?? {};
  const synth = synthBecause(projectDir, known);
  const asked = normalisePacks([...(requested ?? lock.packs), ...(synth ? synthPacks(known) : [])]);
  const { config, how } = resolveConfig({ named: named ?? (synth ? SYNTH_CONFIG : null), layout: known, packs: asked });
  if (synth) log(`  a synth (${synth}): the ${SYNTH_CONFIG} configuration and ${synthPacks(known).join(', ')} are installed`);
  const packNames = packsFor(config, asked); // base, the configuration's own packs, the chosen ones; refuses a pack it does not take
  const listed = listedPacks(config, packNames);
  const hadClaude = existsSync(claudeDir);
  mkdirSync(claudeDir, { recursive: true });
  readSettings(claudeDir); // throws on a malformed settings.json before anything is written
  log(`  configuration: ${config.name}${how === 'packs' ? ` (from its packs: ${listed.join(', ')})` : ''}`);
  if (hadClaude) log(`  backup: ${backup(projectDir)}`);
  // makers' PDFs are never committed where they are read: the reverse-engineering pack, or the synth-creator configuration
  ensureGitignore(projectDir, packNames.includes('reverse-engineering') || config.name === 'synth-creator' ? MAKER_DOCS : []);

  const seed = existsSync(join(claudeDir, 'layout.json')) ? seedLayout : withFoundFolders(projectDir, seedLayout, config, log);
  const layout = buildLayout(claudeDir, packNames, seed, config);
  // KWB-381: the scratch folder stay-inside advises is ignored by git, so a file put there is never untracked litter
  if (!gitIgnores(projectDir, scratchFolder(layout), process.env)) ensureGitignore(projectDir, [`${scratchFolder(layout)}/`]);
  if (mkdirs) createFolders(projectDir, layout);
  if (!lock.packs.length && packNames.includes('audio-core')) seedTimeManifest(projectDir, log);
  // New hooks and checks switch on only where the project chose them; the lists are printed first. A configuration's own
  // packs count as had while the project keeps its configuration (before 0.10.0 their files were base's).
  const kept = lock.packs.length > 0 && (!before?.configuration || before.configuration === config.name);
  const sw = switches(projectDir, packNames, layout, { ...lock, packs: kept ? [...lock.packs, ...config.packs.always] : lock.packs });
  if (all) { sw.on.push(...sw.asks); sw.held = sw.held.filter((p) => !sw.asks.includes(p)); }
  reportSwitches(sw, log);
  for (const name of packNames) for (const [piece, need] of Object.entries(readPack(name)['needs'] ?? {})) if (sw.on.includes(piece)) log(`  now on: ${piece} needs ${String(need)}`);
  const installed: Layout = { ...layout, disable: [...(layout.disable ?? []), ...sw.held, ...(config.leaveOut ?? [])] };
  const { files, untouchable } = copyPackFiles(projectDir, packNames, installed, lock, force, log);
  const unshipped = unshippedHooks(claudeDir, packNames, installed);
  if (unshipped.length > 0) {
    throw new Error(`a pack registers ${unshipped.join(', ')}, but no file of it was installed (the package is behind its sources: in a kit checkout run \`npm run build\`): settings.json was not written, since every tool call would crash on the missing file (KWB-382)`);
  }
  removeDropped(projectDir, lock, files, log);
  const proxy = installBinary(join(PACKS_DIR, '..'), process.env);
  log(proxy.kind === 'none' ? `  hook proxy: not installed (${proxy.why}); events run through the TypeScript runner` : `  hook proxy: ${proxy.kind === 'same' ? 'binary in place' : 'binary installed'} at ${proxy.file}`);
  const { retired, statusLine, table } = syncSettings(claudeDir, packNames, installed, Object.keys(lock.files));
  // the hook table is generated, never edited: written each run and kept in the lock, so the manifest holds it (W8.1)
  const tableRel = join('.claude', 'hooks', TABLE_FILE);
  if (table) files[tableRel] = hashFile(join(projectDir, tableRel));
  else rmSync(join(projectDir, tableRel), { force: true });
  if (sw.on.includes(TS_CHECK)) enforceTypeScript(projectDir, log); // the check came on: what it assumes is written (W8.5, d-5)
  if (retired.length) log(`  retired settings entries (merged into protect-vendor, or global by design): ${retired.join(', ')}`);
  if (statusLine === 'kept') log('  status line: the project has its own, kept; the kit\'s is .claude/tools/statusline.mjs, to wire by hand');
  const { stale } = await applyPaths(projectDir, { skip: untouchable });
  const preamble = preambleOf(config);
  const packNotes = [...new Set([...listed, ...config.packs.always])].flatMap((name) => readPack(name).notes ?? []);
  const firstTime = firstTimeLines((file) => Object.hasOwn(files, join('.claude', file)));
  writeClaudeMd(projectDir, layout, listed, { ...preamble, always: [...preamble.always, ...packNotes] }, firstTime);

  const bodies = recordRules(projectDir, files, untouchable, lock);
  const fetched = Object.fromEntries(Object.entries({ ...lock.sources, ...sources }).filter(([name]) => listed.includes(name)));
  // packs: what was asked for, which an update reads back; installed: every pack whose files are here, the configuration's own too (KF-4)
  writeLock(claudeDir, { kit: KIT_VERSION, packs: listed, installed: [...new Set([...listed, ...config.packs.always])], ...(Object.keys(fetched).length ? { sources: fetched } : {}), updated: new Date().toISOString(), ...kitCommitOf(), files, bodies, ...({ items: kitItems() } as object) });
  // the checks read once for the hook, keyed by this lock (W8.3); not in the lock, which holds the key's hash
  if (!writeCompiledChecks(projectDir)) log('  lesson checks: not compiled (a check file is not JSON, or there are none): the hook reads the files');
  linkKit(projectDir, join(PACKS_DIR, '..'), log);   // from a kit checkout, the project depends on that checkout (KWB-383)
  log(`Packs: ${listed.join(', ')}. ${Object.keys(files).length} files managed, ${stale} rule paths refreshed.`);
  return { packNames: listed, layout, config };
}
