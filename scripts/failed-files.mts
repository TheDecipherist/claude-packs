// Which test files a red run has to run again (KWB-596), read from failed-reporter's lines. A failure that names no file that ran
// (a helper's path with no red file to carry it, a run that ended early) is never guessed: it is said, and a gate refuses on it.
import { isAbsolute, relative, resolve } from 'node:path';
import { real } from '../packs/base/hooks/lib/project.mts';
import { parseJson } from '../packs/base/hooks/lib/json.mts';
import type { FailLine } from './failed-reporter.mts';

/** The lines a gate reads: each red test file (from `root`), then a `! ` line for each thing that cannot be mapped. */
export function failedFiles(text: string, ran: readonly string[], root: string): string[] {
  const at = (file: string): string => real(resolve(root, file));
  const known = new Set(ran.map(at));
  const lines = text.split('\n').flatMap((l) => { const v = l ? parseJson<FailLine>(l) : null; return v ? [v] : []; });
  const red = new Set<string>();
  const helpers: string[] = [];
  let carried = 0;
  for (const l of lines) {
    if (l.kind === 'file' && !l.success) { red.add(at(l.file)); carried += l.failed; }
    if (l.kind === 'fail') { if (known.has(at(l.file))) red.add(at(l.file)); else helpers.push(l.file); }
  }
  const unmapped: string[] = [];
  if (!lines.some((l) => l.kind === 'end')) unmapped.push('! the test run ended before its summary');
  if (helpers.length > carried) unmapped.push(`! a failure in ${[...new Set(helpers)].join(', ')} that no red test file accounts for`);
  if (!red.size) unmapped.push('! the run failed and no test file is named red');
  const named = [...red].map((file) => { const rel = relative(real(root), file); return rel.startsWith('..') || isAbsolute(rel) ? file : rel; });
  return [...named, ...unmapped];
}
