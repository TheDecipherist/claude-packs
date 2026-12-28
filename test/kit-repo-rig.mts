// A kit checkout as git holds it, for the tests of what a linked project may update from (KWB-544): a package.json with a version,
// one commit on main and a tag per published version.
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { put, scratchDir } from '../packs/base/hooks/lib/files.mts';

export const KIT_PACKAGE = '@thedecipherist/claude-packs';

export function gitIn(dir: string, ...args: string[]): string {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

export function commitVersion(kit: string, version: string): string {
  put(join(kit, 'package.json'), JSON.stringify({ name: KIT_PACKAGE, version }));
  gitIn(kit, 'add', 'package.json');
  gitIn(kit, 'commit', '-qm', version);
  return gitIn(kit, 'rev-parse', 'HEAD');
}

/** A kit checkout on main at `version`, tagged as published. */
export function kitRepo(version = '2.1.17'): string {
  const kit = scratchDir('kit-repo-');
  gitIn(kit, 'init', '-q', '-b', 'main');
  commitVersion(kit, version);
  gitIn(kit, 'tag', `v${version}`);
  return kit;
}
