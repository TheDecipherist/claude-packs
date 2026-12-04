// KWB-112: every C and C++ build compiles through the shared compiler cache, so a worktree's first build compiles only
// what its branch changed. ccache's cache lives outside every project (the user's cache folder) and is shared by every
// worktree and project on the machine; a build folder whose CMakeCache.txt names no ccache launcher wastes it. Its base
// directory is the source root, so the same file in another worktree hashes the same.
import { execFileSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { basenameOf, whatRuns } from './commands.mjs';
import { readText } from './files.mjs';
import { commandsIn } from './shell-lex.mjs';
/** Whether ccache can be run here. */
export function ccacheInstalled() {
    try {
        execFileSync('ccache', ['--version'], { stdio: 'ignore', timeout: 5000 });
        return true;
    }
    catch {
        return false;
    }
}
/** The build folder one program builds: `cmake --build <dir>` and `ninja -C <dir>`; null for any other. */
function builtBy(program) {
    const exe = basenameOf(program[0] ?? '');
    const flag = exe === 'cmake' ? '--build' : exe === 'ninja' ? '-C' : null;
    const i = flag ? program.indexOf(flag) : -1;
    const dir = i >= 0 ? program[i + 1] : undefined;
    return dir && !dir.startsWith('-') ? dir : null;
}
/** The build folders a command builds, each from the folder every cd before it left, whatever joins them (KWB-322: after
 *  `cd <wt>;` a relative folder was read against the call's cwd); a build named in a quote or an echo is no build. */
export function foldersBuiltBy(cmd, cwd) {
    const home = homedir();
    return commandsIn(cmd, cwd, home).flatMap((run) => {
        const dir = builtBy(whatRuns(run.words).program)?.replace(/^~(?=\/|$)/, home);
        return dir ? [isAbsolute(dir) ? dir : join(run.cwd, dir)] : [];
    });
}
/** What a configure writes once it has generated a build system (Ninja, Makefiles, Xcode, Visual Studio). */
const BUILD_SYSTEMS = ['build.ninja', 'Makefile', 'CMakeFiles/rules.ninja', 'CMakeFiles/Makefile2', 'ALL_BUILD.vcxproj'];
/** Whether a file names ccache anywhere, however large: read in chunks, never through `readText`, whose 8 MB cap read a
 *  9 MB build.ninja as empty and judged a cached folder uncached (KWB-380). A match across a chunk's end is kept by
 *  carrying the last bytes over. */
export function namesCcache(file) {
    const word = 'ccache';
    const buf = Buffer.alloc(1 << 20);
    let tail = '';
    let fd = -1;
    try {
        fd = openSync(file, 'r');
        for (let n = readSync(fd, buf, 0, buf.length, null); n > 0; n = readSync(fd, buf, 0, buf.length, null)) {
            const chunk = tail + buf.toString('latin1', 0, n);
            if (chunk.includes(word))
                return true;
            tail = chunk.slice(-(word.length - 1));
        }
    }
    catch {
        return false; // missing or unreadable: it names nothing
    }
    finally {
        if (fd >= 0)
            closeSync(fd);
    }
    return false;
}
/** Whether a configured build folder compiles C++ without the cache. A launcher set in the CMakeLists (`set(...)`, the
    usual way) is not in CMakeCache.txt, only in the generated build rules, so both are read. */
export function uncached(dir) {
    const cache = join(dir, 'CMakeCache.txt');
    if (!existsSync(cache))
        return false; // not configured yet: nothing to judge
    // a configure that stopped before it wrote a build system leaves nothing to build (KWB-324)
    if (!BUILD_SYSTEMS.some((rel) => existsSync(join(dir, rel))))
        return false;
    const text = readText(cache) ?? '';
    if (!/^CMAKE_CXX_COMPILER:/m.test(text))
        return false; // no C++ here
    if (/^CMAKE_CXX_COMPILER_LAUNCHER:[A-Z]+=.*ccache/m.test(text))
        return false;
    // Ninja puts the launcher in rules.ninja or, as a LAUNCHER variable, in build.ninja: either one is enough
    const generated = ['CMakeFiles/rules.ninja', 'build.ninja'].map((rel) => join(dir, rel)).filter(existsSync);
    return !generated.some(namesCcache);
}
/** The first build folder of a command that compiles without the cache, or null. */
export function uncachedBuild(cmd, cwd, installed = ccacheInstalled) {
    const dirs = foldersBuiltBy(cmd, cwd);
    if (!dirs.length || !installed())
        return null;
    return dirs.find(uncached) ?? null;
}
// The launcher is one word: JUCE configures its juceaide tool as a nested project and passes the launcher down, and a
// launcher list (`cmake -E env CCACHE_BASEDIR=... ccache`) broke that configure ("Unknown argument -E"). Worktrees share
// entries through ccache's own base_dir, set once on the machine to the folder that holds the projects.
export const cacheFix = [
    'Add this to the top-level CMakeLists.txt, after project(), then configure again (cmake -B <dir> ...):',
    '    find_program (CCACHE_PROGRAM ccache)',
    '    if (CCACHE_PROGRAM)  # a shared cache: a file compiled in one worktree is reused by every other',
    '        set (CMAKE_C_COMPILER_LAUNCHER "${CCACHE_PROGRAM}")',
    '        set (CMAKE_CXX_COMPILER_LAUNCHER "${CCACHE_PROGRAM}")',
    '        set (CMAKE_OBJCXX_COMPILER_LAUNCHER "${CCACHE_PROGRAM}")',
    '    endif ()',
    'And once on the machine, so every worktree of every project shares entries: ccache --set-config base_dir=<the folder',
    'that holds the projects> (with hash_dir = false), and a size for them all: ccache -M 100G.',
    'The rule cpp-builds-share-one-compiler-cache says why, and the build-preflight skill how to prove it hits.',
].join('\n');
