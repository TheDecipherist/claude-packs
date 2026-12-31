// What a hook's `--selftest` runs on: a throwaway project, the hook run the way Claude Code runs
// it (payload on stdin, CLAUDE_PROJECT_DIR set) and its exit code judged. Every hook proves its
// law this way, so nobody probes a hook by pasting payloads into a shell command, where a guard
// that judges command text can refuse the probe itself (Sub37 WB-4). doctor runs every selftest.
// A selftest module is left out of the repo lint's no-process gates (d-20): it is the one place that runs as a process.
import { spawnSync } from 'node:child_process';
import { existsSync, rmSync, statSync } from 'node:fs';
import { delimiter, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { killGroup } from './child-group.mjs';
import { put, scratchDir, slash, walk } from './files.mjs';
import { gitRun } from './git-run.mjs';
import { toJson } from './json.mjs';
const made = [];
export { put }; // its importers' name for writing a file; files.mts owns it
const SELFTEST_IDENTITY = { name: 'selftest', email: 'selftest@local' };
/** git in a selftest's scratch project, as the selftest; a failure throws, since the selftest's setup failed. */
export const git = (cwd, ...a) => {
    const r = gitRun(a, { cwd, env: process.env, identity: SELFTEST_IDENTITY });
    if (!r.ok)
        throw new Error(`selftest setup: git ${a.join(' ')}: ${r.stderr.trim()}`);
};
/** A commit in a selftest's repo of these files (path to text), written first; the one helper every landing gate's rig uses. */
export function commitFiles(dir, msg, files) {
    for (const [f, t] of Object.entries(files))
        put(join(dir, f), t);
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', msg);
}
/** files: { "rel/path": "text" }; layout, when given, becomes .claude/layout.json. The folder is removed by `verdicts`. */
export function scratchProject(files = {}, layout = null) {
    const dir = scratchDir('cp-selftest-');
    made.push(dir);
    if (layout)
        put(join(dir, '.claude/layout.json'), toJson(layout));
    for (const [rel, text] of Object.entries(files))
        put(join(dir, rel), text);
    return dir;
}
/** A worktree step that fires a Bash command (KWB-204: the rows of a command judge differ only in label, command and want). */
export const bashStep = (label, command, want) => ({ label, event: { tool_name: 'Bash', tool_input: { command } }, want });
// The runner's own logs are not a judge's writes (the runner writes them for every hook, a judge or not).
const RUNNER_LOGS = /(?:^|\/)\.claude\/(?:hooks\.log|logs\/)/;
/** Every file under `dir` with its size and mtime, but the runner's logs: the state a judge's selftest must leave as it was. */
export function snapshot(dir) {
    const seen = new Map();
    for (const file of walk(dir)) {
        const rel = slash(relative(dir, file));
        if (RUNNER_LOGS.test(rel))
            continue;
        const s = statSync(file);
        seen.set(rel, `${s.size}:${s.mtimeMs}`);
    }
    return seen;
}
/** The files that differ from a `snapshot` taken before (added, changed or gone): a judge's selftest row is `writtenSince(...).length`, wanted 0. */
export function writtenSince(dir, before) {
    const now = snapshot(dir);
    return [...new Set([...before.keys(), ...now.keys()])].filter((k) => before.get(k) !== now.get(k)).sort();
}
// A hook event goes through run-hooks.mjs, the way settings.json runs every kit hook (KWB-24), so each selftest proves the
// hook inside the runner; a by-hand mode (args, e.g. --init) runs the hook file itself.
// `env` is laid over this process's own, so a selftest plants a variable without changing the process.
const RUNNER = fileURLToPath(new URL('../run-hooks.mjs', import.meta.url));
export const runHook = (hook, dir, payload, args = [], env = {}) => {
    // detached: its own process group, so what the hook left running is ended with it (KWB-205); spawnSync takes it, its typings do not list it
    const options = { cwd: dir, input: payload ? toJson(payload) : '', encoding: 'utf8', env: { ...process.env, ...env, CLAUDE_PROJECT_DIR: dir }, detached: true };
    const r = spawnSync(process.execPath, args.length || !existsSync(RUNNER) ? [hook, ...args] : [RUNNER, hook], options);
    if (r.pid)
        killGroup(r.pid);
    return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
};
/** This machine's PATH without the folders that hold any of these programs, so a selftest can say they are missing wherever it runs. */
export const pathWithout = (...binaries) => (process.env['PATH'] ?? '').split(delimiter)
    .filter((d) => !binaries.some((b) => [b, `${b}.exe`, `${b}.cmd`].some((n) => existsSync(join(d, n))))).join(delimiter);
export const writeOf = (file_path, content = '// new\n') => ({ tool_name: 'Write', tool_input: { file_path, content } });
export const editOf = (file_path, old_string = 'a', new_string = 'b') => ({ tool_name: 'Edit', tool_input: { file_path, old_string, new_string } });
export const bashOf = (command, cwd) => ({ tool_name: 'Bash', tool_input: { command }, ...(cwd ? { cwd } : {}) });
/** A command judge's selftest rig: a scratch project, its snapshot for the write trap, and `sh`, which runs one command through the hook
 *  and gives its exit code (the setup every Bash judge's selftest opened with, written once). */
export function bashRig(hookFile, files = { 'a.txt': 'one\n' }) {
    const dir = scratchProject(files);
    return { dir, before: snapshot(dir), sh: (cmd) => runHook(hookFile, dir, bashOf(cmd, dir)).status };
}
/** A transcript whose last prompt is `words`, for a hook that reads what the user asked this turn (suite-once, no-find). */
export function promptFile(dir, name, words) {
    const file = join(dir, `${name}.jsonl`);
    put(file, `${toJson({ type: 'user', message: { content: words } })}\n`);
    return file;
}
// cases: [label, actual, wanted]. Prints "<name> selftest: OK (n cases)" or each failure; exit code.
export function verdicts(name, cases) {
    for (const dir of made.splice(0))
        rmSync(dir, { recursive: true, force: true });
    const bad = cases.filter(([, got, want]) => got !== want);
    for (const [label, got, want] of bad)
        console.error(`${name} selftest FAILED: ${label} (got ${got}, wanted ${want})`);
    if (!bad.length)
        console.log(`${name} selftest: OK (${cases.length} cases)`);
    return bad.length ? 1 : 0;
}
/** A fixture's files: `base`, with each of `over` put in (a text) or taken out (null). */
export const withFiles = (base, over) => {
    const files = { ...base };
    for (const [rel, text] of Object.entries(over)) {
        if (text === null)
            delete files[rel];
        else
            files[rel] = text;
    }
    return files;
};
/** A payload's verdict: the exit code, or 99 when the hook refused for a reason other than every one of `names`. */
export const judgedBy = (hook) => (dir, payload, ...names) => {
    const r = runHook(hook, dir, payload);
    return r.status === 2 && !names.every((n) => r.stderr.includes(n)) ? 99 : r.status;
};
