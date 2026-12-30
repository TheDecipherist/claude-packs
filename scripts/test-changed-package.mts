// What a change to package.json or package-lock.json reaches, judged by what changed in it, parsed, between the base and the head
// (KWB-464: any change to the file picked every test, so every release gate, which diffs against the last tag, ran the whole suite).
//   - fields that run nothing (version, description, keywords, author, repository, homepage, bugs, license, the order of files): no test;
//   - a changed or added entry in `scripts`: the script files its command names (the picker maps them as any changed file), and a
//     script that names none is unknown, so it reaches every test, said;
//   - any other field (dependencies, engines, overrides, type, exports, bin, main, ...): every test, the field named;
//   - the lock: the same lock with the package's own version taken out reaches nothing; any other difference reaches every test.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gitOut } from '../packs/base/hooks/lib/git-run.mts';
import type { Env } from '../packs/base/hooks/lib/types.d.mts';

export interface PackageReach {
  /** none: no test; scripts: the named script files; all: every test */
  kind: 'none' | 'scripts' | 'all';
  /** the field (or script) that decided, printed with the choice */
  why: string;
  /** the files the changed scripts name */
  files: string[];
}

type Json = Record<string, unknown>;
const NO_RUN: ReadonlySet<string> = new Set(['version', 'description', 'keywords', 'author', 'repository', 'homepage', 'bugs', 'license', 'files', 'publishConfig', 'funding', 'contributors', 'private']);
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

function parse(text: string | null): Json | null {
  if (text === null) return null;
  try { const v: unknown = JSON.parse(text); return v && typeof v === 'object' && !Array.isArray(v) ? v as Json : null; } catch { return null; }
}

/** The file as it is at the base and as it is now (null when one is missing or is not JSON). */
function sides(root: string, base: string, file: string, env: Env): { was: Json | null; now: Json | null } {
  let now: string | null = null;
  try { now = readFileSync(join(root, file), 'utf8'); } catch { now = null; }
  return { was: parse(gitOut(['show', `${base}:${file}`], { cwd: root, env })), now: parse(now) };
}

const SCRIPT_FILE = /(?:^|[\s"'=])((?:\.\/)?scripts\/[\w./-]+\.m?[jt]s)\b/g;

function scriptsReach(was: Json, now: Json): PackageReach {
  const a = (was['scripts'] ?? {}) as Record<string, string>;
  const b = (now['scripts'] ?? {}) as Record<string, string>;
  const files = new Set<string>();
  const names: string[] = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[k] === b[k]) continue;
    names.push(k);
    const found = [...`${a[k] ?? ''} ${b[k] ?? ''}`.matchAll(SCRIPT_FILE)].map((m) => (m[1] ?? '').replace(/^\.\//, '').replace(/\.mjs$/, '.mts'));
    if (!found.length) return { kind: 'all', why: `scripts.${k} names no script file of the kit, so it is unknown and reaches every test`, files: [] };
    for (const f of found) files.add(f);
  }
  return { kind: 'scripts', why: `scripts ${names.join(', ')} reach the tests of ${[...files].join(', ')}`, files: [...files] };
}

export function packageReach(root: string, base: string, file: string, env: Env): PackageReach | null {
  if (!/(^|\/)package(-lock)?\.json$/.test(file)) return null;
  const { was, now } = sides(root, base, file, env);
  const everything = (why: string): PackageReach => ({ kind: 'all', why, files: [] });
  if (!was || !now) return everything(`${file} is new, gone or not JSON: it cannot be compared`);
  if (/package-lock\.json$/.test(file)) {
    const strip = (j: Json): Json => {
      const c = JSON.parse(JSON.stringify(j)) as Json;
      delete c['version'];
      const root0 = (c['packages'] as Record<string, Json> | undefined)?.[''];
      if (root0) delete root0['version'];
      return c;
    };
    return same(strip(was), strip(now)) ? { kind: 'none', why: 'package-lock.json differs only in the package\'s own version', files: [] }
      : everything('package-lock.json: the dependency tree changed');
  }
  const wide: string[] = [];
  let scripts = false;
  for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) {
    if (same(was[k], now[k])) continue;
    if (k === 'scripts') scripts = true;
    else if (k === 'files' ? !same([...(was[k] as string[] ?? [])].sort(), [...(now[k] as string[] ?? [])].sort()) : !NO_RUN.has(k)) wide.push(k);
  }
  if (wide.length) return everything(`package.json: ${wide.join(', ')} changed, which reaches every test`);
  if (scripts) return scriptsReach(was, now);
  return { kind: 'none', why: 'package.json: only fields that run nothing changed (version, description, keywords, ...)', files: [] };
}

const PACK_JSON = /^packs\/[\w-]+\/pack\.json$/;
const HANDLED: ReadonlySet<string> = new Set(['tests', 'hooks', 'onByDefault', 'version', 'description', 'detect', 'reports']);

/** The `tests` keys (a code file of the pack) a changed pack.json changed, so only their tests are reached (KWB-464); a registered hook
 *  is reached by the table's own row. null: another field changed, which reaches every test the manifest names. */
export function manifestKeys(root: string, base: string, file: string, env: Env): ReadonlySet<string> | null {
  if (!PACK_JSON.test(file)) return null;
  const { was, now } = sides(root, base, file, env);
  if (!was || !now) return null;
  for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) if (!HANDLED.has(k) && !same(was[k], now[k])) return null;
  const a = (was['tests'] ?? {}) as Record<string, unknown>;
  const b = (now['tests'] ?? {}) as Record<string, unknown>;
  return new Set([...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !same(a[k], b[k])));
}
