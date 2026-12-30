// A configured build folder that cannot build, said before the build stops inside it (KWB-592): a folder that lost its CMakeFiles
// (ninja: "loading 'CMakeFiles/rules.ninja': No such file or directory"), a cached compiler that is gone, and a C header folder of
// one Apple developer folder cached beside the compiler of another (a Command Line Tools include before Xcode's libc++: "didn't
// find libc++'s <stddef.h>"). Each says what to do. compile-cache asks on a build.
//   treeFault(cmd, cwd, env) -> the first such folder's words, or null. A command that configures first is not judged: it may
//     be the reconfigure that mends the folder.
import { execFileSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { basenameOf, whatRuns } from './commands.mts';
import { foldersBuiltBy } from './compile-cache.mts';
import { readText } from './files.mts';
import { commandsIn } from './shell-lex.mts';

type Env = Readonly<Record<string, string | undefined>>;

const HEAD_BYTES = 1 << 16;

/** A generated build file's first part: its include of CMakeFiles stands at the top. */
function head(file: string): string {
  let fd = -1;
  try {
    fd = openSync(file, 'r');
    const buf = Buffer.alloc(HEAD_BYTES);
    return buf.toString('latin1', 0, readSync(fd, buf, 0, buf.length, 0));
  } catch {
    return '';
  } finally {
    if (fd >= 0) closeSync(fd);
  }
}

/** What a tool prints (`xcrun --find`, `xcode-select -p`), from the caller's PATH; null where it has none. */
function said(tool: string, args: readonly string[], env: Env): string | null {
  try {
    return execFileSync(tool, [...args], { encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'], env: { ...env } }).trim() || null;
  } catch {
    return null;
  }
}

/** The Apple developer folder a path is in, or null. */
const developerOf = (path: string): string | null => /^(\/Library\/Developer\/CommandLineTools|.*?\.app\/Contents\/Developer)(?=\/|$)/.exec(path)?.[1] ?? null;

/** The cache's entries a configure or a person set: name and value (never CMake's INTERNAL notes). */
const entries = (text: string): [string, string][] => [...text.matchAll(/^([A-Za-z_][\w.+-]*):(?:PATH|FILEPATH|STRING|UNINITIALIZED)=(.*)$/gm)].map((m) => [m[1] ?? '', (m[2] ?? '').trim()]);

function fault(dir: string, env: Env): string | null {
  const text = readText(join(dir, 'CMakeCache.txt'));
  if (text === null) return null;
  const built = ['build.ninja', 'Makefile'].map((f) => join(dir, f)).filter(existsSync);
  if (!built.length) return null;   // a configure that wrote no build system leaves nothing to build (KWB-324)
  const source = /^CMAKE_HOME_DIRECTORY:INTERNAL=(.*)$/m.exec(text)?.[1]?.trim() ?? '<the source folder>';
  const configure = `cmake -S ${source} -B ${dir}`;
  if (!existsSync(join(dir, 'CMakeFiles')) && built.some((f) => head(f).includes('CMakeFiles/'))) {
    return `${dir} is configured but has no CMakeFiles folder (part of the tree was cleared), so the build stops at once.\nReconfigure it from its own cache, then build:\n    ${configure}`;
  }
  const values = entries(text);
  const compilers = values.filter(([name]) => name === 'CMAKE_CXX_COMPILER' || name === 'CMAKE_C_COMPILER');
  const gone = compilers.find(([, path]) => isAbsolute(path) && !existsSync(path));
  if (gone) {
    const [name, path] = gone;
    const found = said('xcrun', ['--find', name === 'CMAKE_C_COMPILER' ? 'clang' : 'clang++'], env);
    return `${dir} is configured with a compiler that is gone: ${name}=${path}.\nReconfigure with the compiler there is now ` +
      `(CMake then clears the cache, so give the first configure's -D options again):\n    ${configure} -D${name}=${found ?? '<the compiler\'s path>'}`;
  }
  const cxx = compilers.find(([name]) => name === 'CMAKE_CXX_COMPILER')?.[1] ?? '';
  const headers = values.flatMap(([name, value]) => value.split(';').filter((p) => /\/SDKs\/[^/]+\.sdk\/usr\/include(\/|$)/.test(p)).map((p) => ({ name, path: p })));
  if (!headers.length) return null;
  const developer = env['DEVELOPER_DIR'] ?? said('xcode-select', ['-p'], env);
  const own = cxx.startsWith('/usr/bin/') ? developer : developerOf(cxx);   // /usr/bin's compiler is the active folder's
  const stale = headers.find((h) => own !== null && developerOf(h.path) !== null && developerOf(h.path) !== own);
  if (!stale) return null;
  const unset = `${stale.name.replace(/_(INCLUDE_DIRS?|DIR)$/, '')}_*`;
  return `${dir} caches ${stale.name}=${stale.path}, a C header folder of another developer folder than its compiler's (${own}), ` +
    `which comes before that compiler's libc++ and stops the build in <cstddef>.\nReconfigure without it (compiler: xcrun --find clang++):\n    ${configure} -U "${unset}"`;
}

/** Whether a command configures: `cmake` run for anything but a build, an install or a script. */
const configures = (cmd: string, cwd: string): boolean => commandsIn(cmd, cwd, homedir()).some((run) => {
  const [exe = '', ...args] = whatRuns(run.words).program;
  return basenameOf(exe) === 'cmake' && !args.some((a) => ['--build', '--install', '-E', '-P', '--version'].includes(a));
});

export function treeFault(cmd: string, cwd: string, env: Env): string | null {
  const dirs = foldersBuiltBy(cmd, cwd);
  if (!dirs.length || configures(cmd, cwd)) return null;
  for (const dir of dirs) {
    const found = fault(dir, env);
    if (found !== null) return found;
  }
  return null;
}
