// slow-calls (KWB-644, KWB-645): the five-minute law and the cached-measurement law were text, and a 61 minute test and two-hour
// judges ran again and again with nothing asking for a fast form. Every run that is seen to be long, and every measurement run
// again over unchanged inputs, is a row of .claude/logs/slow-calls.jsonl; a bug entry that names the row's id answers it, and
// the turn's end asks for the ones nobody answered (synth-creator's fast-form-owed).
//   idOf(command) -> 'slow-xxxxxx'   inputsOf(root, env, command)   noteRun(dir, run) -> the row | null   owed(root) -> rows
import { mkdirSync, appendFileSync, statSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';
import { readText } from './files.mts';
import { gitOut } from './git-run.mts';
import { shortHash } from './hash.mts';
import { asRecord, parseJson, toJson } from './json.mts';
import { readLayout } from './layout.mts';
import type { Env } from './types.d.mts';

/** A call longer than this owes a fast form; a measurement at least this long, run again over the same inputs, owes a cache. */
export const SLOW_S = 300;
export const REPEAT_S = 60;
export const LOG = '.claude/logs/slow-calls.jsonl';

/** A measuring tool by its script's name, or the kit's sync probe. A test suite run again is not one: it may be chasing a flake. */
const MEASURES = /(?:judge|measure|compare|probe|bench|oracle|analy[sz]e|render)[\w.-]*\.(?:py|mjs|mts|js|ts|sh)\b|sync-probe/i;
export const measures = (command: string): boolean => MEASURES.test(command);

export interface Run { command: string; seconds: number; inputs: string; at?: number }
export interface Row { id: string; t: string; command: string; seconds: number; inputs: string; why: 'slow' | 'repeat' | null }

/** The command as it names the work: without the wrappers, the leading `cd` and the worktree's own path. */
const bare = (command: string): string => command.replace(/^\s*cd\s+\S+\s*(?:&&|;)\s*/, '')
  .replace(/^node\s+\S*(?:governed|buildq)\.m?[jt]s'?\s+(?:--\w+\s+\S+\s+)*(?:--\s+)?/, '')
  .replace(/\S*\/\.claude\/worktrees\/[^/\s]+\//g, '').replace(/\s+/g, ' ').trim();

export const idOf = (command: string): string => `slow-${shortHash(bare(command), 6)}`;

const mainOf = (dir: string): string => resolve(dir).replace(/\/\.claude\/worktrees\/[^/]+(?:\/.*)?$/, '');

/** What a measurement reads, as one hash: the checkout's commit and changes, and each file the command names. */
export function inputsOf(dir: string, env: Env, command: string): string {
  if (!measures(command)) return '';
  const git = (...args: string[]): string => gitOut(args, { cwd: dir, env }) ?? '';
  const files = bare(command).split(' ').map((word) => {
    const path = word.replace(/^[^=]*=/, '');
    try { const s = statSync(isAbsolute(path) ? path : join(dir, path)); return s.isFile() ? `${path}:${s.size}:${s.mtimeMs}` : ''; } catch { return ''; }
  });
  return shortHash([git('rev-parse', 'HEAD'), git('diff', 'HEAD'), git('status', '--porcelain'), ...files].join('\n'), 16);
}

function rowsOf(root: string): Row[] {
  return (readText(join(root, LOG)) ?? '').split('\n').flatMap((line) => {
    const row = asRecord(parseJson(line));
    return row && typeof row['id'] === 'string' ? [row as unknown as Row] : [];
  });
}

/** Keeps a finished (or still running) run when it matters: long, or a measurement that may be run again. */
export function noteRun(dir: string, run: Run): Row | null {
  if (run.seconds < REPEAT_S) return null;
  const root = mainOf(dir);
  const id = idOf(run.command);
  const again = run.inputs !== '' && rowsOf(root).some((r) => r.id === id && r.inputs === run.inputs);
  const why = again ? 'repeat' : run.seconds > SLOW_S ? 'slow' : null;
  if (why === null && run.inputs === '') return null;
  const row: Row = { id, t: new Date(run.at ?? Date.now()).toISOString(), command: bare(run.command).slice(0, 200),
    seconds: Math.round(run.seconds), inputs: run.inputs, why };
  try {
    mkdirSync(join(root, '.claude', 'logs'), { recursive: true });
    appendFileSync(join(root, LOG), `${toJson(row)}\n`);
  } catch { return null; }   // a row that cannot be kept is only lost
  return row;
}

/** The rows no bug entry names: one a command, the latest. */
export function owed(root: string): Row[] {
  const files = readLayout(root).files;
  const logs = [files?.['bugs'] ?? 'bugs.md', files?.['workflowBugs'] ?? 'workflow-bugs.md'].map((f) => readText(join(root, f)) ?? '').join('\n');
  const open = new Map<string, Row>();
  for (const row of rowsOf(root)) if (row.why !== null && !logs.includes(row.id)) open.set(row.id, row);
  return [...open.values()];
}

/** What one owed row asks for. */
export const asks = (row: Row): string => `${row.id} (${(row.seconds / 60).toFixed(0)} min${row.why === 'repeat'
  ? ', the same measurement over unchanged inputs: cache its result by a key of its inputs' : ': it owes a fast form'}) ${row.command.slice(0, 90)}`;
