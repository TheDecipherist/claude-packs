#!/usr/bin/env node
// build-idle: a build with nothing changed generates and compiles nothing (KWB-616; the rule cpp-generators-declare-their-inputs).
//   node .claude/tools/build-idle.mjs <build folder> [--touch <source file>]
// The folder is a Ninja build just built. It reads build.ninja: every custom command that runs a script of the project has `restat`,
// its script and the modules the script imports among its inputs; then ninja is asked (a dry run) what a build would do now: nothing,
// and with --touch one compile. 0 holds, 1 a finding (each printed), 2 nothing could be judged.
import { existsSync, readFileSync, statSync, utimesSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { stepsOf } from '../hooks/lib/build-steps.mts';
import { isMain } from '../hooks/lib/hook-log.mts';
import type { Env } from '../hooks/lib/types.d.mts';

const USAGE = 'usage: node .claude/tools/build-idle.mjs <build folder> [--touch <source file>]';
const SCRIPTS = new Set(['.py', '.mjs', '.js', '.mts', '.ts', '.sh', '.rb', '.pl']);

export interface Edge { outputs: string[]; inputs: string[]; command: string; restat: boolean }

const words = (text: string): string[] => (text.match(/(?:\$.|[^\s$])+/g) ?? []).filter((w) => w !== '|' && w !== '||').map((w) => w.replace(/\$(.)/g, '$1'));

/** Each custom command of a build.ninja. */
export function customEdges(ninja: string): Edge[] {
  return ninja.split('\nbuild ').slice(1).flatMap((block) => {
    const [head = '', ...rest] = block.split('\n');
    const at = head.indexOf(': CUSTOM_COMMAND');
    if (at < 0) return [];
    const end = rest.indexOf('');
    const body = end < 0 ? rest : rest.slice(0, end);
    return [{ outputs: words(head.slice(0, at)), inputs: words(head.slice(at + ': CUSTOM_COMMAND'.length)),
      command: body.find((l) => l.startsWith('  COMMAND = '))?.slice('  COMMAND = '.length) ?? '', restat: body.includes('  restat = 1') }];
  });
}

/** The scripts of the project a command runs: files with a script's ending that are there, outside the build folder. */
function scriptsOf(command: string, folder: string): string[] {
  const found = command.split(/\s+/).map((w) => w.replace(/^["']|["']$/g, '')).filter((w) => SCRIPTS.has(extname(w)));
  return [...new Set(found.map((w) => resolve(folder, w)))].filter((p) => existsSync(p) && !p.startsWith(`${folder}/`));
}

/** The modules a script imports that lie beside it (python) or that it names by a relative path (node), theirs too. */
export function importsOf(script: string, seen: Set<string> = new Set()): Set<string> {
  let text: string;
  try { text = readFileSync(script, 'utf8'); } catch { return seen; }
  const python = extname(script) === '.py';
  const names = python ? [...text.matchAll(/^\s*(?:from|import)\s+([A-Za-z_]\w*)/gm)].map((m) => `${m[1]}.py`)
    : [...text.matchAll(/(?:from|import\()\s*['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => m[1] ?? '');
  for (const name of names) {
    const module = resolve(dirname(script), name);
    if (module !== script && !seen.has(module) && existsSync(module)) { seen.add(module); importsOf(module, seen); }
  }
  return seen;
}

/** What is wrong with the generator edges of the build in `folder`, one line each. */
export function findings(folder: string): string[] {
  const said: string[] = [];
  for (const edge of customEdges(readFileSync(join(folder, 'build.ninja'), 'utf8'))) {
    const scripts = scriptsOf(edge.command, folder);
    const made = edge.outputs.filter((o) => !/(^|\/)CMakeFiles\//.test(o));
    if (!scripts.length || !made.length) continue;
    const inputs = new Set(edge.inputs.map((i) => resolve(folder, i)));
    const name = made[0] ?? '';
    if (!edge.restat) said.push(`restat: ${name} has no restat, so what depends on it is made again on every build (a SYMBOLIC output with no BYPRODUCTS)`);
    for (const script of scripts) {
      for (const need of [script, ...importsOf(script)]) if (!inputs.has(need)) said.push(`inputs: ${name} does not declare ${need} in DEPENDS`);
    }
  }
  return said;
}

/** What a build would do now; with `touch`, after that file's time is moved on (and put back). */
function dryRun(folder: string, env: Env, touch: string | null): number | null {
  if (touch === null) return stepsOf([], folder, env);
  const before = statSync(touch);
  utimesSync(touch, new Date(), new Date(Date.now() + 2000));
  try { return stepsOf([], folder, env); } finally { utimesSync(touch, before.atime, before.mtime); }
}

export function main(args: readonly string[], env: Env, log: (line: string) => void): number {
  const at = args.indexOf('--touch');
  const touch = at < 0 ? null : resolve(args[at + 1] ?? '');
  const folder = args[0] && !args[0].startsWith('--') ? resolve(args[0]) : null;
  if (folder === null || (touch !== null && !existsSync(touch))) { log(USAGE); return 2; }
  if (!existsSync(join(folder, 'build.ninja'))) { log(`build-idle: ${folder} holds no build.ninja (a Ninja build that was built)`); return 2; }
  const said = findings(folder);
  const idle = dryRun(folder, env, null);
  if (idle === null) { log('build-idle: ninja cannot say what a build would do (a configure is due): build it first'); return 2; }
  if (idle > 0) said.push(`idle: a build with nothing changed still has ${idle} step(s) (\`ninja -C ${folder} -d explain -n\` says why)`);
  if (touch !== null) {
    const steps = dryRun(folder, env, touch);
    if (steps !== 1) said.push(`touch: one touched file costs ${steps ?? 'an unknown number of'} step(s) besides links, not 1`);
  }
  for (const line of said) log(`RED ${line}`);
  log(said.length ? `build-idle: ${said.length} finding(s)` : 'build-idle: OK, a build with nothing changed does nothing');
  return said.length ? 1 : 0;
}

if (isMain(import.meta.url)) process.exit(main(process.argv.slice(2), process.env, (line) => console.log(line)));
