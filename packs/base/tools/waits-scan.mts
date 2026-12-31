// List the waits a project already holds (independent-work-runs-at-once, KWB-689): every file git tracks that a reader of
// waits reads (lib/waits-readers.mts: JavaScript, TypeScript, Python, Go, shell), each wait with no `in turn: <why>`, by
// file and line, then the count per kind and language. parallel-waits refuses only what a write adds; this is the list of
// what was there before, to fix or mark. Read each before changing it: a candidate is a place to look, not a verdict.
//   node .claude/tools/waits-scan.mjs [--dir <project>] [<path prefix> ...]
// Exit 0 always: a list, not a gate.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isMain } from '../hooks/lib/hook-log.mts';
import type { Env } from '../hooks/lib/types.d.mts';
import { READERS } from '../hooks/lib/waits-readers.mts';
import { openWaits, waitLines } from '../hooks/lib/waits.mts';

/** The files git tracks under the prefixes (all, with none), relative to the project. */
const tracked = (dir: string, prefixes: readonly string[]): string[] =>
  spawnSync('git', ['ls-files', '--', ...prefixes], { cwd: dir, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
    .stdout.split('\n').filter(Boolean);

/** The scan's lines: each file's open waits, the counts, and the languages this machine could not read. */
export function scanWaits(dir: string, prefixes: readonly string[], env: Env): string[] {
  const files = tracked(dir, prefixes);
  const out: string[] = [];
  const counts = new Map<string, number>();
  for (const reader of READERS) {
    const mine = files.filter((f) => reader.exts.some((e) => f.endsWith(e)));
    const sources = mine.map((f) => { try { return readFileSync(join(dir, f), 'utf8'); } catch { return ''; } });
    const read = reader.read(sources, env);
    if (read === null) { if (mine.length > 0) out.push(`${reader.name}: ${String(mine.length)} files not read (its parser is not on this machine)`); continue; }
    mine.forEach((f, i) => {
      const src = sources[i] ?? '';
      const open = openWaits(src, read[i] ?? []);
      if (open.length === 0) return;
      out.push(`${f}:`, ...waitLines(src, open));
      for (const w of open) counts.set(`${reader.name} ${w.kind}`, (counts.get(`${reader.name} ${w.kind}`) ?? 0) + 1);
    });
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  out.push(`${String(total)} open waits${total ? `: ${[...counts].map(([k, n]) => `${k} ${String(n)}`).join(', ')}` : ''}`);
  return out;
}

export function main(argv: readonly string[], env: Env, cwd: string): number {
  const at = argv.indexOf('--dir');
  const dir = at >= 0 ? (argv[at + 1] ?? cwd) : cwd;
  const prefixes = argv.filter((a, i) => a !== '--dir' && i !== at + 1);
  console.log(scanWaits(dir, at >= 0 ? prefixes : argv, env).join('\n'));
  return 0;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2), process.env, process.cwd());
