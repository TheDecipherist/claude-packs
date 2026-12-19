// learn-as-you-go (PostToolUse, a write to a bug log; KWB-448): when a new entry lands in bugs.md or workflow-bugs.md, it is searched
// in the one index of past bugs and fixes (lib/bug-index.mts). Past the threshold it says "this looks like a repeat of <id>: run
// learn-as-you-go" with the earlier entry's prevention: a `kit:` prevention means the fix exists in claude-packs, and when this
// project's installed kit (its lock's kitCommit) is older than the commit that fixed it, the answer is to update the kit, never to
// apply the fix again by hand. Nothing past the threshold: nothing said. A judge: it refuses nothing and writes nothing in the project.
// The log is the project's `files.bugs` / `files.workflowBugs`, else bugs.md and workflow-bugs.md; a new entry is one the cache did
// not hold for that log (a log seen for the first time is only read, so a whole old log is never told as new).
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe } from './lib/bug-say.mjs';
import { loadIndex, search } from './lib/bug-index.mjs';
import { parseLog } from './lib/bug-parse.mjs';
import { cachePath, readCache } from './lib/bug-sources.mjs';
import { OTHER_ROW, REPEAT_ROW, plantWorld } from './lib/bug-selftest.mjs';
import { put, readText } from './lib/files.mjs';
import { isMain, runAsHook } from './lib/hook-log.mjs';
import { parseJson, toJson } from './lib/json.mjs';
import { checkoutRoot, insideProject } from './lib/project.mjs';
import { bashOf, runHook, snapshot, verdicts, writtenSince } from './lib/selftest.mjs';
import { pass, say } from './lib/verdict.mjs';
import { writesOf } from './lib/writes.mjs';
const real = (p) => { try {
    return realpathSync(p);
}
catch {
    return p;
} };
/** Which files are this project's bug logs, by name. */
const logNames = (files) => [files?.['bugs'] ?? 'bugs.md', files?.['workflowBugs'] ?? 'workflow-bugs.md'];
export const hook = (event, ctx) => {
    if (event.hook_event_name !== 'PostToolUse')
        return pass;
    const cwd = event.cwd ?? ctx.cwd;
    const names = logNames(ctx.layout.files);
    const logs = writesOf(event, cwd, ctx.env).filter((w) => insideProject(ctx.projectDir, w.path, cwd) && names.includes(basename(w.path)) && existsSync(w.path));
    if (!logs.length)
        return pass;
    const project = basename(real(ctx.projectDir));
    const before = readCache(ctx.env);
    const toldFile = join(dirname(cachePath(ctx.env)), 'bug-told.json');
    const told = new Set(parseJson(readText(toldFile)) ?? []);
    const index = loadIndex(ctx.projectDir, ctx.layout, ctx.env);
    const said = [];
    for (const w of logs) {
        const main = real(join(ctx.projectDir, relative(checkoutRoot(ctx.projectDir, w.path, cwd), w.path)));
        const had = before.files[main]?.entries.map((e) => e.id);
        const kind = basename(w.path) === 'bugs.md' ? 'bug' : 'workflow';
        for (const e of parseLog(readFileSync(w.path, 'utf8'), project, w.path, kind)) {
            const key = `${project}/${e.id}`;
            if (had?.includes(e.id) || told.has(key)) {
                told.add(key);
                continue;
            }
            told.add(key);
            if (!had)
                continue; // a log seen for the first time is read, not judged
            const found = search(index, `${e.symptom} ${e.cause} ${e.names.join(' ')}`, { skip: key, limit: 3 });
            if (found.length)
                said.push(`learn-as-you-go: ${e.id} this looks like a repeat of ${found[0]?.entry.project}/${found[0]?.entry.id}: run learn-as-you-go (the skill decides the prevention's form and scope).\n${found.map((m) => describe(m, ctx.projectDir, ctx.env)).join('\n')}`);
        }
    }
    put(toldFile, toJson([...told].sort()));
    return said.length ? say({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: said.join('\n\n') } }) : pass;
};
/** A write to a bug log in a worktree is read as in the main checkout: it never refuses, and never crashes the runner. */
export const worktreeCase = {
    files: { '{wt}/workflow-bugs.md': '# workflow bugs\n' },
    steps: [{ label: 'a bug log written in the worktree', want: 0, event: { hook_event_name: 'PostToolUse', tool_name: 'Edit', cwd: '{wt}',
                tool_input: { file_path: '{wt}/workflow-bugs.md', old_string: 'a', new_string: 'b' } } }],
};
export function selftest() {
    const hookFile = fileURLToPath(import.meta.url);
    const rows = [];
    for (const lock of ['fix', 'old']) {
        const w = plantWorld(lock);
        const log = join(w.dir, 'workflow-bugs.md');
        const base = readFileSync(log, 'utf8');
        const before = snapshot(w.dir);
        const fire = (path) => runHook(hookFile, w.dir, { hook_event_name: 'PostToolUse', tool_name: 'Edit', cwd: w.dir,
            tool_input: { file_path: path, old_string: 'x', new_string: 'y' } }, [], w.env).stdout;
        rows.push([`${lock}: the first look at a log says nothing`, fire(log), '']);
        put(log, `${base}${OTHER_ROW}\n`);
        rows.push([`${lock}: an entry that repeats nothing says nothing`, fire(log), '']);
        put(log, `${base}${OTHER_ROW}\n${REPEAT_ROW}\n`);
        const out = fire(log);
        rows.push([`${lock}: a repeat is said, with the skill to run`, /looks like a repeat of claude-packs\/KWB-447: run learn-as-you-go/.test(out), true]);
        rows.push([`${lock}: its prevention is the kit's, with the commit`, out.includes(`kit: ends-by-itself @ ${w.fix.slice(0, 8)}`), true]);
        rows.push([lock === 'fix' ? 'the kit has the fix: do not apply it again' : 'the kit is older than the fix: update the kit, do not apply it',
            lock === 'fix' ? out.includes('do not apply the fix again') : /update the kit/.test(out) && !out.includes('do not apply the fix again'), true]);
        rows.push([`${lock}: told once only`, fire(log), '']);
        rows.push([`${lock}: a write to another file says nothing`, fire(join(w.dir, 'README.md')), '']);
        rows.push([`${lock}: a shell write to the log is read too`, runHook(hookFile, w.dir, { ...bashOf(`echo more >> ${log}`, w.dir), hook_event_name: 'PostToolUse' }, [], w.env).status, 0]);
        rows.push([`${lock}: a judge writes no file in the project (the write trap)`, writtenSince(w.dir, before).filter((f) => f !== 'workflow-bugs.md').join(','), '']);
    }
    return verdicts('learn-as-you-go', rows);
}
if (isMain(import.meta.url))
    await runAsHook(import.meta.url, 'learn-as-you-go', hook, selftest);
