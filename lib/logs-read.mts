// Reading a project's `.claude/logs/*.jsonl`, the one place: `logs` and `logs skills|rules` both read through it.
import { join } from 'node:path';
import { checkoutsOf } from '../packs/base/hooks/lib/checkouts.mts';
import { parseJson } from '../packs/base/hooks/lib/json.mts';
import { logFiles, readLogText } from '../packs/base/hooks/lib/log-retention.mts';

/** The logs folder, relative to the project. */
export const LOG_DIR = join('.claude', 'logs');

export { checkoutsOf };

/** `readJsonl` over every checkout of the project, ordered by each line's time. */
export function readJsonlEverywhere(dir: string, name: string): unknown[] {
  const at = (line: unknown): string => String((line as { t?: unknown } | null)?.t ?? '');
  return checkoutsOf(dir).flatMap((c) => readJsonl(c, name)).sort((a, b) => at(a).localeCompare(at(b)));
}

/** Every parsed line of `.claude/logs/<name>.jsonl` and its rotated files (`<name>-<stamp>.jsonl`), oldest file first. */
export function readJsonl(dir: string, name: string): unknown[] {
  const files = logFiles(join(dir, LOG_DIR), (f) => f === `${name}.jsonl` || (f.startsWith(`${name}-`) && f.endsWith('.jsonl')));
  return files.flatMap((f) => readLogText(f).split('\n').filter(Boolean).map((l) => parseJson(l)));
}
