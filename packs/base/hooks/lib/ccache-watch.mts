// The cache watch (KWB-581): a compiler cache at 90% of its limit, or one that threw entries out since the last look, is said
// once a session, with the command that raises it. It never blocks and never changes the setting: that is the user's, outside
// the project. What was last seen and which sessions were told are kept in the user's cache folder, beside kit-fresh's answer.
//   watchCache({ env, session })   the words to say, or '' (healthy, no ccache, or this session was told)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ccacheFigures, freeBytes, GB, recommendedBytes } from './ccache.mts';
import type { CacheFigures } from './ccache.mts';
import { readJson, writeJson } from './json.mts';
import { cacheDir } from './kit-fresh-look.mts';
import type { Env } from './types.d.mts';

const NEARLY_FULL = 0.9;
const SESSIONS_KEPT = 50;

interface Seen { cleanups?: number; max?: number; told?: string[] }

export interface Watch { env: Env; session: string; read?: () => CacheFigures | null; free?: (dir: string) => number }

const gb = (bytes: number): string => `${(bytes / GB).toFixed(1)} GB`;

function words(now: CacheFigures, grew: number | null, free: number): string {
  const full = now.max > 0 ? ` of ${gb(now.max)} (${Math.round((100 * now.used) / now.max)}%)` : '';
  const why = grew === null ? 'is nearly full' : `threw entries out since the last look (cleanups ${grew} -> ${now.cleanups})`;
  const size = recommendedBytes(free);
  const raise = size > now.max
    ? `Ask the user whether to raise it, with this command: \`ccache -M ${size / GB}G\` (recommended: a fifth of the disk's ${Math.round(free / GB)} GB free, at most 100 GB).`
    : `Ask the user what to do: the disk has ${Math.round(free / GB)} GB free, so no larger size is recommended (a fifth of it, at most 100 GB, is not above the limit set).`;
  return `ccache-watch: the shared compiler cache ${why}: ${gb(now.used)}${full}, ${now.cleanups} cleanups so far. A full cache ` +
    `evicts what the next worktree's build needs, so it compiles again. ${raise} The cache's setting is the user's own, ` +
    'outside the project: do not change it without their yes.';
}

export function watchCache({ env, session, read = () => ccacheFigures(env), free = freeBytes }: Watch): string {
  const now = read();
  if (now === null) return '';
  const folder = cacheDir(env);
  const file = join(folder, 'ccache-watch.json');
  const seen = readJson<Seen>(file) ?? {};
  // cleanups compare only under the same limit: after a raise, the old ones say nothing
  const before = seen.max === now.max && typeof seen.cleanups === 'number' ? seen.cleanups : null;
  const grew = before !== null && now.cleanups > before ? before : null;
  const nearly = now.max > 0 && now.used >= NEARLY_FULL * now.max;
  const told = seen.told ?? [];
  const say = (nearly || grew !== null) && !told.includes(session);
  mkdirSync(folder, { recursive: true });
  writeJson(file, { cleanups: now.cleanups, max: now.max, told: say ? [...told, session].slice(-SESSIONS_KEPT) : told });
  return say ? words(now, nearly ? null : grew, free(now.dir)) : '';
}
