// Reading a project's `.claude/logs/*.jsonl`, the one place: `logs` and `logs skills|rules` both read through it.
import { readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { parseJson } from '../packs/base/hooks/lib/json.mts';
import { commonGitDir, isWorktreeOfProject } from '../packs/base/hooks/lib/project.mts';

/** The logs folder, relative to the project. */
export const LOG_DIR = join('.claude', 'logs');

const real = (p: string): string => { try { return realpathSync(p); } catch { return p; } };

/** The checkouts whose logs `dir`'s project is judged by (KWB-550): the main checkout first, then each worktree of it under
 *  .claude/worktrees/. A hook logs in the checkout its session stands in, so a refusal may sit in any of them. Only `dir` when it
 *  is no git checkout. */
export function checkoutsOf(dir: string): string[] {
  const common = commonGitDir(dir);
  if (common === null) return [dir];
  const main = basename(common) === '.git' ? dirname(common) : real(dir);
  const trees = join(main, '.claude', 'worktrees');
  let names: string[] = [];
  try { names = readdirSync(trees).sort(); } catch { /* no worktree yet */ }
  const all = [main, ...names.map((n) => join(trees, n)).filter((w) => isWorktreeOfProject(main, w))];
  return all.some((c) => real(c) === real(dir)) ? all : [...all, dir];
}

/** `readJsonl` over every checkout of the project, ordered by each line's time. */
export function readJsonlEverywhere(dir: string, name: string): unknown[] {
  const at = (line: unknown): string => String((line as { t?: unknown } | null)?.t ?? '');
  return checkoutsOf(dir).flatMap((c) => readJsonl(c, name)).sort((a, b) => at(a).localeCompare(at(b)));
}

/** Every parsed line of `.claude/logs/<name>.jsonl` and its rotated files (`<name>-<stamp>.jsonl`), oldest file first. */
export function readJsonl(dir: string, name: string): unknown[] {
  const logs = join(dir, LOG_DIR);
  let files: string[] = [];
  try { files = readdirSync(logs).filter((f) => f === `${name}.jsonl` || (f.startsWith(`${name}-`) && f.endsWith('.jsonl'))).sort(); } catch { return []; }
  return files.flatMap((f) => (readText(join(logs, f)) ?? '').split('\n').filter(Boolean).map((l) => parseJson(l)));
}
