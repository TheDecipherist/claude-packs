// The scratch folder a refusal advises (KWB-381): one that git ignores in this repository, so a file put there by the advice is
// never untracked litter. The layout's scratch folder when git ignores it, else the first folder the layout names for build
// output that git ignores, else the scratch folder itself (the install adds it to .gitignore).
import { gitRun } from './git-run.mts';
import { scratchFolder } from './layout.mts';
import { join } from 'node:path';
import { repoOf } from './project.mts';
import type { Env, Layout } from './types.d.mts';

/** True when git ignores a file inside `folder` (a folder not yet made counts: the pattern decides). */
export const gitIgnores = (root: string, folder: string, env: Env): boolean => gitIgnoresPath(root, `${folder}/x`, env);

/** Whether git ignores this path of the project (a tracked file is not ignored, whatever a pattern says). */
export function gitIgnoresPath(root: string, path: string, env: Env): boolean {
  if (repoOf(join(root, 'x')) === null) return false;   // no repository to ask: no process to start (KWB-600)
  return gitRun(['check-ignore', '-q', '--', path], { cwd: root, env }).ok;
}

/** A build-output glob's folder: "build/**" is build, "out/*.o" is out; a glob with no folder names none. */
const folderOfGlob = (glob: string): string | null => {
  const head = glob.replace(/^\.\//, '').split('/').filter((s) => s !== '' && !/[*?[{]/.test(s) && s !== '**');
  const first = glob.replace(/^\.\//, '').split('/')[0] ?? '';
  return head.length && head[0] === first ? head[0] ?? null : null;
};

export function advisedScratch(root: string, layout: Layout, env: Env): string {
  const scratch = scratchFolder(layout);
  if (gitIgnores(root, scratch, env)) return scratch;
  const out = Array.isArray(layout.buildOutput) ? layout.buildOutput : ['build/**'];
  for (const glob of out) {
    const folder = typeof glob === 'string' ? folderOfGlob(glob) : null;
    if (folder !== null && gitIgnores(root, `${folder}/scratch`, env)) return `${folder}/scratch`;
  }
  return scratch;
}

/** Whether a file lies in the project's scratch folder (the layout's, or the one a refusal advises): a throwaway script or a planted
 *  fault there is no project source (KWB-422, KWB-432). git is asked only for a path that could be one. */
export function inScratch(root: string, layout: Layout, rel: string, env: Env): boolean {
  if (rel.startsWith(`${scratchFolder(layout)}/`)) return true;
  return /(?:^|\/)scratch\//.test(rel) && rel.startsWith(`${advisedScratch(root, layout, env)}/`);
}
