// What doctor reads of an install's files and of the kit it runs (KWB-385, bandwarp WB-1094 and WB-1095: doctor said OK while every tool
// call crashed with "Cannot find module" and while node_modules held a kit other than the lock's). A file is named where it is wanted:
//   unshippedProblems(dir, settingsText)  a hook or tool settings.json runs that is not in .claude
//   importProblems(dir)                   a relative import of an installed file whose target is not installed
//   untrackedImportProblems(dir)          a tracked file importing one git does not track: a checkout of the commit lacks it (KWB-587)
//   kitDriftProblems(dir)                 node_modules' kit against the lock's "kit": the one every kit command and the status line runs
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { readText, slash } from '../packs/base/hooks/lib/files.mts';
import { gitRun } from '../packs/base/hooks/lib/git-run.mts';
import { KIT, lockVersion, packageVersion } from '../packs/base/hooks/lib/kit-version.mts';

const RUNS = /\.claude\/((?:hooks|tools)\/[\w-]+\.(?:mjs|py))\b/g;
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"\n$]+)\1/g;
const EMITTED = /\.mjs$/;

/** The hook and tool files settings.json runs, named, that are not installed: each call to them crashes on the missing file. */
export function unshippedProblems(projectDir: string, settingsText: string): string[] {
  const wanted = new Set([...settingsText.matchAll(RUNS)].map((m) => m[1] ?? ''));
  return [...wanted].filter((rel) => !existsSync(join(projectDir, '.claude', rel)))
    .map((rel) => `settings.json runs .claude/${rel}, which is not installed, so every call it judges crashes (run update; in a kit checkout, \`npm run build\` first)`);
}

function installedFiles(dir: string, found: string[] = []): string[] {
  if (!existsSync(dir)) return found;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) { if (entry.name !== 'bin' && entry.name !== 'node_modules') installedFiles(join(dir, entry.name), found); }
    else if (EMITTED.test(entry.name)) found.push(join(dir, entry.name));
  }
  return found;
}

/** Each relative import of the installed hooks and tools: the importing file, what it names, and where that is. */
function imports(claude: string): { file: string; target: string; at: string }[] {
  return [...installedFiles(join(claude, 'hooks')), ...installedFiles(join(claude, 'tools'))].flatMap((file) =>
    [...(readText(file) ?? '').matchAll(IMPORT)].map((m) => ({ file, target: m[2] ?? '', at: resolve(dirname(file), m[2] ?? '') })));
}

/** The relative imports of the installed hooks and tools whose target is not installed, one line per import (a template-built path is not read). */
export function importProblems(projectDir: string): string[] {
  const claude = join(projectDir, '.claude');
  return imports(claude).filter((i) => !existsSync(i.at)).map((i) =>
    `.claude/${slash(relative(claude, i.file))} imports ${i.target}, which is not installed, so it crashes when it loads (run update; in a kit checkout, \`npm run build\` first)`);
}

/** The files on this disk that a committed hook or tool imports and git does not track (KWB-587): every call crashes wherever the
 *  commit is checked out. A file git does not track itself (a first install, a `.claude` the project ignores) is not judged. */
export function untrackedImportProblems(projectDir: string): string[] {
  const listed = gitRun(['ls-files', '-z', '--', '.claude'], { cwd: projectDir, env: process.env });
  if (!listed.ok) return [];
  const tracked = new Set(listed.stdout.split('\0').filter(Boolean));
  const rel = (path: string): string => slash(relative(projectDir, path));
  return imports(join(projectDir, '.claude')).filter((i) => existsSync(i.at) && tracked.has(rel(i.file)) && !tracked.has(rel(i.at))).map((i) =>
    `${rel(i.file)} is in git and imports ${rel(i.at)}, which git does not track, so it crashes wherever this commit is checked out: \`git add -- ${rel(i.at)}\``);
}

/** The kit in node_modules against the lock's: a project installed with one kit and running another (the status line and every kit command run node_modules'). */
export function kitDriftProblems(projectDir: string): string[] {
  const have = packageVersion(projectDir);
  const want = lockVersion(projectDir);
  if (have === null || want === null || have === want) return [];
  return [`node_modules holds ${KIT} ${have}, but the lock says kit ${want}: \`.claude/tools/kit.mjs\` refuses it and the status line shows ${have}. ` +
    `Relink it: \`npm install --save-dev ${KIT}@${want}\`, or from a kit checkout \`update\` links the project to it`];
}
