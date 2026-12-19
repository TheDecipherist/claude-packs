// bug-index: the one index of past bugs, fixes and lessons (KWB-448, KWB-449), from the CLI. Reads the bug logs of this project, the
// projects beside it and the kit's own KWB log; keeps a cache per machine (no network); the hooks learn-as-you-go and
// check-before-doing read the same cache.
//   node .claude/tools/bug-index.mjs stats               sources, sizes, noise floor, threshold, how many entries each prevention holds
//   node .claude/tools/bug-index.mjs query "<text>"      the entries past the threshold, with their prevention and what the installed kit holds
//   node .claude/tools/bug-index.mjs export              the entries as sorted JSON, the same bytes for the same logs (no stamps, no times)
//   node .claude/tools/bug-index.mjs floor [--pairs N]   the random-pair scores the threshold is set from
import { isMain } from '../hooks/lib/hook-log.mts';
import { kitState, loadIndex } from '../hooks/lib/bug-index.mts';
import type { BugIndex } from '../hooks/lib/bug-index.mts';
import { readLayout } from '../hooks/lib/layout.mts';
import { search } from '../hooks/lib/bug-index.mts';
import { toJson } from '../hooks/lib/json.mts';
import { noiseOf, thresholdOf } from '../hooks/lib/bug-text.mts';

const kindOf = (p: string): string => p.split(':')[0]?.trim() ?? 'open';

function stats(index: BugIndex): string {
  const by: Record<string, number> = {};
  for (const e of index.entries) by[kindOf(e.prevention)] = (by[kindOf(e.prevention)] ?? 0) + 1;
  const projects = new Set(index.entries.map((e) => e.project));
  const n = index.noise;
  return [`entries: ${index.entries.length} (after folding identical texts) from ${projects.size} projects; kit: ${index.kit?.dir ?? 'none found'}`,
    `prevention: ${Object.entries(by).sort().map(([k, v]) => `${k} ${v}`).join(', ')} (of the open, ${index.entries.filter((e) => e.status === 'closed' && e.prevention === 'open').length} are closed bugs that name no catch)`,
    `logs with no entry of an id (skipped): ${index.skipped.length}`,
    `noise floor on ${n.pairs} random pairs: median ${n.p50.toFixed(3)}, p99 ${n.p99.toFixed(3)}, p99.9 ${n.p999.toFixed(3)}, max ${n.max.toFixed(3)}`,
    `threshold: ${index.threshold} (the p99.9 plus 0.1, never under 0.45)`].join('\n');
}

export function main(args: readonly string[], root: string, env: Record<string, string | undefined> = process.env): number {
  const index = loadIndex(root, readLayout(root), env);
  const [cmd = 'stats', ...rest] = args;
  if (cmd === 'stats') console.log(stats(index));
  else if (cmd === 'export') console.log(toJson(index.entries.map(({ toks: _t, ...e }) => e), { pretty: true }));
  else if (cmd === 'floor') {
    const pairs = Number(rest[rest.indexOf('--pairs') + 1]) || 3000;
    const n = noiseOf(index.docs, pairs);
    console.log(`${n.pairs} random pairs: median ${n.p50.toFixed(3)}, p99 ${n.p99.toFixed(3)}, p99.9 ${n.p999.toFixed(3)}, max ${n.max.toFixed(3)}; threshold ${thresholdOf(n)}`);
  } else if (cmd === 'query') {
    const found = search(index, rest.join(' '), { limit: 8 });
    for (const m of found) console.log(`${m.score.toFixed(2)}  ${m.entry.project}/${m.entry.id}  [${m.entry.status}]  prevention: ${m.entry.prevention}${m.entry.prevention.startsWith('kit') ? ` (your kit: ${kitState(m.entry.prevention, root, env)})` : ''}\n      ${m.entry.symptom.slice(0, 140)}\n      shared: ${m.shared.join(' ')}`);
    if (!found.length) console.log(`nothing scores past ${index.threshold}`);
  } else { console.error('bug-index: stats | query "<text>" | export | floor'); return 2; }
  return 0;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2), process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
