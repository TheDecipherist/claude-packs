// The second half of start-project (KWB-456): the newest published kit installed into the new project and committed as its
// second commit. The version is whatever npm resolves when this runs (`@latest`), never a number written here. Nothing is committed
// unless every step passed: a failed install or doctor leaves the repository with its first commit and says why.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { gitRun } from '../hooks/lib/git-run.mjs';
import { readJson } from '../hooks/lib/json.mjs';
export const KIT_PACKAGE = '@thedecipherist/claude-packs';
const LOCK = join('.claude', 'claude-packs.lock.json');
/** Runs one command in `cwd`; true when it exited 0, else its output goes to `say`. */
function step(cwd, label, cmd, args, say) {
    const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', env: process.env, maxBuffer: 64 * 1024 * 1024 });
    if (r.status === 0)
        return true;
    say(`start-project: ${label} failed (exit ${r.status ?? 'none'}): ${cmd} ${args.join(' ')}`);
    for (const line of `${r.stdout ?? ''}${r.stderr ?? ''}${r.error ? String(r.error.message) : ''}`.trim().split('\n').slice(-25))
        say(`  ${line}`);
    return false;
}
/** The packs a sibling project installed, read from its lock; null (with a line said) when it has none. */
function packsLike(project, say) {
    const lock = readJson(join(project, LOCK));
    if (!lock?.packs?.length) {
        say(`start-project: --like ${project}: no ${LOCK} with packs there`);
        return null;
    }
    return [...lock.packs];
}
/** Installs the kit in `target` (which has its first commit), runs init and doctor, and commits the result by name. Returns the exit code. */
export function installKit(target, kit, say) {
    let packs = kit.packs;
    if (kit.like) {
        packs = packsLike(kit.like, say);
        if (!packs)
            return 1;
    }
    if (!existsSync(join(target, 'package.json')) && !step(target, 'npm init', 'npm', ['init', '-y'], say))
        return 1;
    const spec = kit.from.length ? kit.from : [`${KIT_PACKAGE}@latest`];
    if (!step(target, 'the kit install', 'npm', ['install', '--save-dev', ...spec], say))
        return 1;
    const cli = ['--no-install', KIT_PACKAGE];
    const init = packs ? ['init', ...packs, '--dir', target] : ['init', '--auto', '--dir', target];
    if (!step(target, 'init', 'npx', [...cli, ...init], say))
        return 1;
    if (!step(target, 'doctor', 'npx', [...cli, 'doctor', '--dir', target], say))
        return 1;
    const status = gitRun(['status', '--porcelain', '--', '.gitignore'], { cwd: target, env: process.env }).stdout.trim();
    const paths = ['package.json', 'package-lock.json', '.claude', 'CLAUDE.md', ...(status ? ['.gitignore'] : [])].filter((p) => existsSync(join(target, p)));
    const git = (...args) => {
        const r = gitRun(args, { cwd: target, env: process.env });
        if (!r.ok)
            say(`start-project: git ${args[0]} failed: ${(r.stderr || r.stdout).trim()}`);
        return r.ok;
    };
    if (!git('add', ...paths))
        return 1;
    if (!git('commit', '-q', '-m', 'Install the claude-packs kit', '--', ...paths))
        return 1;
    const installed = readJson(join(target, 'node_modules', KIT_PACKAGE, 'package.json'))?.version ?? 'unknown';
    const lock = readJson(join(target, LOCK));
    say(`start-project: installed ${KIT_PACKAGE} ${installed}; packs: ${(lock?.packs ?? []).join(', ') || '(base configuration)'}`);
    say(`start-project: second commit ${gitRun(['rev-parse', '--short', 'HEAD'], { cwd: target, env: process.env }).stdout.trim()}`);
    return 0;
}
