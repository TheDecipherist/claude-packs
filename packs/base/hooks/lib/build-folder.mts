// One build of a build folder at a time (KWB-406). The governor grants cores per job and never asked which folder a job
// writes, so two `cmake --build --preset dev` in one checkout ran side by side and overwrote each other's object files:
// bandwarp W9's link failed on a clobbered object. buildq now names the folder a job builds and holds it for the job's
// life; a second job on the same folder waits for the first, a job on another folder never waits.
//   buildFolderOf(args, cwd) -> the build folder a command writes, resolved, or null (a test run, a script)
//   holdFolder(dir, folder, pid, alive, say) -> release: waits while a live job holds `folder`, then holds it
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isAbsolute, join, resolve } from 'node:path';
import { holderOf, napSync, staleLock } from './governor-store.mts';
import { isRecord, readJson } from './json.mts';

/** How often a job waiting for a folder looks again. A build takes minutes; half a second costs nothing. */
const FOLDER_NAP_MS = 500;

type Presets = { configurePresets: Record<string, unknown>[]; buildPresets: Record<string, unknown>[] };

function presetsOf(cwd: string): Presets {
  const raw = readJson<unknown>(join(cwd, 'CMakePresets.json'));
  const list = (key: string): Record<string, unknown>[] =>
    isRecord(raw) && Array.isArray(raw[key]) ? raw[key].filter(isRecord) : [];
  return { configurePresets: list('configurePresets'), buildPresets: list('buildPresets') };
}

/** A configure preset's binaryDir, its inherited one when it has none of its own, with CMake's macros filled: ${presetName}
 *  is the preset asked for, never the parent the binaryDir came from. */
function binaryDirOf(presets: Presets, name: string, cwd: string, asked: string = name, seen: Set<string> = new Set()): string | null {
  const preset = presets.configurePresets.find((p) => p['name'] === name);
  if (!preset || seen.has(name)) return null;
  seen.add(name);
  const own = preset['binaryDir'];
  if (typeof own === 'string') {
    const filled = own.replaceAll('${sourceDir}', cwd).replaceAll('${presetName}', asked);
    return isAbsolute(filled) ? filled : resolve(cwd, filled);
  }
  const parents = preset['inherits'];
  for (const parent of typeof parents === 'string' ? [parents] : Array.isArray(parents) ? parents : []) {
    const found = typeof parent === 'string' ? binaryDirOf(presets, parent, cwd, asked, seen) : null;
    if (found) return found;
  }
  return null;
}

/** The value after `flag` (`-C dir`, `--preset dev`) or joined to it (`-Bdir`, `--preset=dev`). */
function valueOf(args: readonly string[], flag: string): string | null {
  for (let i = 0; i < args.length; i += 1) {
    const word = args[i] ?? '';
    if (word === flag) return args[i + 1] ?? null;
    if (word.startsWith(`${flag}=`)) return word.slice(flag.length + 1);
    if (flag.length === 2 && word.startsWith(flag) && word.length > 2) return word.slice(2);
  }
  return null;
}

/** The build folder a command writes: `cmake --build <dir|--preset p>`, a configure (`cmake --preset p`, `-B dir`),
 *  `ninja -C dir`, `make -C dir`; null for anything else (ctest only reads the folder). */
export function buildFolderOf(args: readonly string[], cwd: string): string | null {
  const tool = (args[0] ?? '').split('/').pop() ?? '';
  const folder = (dir: string | null): string | null => (dir ? resolve(cwd, dir) : null);
  if (tool === 'ninja' || tool === 'make') return folder(valueOf(args, '-C'));
  if (tool !== 'cmake') return null;
  const presets = (): Presets => presetsOf(cwd);
  const build = args.indexOf('--build');
  if (build >= 0) {
    const preset = valueOf(args, '--preset');
    if (preset === null) return folder(args[build + 1] ?? null);
    const configure = presets().buildPresets.find((p) => p['name'] === preset)?.['configurePreset'];
    return typeof configure === 'string' ? binaryDirOf(presets(), configure, cwd) : null;
  }
  const preset = valueOf(args, '--preset');
  return preset !== null ? binaryDirOf(presets(), preset, cwd) : folder(valueOf(args, '-B'));
}

/** Holds `folder` for `pid` once no live job holds it, saying once whom it waits for; returns the release. */
export function holdFolder(dir: string, folder: string, pid: number, alive: (pid: number) => boolean,
  say: (line: string) => void): () => void {
  const lock = join(dir, 'folders', createHash('sha256').update(folder).digest('hex').slice(0, 16));
  mkdirSync(join(dir, 'folders'), { recursive: true });
  let told = false;
  for (;;) {
    try {
      mkdirSync(lock);
      writeFileSync(join(lock, 'pid'), `${pid}\n`);
      writeFileSync(join(lock, 'folder'), `${folder}\n`);
      return () => rmSync(lock, { recursive: true, force: true });
    } catch (e) {
      if (!(e instanceof Error && 'code' in e && e.code === 'EEXIST')) throw e;
      if (staleLock(lock, alive, Date.now())) {
        rmSync(lock, { recursive: true, force: true });
        continue;
      }
      if (!told) say(`buildq: waiting for pid ${holderOf(lock) ?? '?'}, which is building ${folder} (KWB-406)`);
      told = true;
      napSync(FOLDER_NAP_MS);
    }
  }
}
