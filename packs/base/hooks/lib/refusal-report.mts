// What the refusal watcher says (KWB-607): a mistake refused again and again becomes a fix or a line in CLAUDE.md, a hook judged
// wrong becomes a KWB, and what is not judged yet is named with the one command that marks it.
import { join } from 'node:path';
import { readText } from './files.mts';
import { readJson } from './json.mts';
import { readLayout } from './layout.mts';
import type { Index, Row } from './refusal-index.mts';

const REPEAT = 3;
const SHOWN = 5;
const IDS = 8;

const has = (rows: readonly Row[], index: Index, verdict: string): Row[] => rows.filter((r) => index.verdicts[r.id] === verdict);

function formFor(root: string, shape: string, rows: readonly Row[], index: Index): string {
  if (has(rows, index, 'wrong').length) return 'marked wrong: log a KWB and fix the hook in the kit';
  const check = /^lesson-checks (.+)$/.exec(shape)?.[1];
  if (check && readJson<{ fix?: unknown }>(join(root, '.claude', 'checks', `${check}.json`))?.fix) return 'has an exact fix, applied to Write and Edit: write it that way in a shell command too';
  const name = check ?? rows[0]?.hook ?? '';
  const listed = (readText(join(root, 'CLAUDE.md')) ?? '').includes(`- \`${name}\`: `);
  return listed ? 'already a line in CLAUDE.md, so the line does not hold: give the check an exact fix in the kit, or sharpen the line'
    : 'add an exact fix to the check in the kit where there is one, else a line to the CLAUDE.md list (lib/first-time)';
}

function repeated(root: string, index: Index): string[] {
  const by = new Map<string, Row[]>();
  for (const row of Object.values(index.rows)) for (const shape of row.shapes) by.set(shape, [...by.get(shape) ?? [], row]);
  return [...by].filter(([, rows]) => rows.length >= REPEAT).sort(([a, x], [b, y]) => y.length - x.length || a.localeCompare(b)).slice(0, SHOWN)
    .map(([shape, rows]) => `  ${rows.length} times, ${shape}\n      ${formFor(root, shape, rows, index)}`);
}

// A hook judged wrong that no entry of the workflow log names: no line holds one of the ids, or the hook with a date since.
function unlogged(root: string, index: Index): string[] {
  const log = readLayout(root).files?.['workflowBugs'] ?? 'workflow-bugs.md';
  const lines = (readText(join(root, log)) ?? '').split('\n');
  const by = new Map<string, Row[]>();
  for (const row of has(Object.values(index.rows), index, 'wrong')) by.set(row.hook, [...by.get(row.hook) ?? [], row]);
  return [...by].filter(([hook, rows]) => {
    const first = rows.map((r) => r.t.slice(0, 10)).sort()[0] ?? '';
    return !lines.some((l) => rows.some((r) => l.includes(r.id)) || (l.includes(hook) && (l.match(/\d{4}-\d\d-\d\d/g) ?? []).some((d) => d >= first)));
  }).map(([hook, rows]) => `  ${hook}: ${rows.length} refusal(s) marked wrong (${rows.slice(0, 3).map((r) => r.id).join(', ')}), no entry in ${log} names it: log a KWB`);
}

function unjudged(index: Index): string[] {
  const open = Object.values(index.rows).filter((r) => !index.verdicts[r.id]).sort((a, b) => b.t.localeCompare(a.t));
  if (!open.length) return [];
  return [`${open.length} refusal(s) of the last 7 days are not judged. Read them with \`node .claude/tools/kit.mjs logs refusals --open\`, then mark several at once:`,
    `  node .claude/tools/kit.mjs logs mark ${open.slice(0, IDS).map((r) => r.id).join(',')} right|wrong "<why>"`];
}

/** The note for a session's start, or '' when there is nothing to say. */
export function report(root: string, index: Index): string {
  const again = repeated(root, index);
  const wrong = unlogged(root, index);
  return [
    ...(again.length ? ['refusal-watch: the same mistake refused 3 or more times in the last 7 days:', ...again] : []),
    ...(wrong.length ? ['refusal-watch: hooks judged wrong and not logged:', ...wrong] : []),
    ...unjudged(index),
  ].join('\n');
}
