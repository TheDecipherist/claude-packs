// `machine install`'s compiler cache step (KWB-581): the settings every worktree of every project needs to share one cache,
// set when unset or wrong, each change said with what it was. base_dir: the folder that holds the projects (kept when it
// already holds this one; widened when it names something inside that folder; left alone, and said, when it is elsewhere).
// hash_dir: false. max_size: raised to the recommended size when smaller and the disk has room. A value the environment sets
// is left to the environment. With no ccache this does nothing (compile-cache speaks to that).
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { dirname, sep } from 'node:path';
import { ccacheConfig, freeBytes, GB, recommendedBytes, sizeBytes } from '../packs/base/hooks/lib/ccache.mts';
import type { CacheSetting } from '../packs/base/hooks/lib/ccache.mts';
import type { Env, Logger } from '../packs/base/hooks/lib/types.d.mts';
import { mainOf } from './lsp-cli.mts';

export interface CcacheSetup { env: Env; log: Logger; free?: (dir: string) => number }

const real = (path: string): string => {
  try { return realpathSync(path); } catch { return path; }
};
const holds = (folder: string, path: string): boolean => path === folder || path.startsWith(folder.endsWith(sep) ? folder : folder + sep);

/** The base_dir to set, or null to leave it; `log` hears of one left that does not serve this project. */
function baseDir(dir: string, env: Env, now: string, log: Logger): string | null {
  const project = real(mainOf(dir, env));
  const projects = dirname(project);
  if (dirname(projects) === projects) return null;   // the disk's root: no folder "holds the projects"
  if (now === '') return projects;
  const set = real(now);
  if (holds(set, projects)) return null;
  if (holds(projects, set)) return projects;   // one project, or another folder inside: shares too little
  log(`  ccache: base_dir ${now} does not hold ${project}: left as it is (worktrees here share no entries until it does)`);
  return null;
}

export function ccacheSetup(dir: string, { env, log, free = freeBytes }: CcacheSetup): void {
  const config = ccacheConfig(env);
  if (config === null) return;
  const mine = (key: string): CacheSetting | null => {
    const setting = config.get(key);
    return setting === undefined || setting.origin === 'environment' ? null : setting;
  };
  const set = (key: string, value: string, was: string, why: string): void => {
    try {
      execFileSync('ccache', ['--set-config', `${key}=${value}`], { env: env as NodeJS.ProcessEnv, timeout: 5000, stdio: 'ignore' });
      log(`  ccache: ${key} ${was || '(unset)'} -> ${value} (${why})`);
    } catch (e) {
      log(`  ccache: ${key} could not be set to ${value}: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  const base = mine('base_dir');
  const folder = base === null ? null : baseDir(dir, env, base.value, log);
  if (base !== null && folder !== null) set('base_dir', folder, base.value, 'the folder that holds the projects, so worktrees share entries');
  const hash = mine('hash_dir');
  if (hash !== null && hash.value !== 'false') set('hash_dir', 'false', hash.value, 'the same file in another folder hits the same entry');
  const max = mine('max_size');
  const now = sizeBytes(max?.value ?? '');
  const room = free(config.get('cache_dir')?.value ?? '');
  const size = recommendedBytes(room);
  if (max !== null && now > 0 && now < size) set('max_size', `${size / GB}G`, max.value, `a fifth of ${Math.round(room / GB)} GB free, at most 100 GB`);
}
