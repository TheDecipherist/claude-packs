// An install from a source checkout copies the emitted .mjs, which git ignores, while the hook registrations come from pack.json and the
// .mts sources. A build older than its sources therefore installs a registration whose file is not there (KWB-382, bandwarp WB-1094:
// app-proof was registered with no app-proof.mjs, and every tool call crashed). So a checkout's build is judged against its sources
// before an install, built when it is behind, and refused, naming `npm run build`, when it still is.
//   isSourceCheckout(root)          true where the .mts sources are (a published package ships none)
//   staleBuild(root)                what is behind: a source with no emitted file, or one changed after the last build
//   ensureFreshBuild(root, build)   builds when stale; returns whether it built; throws when it is still behind
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SOURCE_FOLDERS = ['bin', 'lib', 'global', 'packs'];
/** tsc's memory of the last build; `tsc -b` rewrites it on every run, though it leaves an unchanged output alone. */
const BUILD_MEMORY = join('build', 'tsc.tsbuildinfo');
const REBUILD = 'npm run build';

const isSource = (name: string): boolean => name.endsWith('.mts') && !name.endsWith('.d.mts');

function sourcesUnder(dir: string, found: string[] = []): string[] {
  if (!existsSync(dir)) return found;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    if (entry.isDirectory()) sourcesUnder(join(dir, entry.name), found);
    else if (isSource(entry.name)) found.push(join(dir, entry.name));
  }
  return found;
}

/** True where the .mts sources are: the kit's own checkout (or a worktree of it); a published package ships none. */
export const isSourceCheckout = (root: string): boolean => existsSync(join(root, 'lib', 'cli.mts'));

/** What is behind in a checkout's build, one line each; empty for a package, and for a build that is whole and newer than its sources. */
export function staleBuild(root: string): string[] {
  if (!isSourceCheckout(root)) return [];
  const sources = SOURCE_FOLDERS.flatMap((folder) => sourcesUnder(join(root, folder)));
  const missing = sources.filter((s) => !existsSync(s.replace(/\.mts$/, '.mjs'))).map((s) => `${relative(root, s).replace(/\.mts$/, '.mjs')} is not built`);
  if (missing.length > 0) return missing;
  const memory = join(root, BUILD_MEMORY);
  const builtAt = existsSync(memory) ? statSync(memory).mtimeMs : 0;
  const changed = sources.filter((s) => statSync(s).mtimeMs > builtAt).map((s) => relative(root, s));
  return changed.length > 0 ? [`${changed[0]} changed after the last build${changed.length > 1 ? ` (and ${changed.length - 1} more)` : ''}`] : [];
}

/** `npm run build` in the checkout, its output shown; the exit code. */
export const runBuild = (root: string): number => spawnSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' }).status ?? 1;

/** Builds a stale checkout, then judges it again: true when it built, false when it was fresh. Throws, naming `npm run build`, when the
 *  build fails or leaves a source with no emitted file (a source changed after the build, its output the same, is tolerated). */
export function ensureFreshBuild(root: string, build: (root: string) => number = runBuild): boolean {
  const stale = staleBuild(root);
  if (stale.length === 0) return false;
  if (build(root) !== 0) throw new Error(`the build failed in ${root}, which is behind its sources (${stale[0]}): fix it, then run \`${REBUILD}\` there; nothing was installed`);
  const missing = staleBuild(root).filter((line) => line.endsWith('is not built'));
  if (missing.length > 0) throw new Error(`${root} is behind its sources: ${missing.join('; ')}. Run \`${REBUILD}\` there; nothing was installed`);
  return true;
}

/** For a command about to install from this checkout: builds it when it is behind its sources and runs the same command again with the
 *  new build (what is loaded now is the old one), returning that run's exit code; null when the checkout was fresh and the command
 *  goes on. The second run does not build again (CLAUDE_PACKS_REBUILT), so a build that leaves a file out is refused, not looped on. */
export function freshOrRerun(root: string, entry: string, argv: readonly string[], env: Readonly<Record<string, string | undefined>>): number | null {
  const again = env.CLAUDE_PACKS_REBUILT === '1';
  if (!ensureFreshBuild(root, again ? () => 0 : runBuild)) return null;
  if (again) return null;
  console.log('  the checkout was behind its sources: built it, running the command again with the new build');
  return spawnSync(process.execPath, [entry, ...argv], { stdio: 'inherit', env: { ...env, CLAUDE_PACKS_REBUILT: '1' } }).status ?? 1;
}
