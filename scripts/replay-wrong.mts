// Replays a project's refusals that were judged wrong against the kit's hooks as they stand now, so a fix to a hook is
// measured on the refusals that asked for it (KWB-266): each refused line the reason quotes is written, alone, at its own
// path, into a scratch project holding the project's design/shape.json and .claude/layout.json, and the hook judges it again.
// A line read alone loses what stood around it (a seen-in line above, the struct a member sits in), so "passes now" is a
// lead to read, and "still refused" is the measure.
//   node scripts/replay-wrong.mts --project <dir> --hook shape-law[,brief-guard] [--since 2026-11-25]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { logsCommand } from '../lib/logs.mts';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { isMain } from '../packs/base/hooks/lib/hook-log.mts';
import { runHook, scratchProject, writeOf } from '../packs/base/hooks/lib/selftest.mts';

const KIT = fileURLToPath(new URL('..', import.meta.url));

export interface Quoted { id: string; t: string; hook: string; file: string; text: string; why: string }

/** The refused lines a `logs refusals --verdict wrong` listing quotes, one per refusal: `  <file>:<n>: "<text>" names|defines ...`. */
export function quotedLines(listing: string): Quoted[] {
  const out: Quoted[] = [];
  for (const block of listing.split(/\n(?=\S+ \d{4}-\d\d-\d\dT)/)) {
    const head = /^(\S+) (\S+) (\S+) wrong/.exec(block);
    const line = /^\s+(\S+?):\d+: "(.*)" (?:names|defines|reads|drives|lists|is)\b/m.exec(block);
    if (!head || !line) continue;
    const why = /^\s+why: (.*)$/m.exec(block)?.[1] ?? '';
    out.push({ id: head[1] ?? '', t: head[2] ?? '', hook: head[3] ?? '', file: line[1] ?? '', text: line[2] ?? '', why });
  }
  return out;
}

/** The hook's verdict now on the quoted line, written alone at its own path in a project shaped like `project`. */
export function replay(project: string, q: Quoted): number | null {
  const files: Record<string, string> = {};
  for (const rel of ['design/shape.json', '.claude/layout.json']) {
    const text = readText(join(project, rel));
    if (text !== null) files[rel] = text;
  }
  const dir = scratchProject(files);
  return runHook(join(KIT, `packs/base/hooks/${q.hook}.mjs`), dir, writeOf(join(dir, q.file), `${q.text}\n`)).status;
}

function main(argv: readonly string[]): number {
  const flag = (name: string): string | undefined => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
  const project = flag('--project');
  const hooks = (flag('--hook') ?? '').split(',').filter(Boolean);
  if (!project || !hooks.length) { console.error('use: replay-wrong.mts --project <dir> --hook <h>[,<h>] [--since <date>]'); return 2; }
  const since = flag('--since') ?? '';
  let still = 0;
  let passes = 0;
  for (const hook of hooks) {
    const said: string[] = [];
    logsCommand(project, ['refusals', '--hook', hook, '--verdict', 'wrong'], (l: string): number => said.push(l));
    for (const q of quotedLines(said.join('\n')).filter((r) => r.t >= since)) {
      const status = replay(project, q);
      if (status === 2) still += 1; else passes += 1;
      console.log(`${status === 2 ? 'STILL' : 'passes'} ${q.id} ${q.t.slice(0, 10)} ${q.hook} ${q.file}: ${q.text.slice(0, 110)}\n    why: ${q.why.slice(0, 140)}`);
    }
  }
  console.log(`${still} still refused, ${passes} pass now (read alone: a pass is a lead, a refusal is the measure)`);
  return 0;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
