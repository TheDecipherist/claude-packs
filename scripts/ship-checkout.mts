// The ship leaves the kit's main checkout on main at the release (KWB-544): the projects beside the kit link to that checkout, and
// the landing moves only the main ref when the checkout is on another branch. It is switched only when nothing there can be lost (no
// uncommitted change, no commit main lacks); otherwise the ship says plainly that it could not, and why. It is then built (KWB-566): a
// linked project runs that checkout's emitted .mjs, so a checkout that only moved ran the old build's `logs` and installed old hooks.
import { spawnSync } from 'node:child_process';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import type { Env } from '../packs/base/hooks/lib/types.d.mts';

type Say = (line: string) => void;
type Build = (checkout: string, env: Env) => boolean;

const npmBuild: Build = (checkout, env) => spawnSync('npm', ['run', 'build'], { cwd: checkout, env: { ...env }, encoding: 'utf8' }).status === 0;

/** True when `checkout` is on main at `sha` and built there afterwards. */
export function leaveMainCheckout(checkout: string, sha: string, env: Env, log: Say, error: Say, build: Build = npmBuild): boolean {
  const git = (...args: string[]) => gitRun(args, { cwd: checkout, env });
  const could = (why: string): false => {
    error(`the main checkout ${checkout} could not be left on main at ${sha.slice(0, 7)}: ${why}. Projects linked to it refuse \`update\` until it is there ` +
      `(\`git switch main && git merge --ff-only ${sha.slice(0, 7)} && npm run build\` in it).`);
    return false;
  };
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD').stdout.trim();
  const built = (): boolean => {
    if (build(checkout, env)) return true;
    error(`the main checkout ${checkout} is on main at ${sha.slice(0, 7)} but \`npm run build\` failed there: projects linked to it run an older build until it passes.`);
    return false;
  };
  if (branch === 'main' && git('rev-parse', 'HEAD').stdout.trim() === sha) return built();
  if (git('status', '--porcelain', '--untracked-files=no').stdout.trim() !== '') return could(`it has uncommitted changes (on ${branch})`);
  if (branch !== 'main') {
    if (!git('merge-base', '--is-ancestor', 'HEAD', sha).ok) return could(`${branch} has commits main does not hold`);
    const switched = git('switch', 'main');
    if (!switched.ok) return could(`switching from ${branch} failed: ${switched.stderr.trim().split('\n')[0] ?? ''}`);
  }
  const moved = git('merge', '--ff-only', sha);
  if (!moved.ok) return could(`its main does not fast-forward: ${moved.stderr.trim().split('\n')[0] ?? ''}`);
  log(`  the main checkout ${checkout} is on main at ${sha.slice(0, 7)}${branch === 'main' ? '' : ` (it was on ${branch})`}`);
  return built();
}
