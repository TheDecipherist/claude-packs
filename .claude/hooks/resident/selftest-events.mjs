// resident/selftest-events: the cases of the daemon's selftest that one running daemon answers: a hook that throws, a worker held
// while another event is answered, judges at once, refusals in table order, recorders in turn, a hook that exits or rejects, an event
// that runs past the client's deadline, another project's event, and the repetition index asked from a worker.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { put, readText } from '../lib/files.mjs';
import { parseJson } from '../lib/json.mjs';
import { asRecord } from '../lib/merge-out.mjs';
import { PLANTS, asks, INTRUDER } from './selftest-plants.mjs';
import { alive, ask, dropRig, eventText, filesOf, makeRig, request, start, stopAll, waitFor, reasons } from './selftest-rig.mjs';
import { BUSY_CALM_MS } from './event.mjs';
import { readState } from './state.mjs';
const lines = (file) => (readText(file) ?? '').split('\n').filter(Boolean).map((l) => asRecord(parseJson(l)) ?? {});
const nap = (ms) => new Promise((done) => setTimeout(done, ms));
const STATEMENTS = [
    'const total = items.reduce((sum, item) => sum + item.price * item.count, 0);',
    'const label = names.map((name) => name.trim().toLowerCase()).join(", ");',
    'const ready = rows.filter((row) => row.state === "ready" && row.count > 0).length;',
].join('\n');
export async function eventCases(cases) {
    const near = new URL('../lib/near-copies.mjs', import.meta.url).href;
    const rig = makeRig([...PLANTS, asks(near)]);
    const logs = (name) => lines(join(rig.dir, '.claude', 'logs', name));
    const up = await start(rig, ['--pool', '4', '--warm', '4', '--state-ms', '20']);
    cases.push(['the daemon starts and says ready', up.kind, 'ready']);
    try {
        const thrown = await ask(rig, eventText(rig, 'Throw'));
        cases.push(['a hook that throws refuses the call once and says so', thrown.code === 2 && thrown.stderr.includes('throws crashed'), true]);
        cases.push(['the crash is in its own log', logs('crashes.jsonl').some((r) => r.hook === 'throws'), true]);
        const again = await ask(rig, eventText(rig, 'Throw'));
        cases.push(['the same call again goes through, and says so: the daemon is alive', again.code === 0 && again.stdout.includes('throws crashed'), true]);
        // what a plain event costs on this machine, so no limit below is one Mac's (KWB-436: WSL, where a call takes 72 ms)
        const tb = Date.now();
        await ask(rig, eventText(rig, 'Fast'));
        const plainMs = Date.now() - tb;
        const held = ask(rig, eventText(rig, 'Hold', { ms: 2000 }));
        await nap(100);
        const t0 = Date.now();
        const quick = await ask(rig, eventText(rig, 'Fast'));
        const quickMs = Date.now() - t0;
        cases.push(['a worker held 2 s: another event answers while it is held', quick.code === 0 && quickMs < 1000, true]);
        cases.push(['and the held event is answered when it is done', (await held).code, 0]);
        const t1 = Date.now();
        const par = await ask(rig, eventText(rig, 'Par'));
        cases.push(['two hooks sleeping 100 ms each in one event: at once, not in turn', par.code === 0 && Date.now() - t1 < 190 + plainMs, true]);
        // a judge slower than the grace adds no second reason, and the call is refused all the same: every run refuses, none out of order
        const runs = [];
        // in turn: twenty calls one after another is the case: every run refuses, none out of order
        for (let i = 0; i < 20; i += 1)
            runs.push(await ask(rig, eventText(rig, 'Ref')));
        const both = 'REFUSED by ref-slow\nREFUSED by ref-fast\n';
        const whole = runs.filter((r) => reasons(r.stderr) === both).length;
        cases.push(['two refusing hooks at 5 and 20 ms: refused every run, one reason or both in table order',
            runs.every((r) => r.code === 2 && [both, 'REFUSED by ref-slow\n', 'REFUSED by ref-fast\n'].includes(reasons(r.stderr))), true]);
        cases.push(['KWB-594: the daemon\'s refusal prints the id to mark', runs.every((r) => /^refusal id \w+ \(ref-/m.test(r.stderr)), true]);
        cases.push(['and both reasons come back', whole > 0, true]);
        cases.push(['the recorder of a PreToolUse call ran for each refused call', (readText(join(rig.dir, 'rec.txt')) ?? '').split('\n').filter(Boolean).length, 20]);
        // in turn: the case is that serial hooks keep their order across calls made in turn
        for (let i = 0; i < 3; i += 1)
            await ask(rig, eventText(rig, 'Ser'));
        cases.push(['two serial hooks (30 ms, then 0) keep their order', readText(join(rig.dir, 'ser.txt')), 'ababab']);
        const post = await ask(rig, eventText(rig, 'PostRef', {}, 'PostToolUse'));
        // KWB-597: the call has run, so a hook's complaint about it (time-guard, the disk filling) leaves it to be recorded all the same
        await waitFor(() => existsSync(join(rig.dir, 'post.txt')), 3000);
        cases.push(['a refused PostToolUse call: its recorder still runs, the call having happened', post.code === 2 && existsSync(join(rig.dir, 'post.txt')), true]);
        // a refused Stop is a send-back that happened, and its recorder counts it (making-check-count; KWB-next, forty send-backs never
        // reached the limit of three); a refused SubagentStop is not: the agent goes on
        const stop = await ask(rig, eventText(rig, 'StopRef', {}, 'Stop'));
        cases.push(['a refused Stop: its recorder still runs', stop.code === 2 && existsSync(join(rig.dir, 'stop.txt')), true]);
        const sub = await ask(rig, eventText(rig, 'SubRef', {}, 'SubagentStop'));
        cases.push(['a refused SubagentStop: its recorder does not run', sub.code === 2 && !existsSync(join(rig.dir, 'sub.txt')), true]);
        // KWB-next: a machine past the governor's budget is marked before the event's lines, and marked again once it has had room for
        // BUSY_CALM_MS: a dip alone does not close the window
        const planted = (load, now) => ({ env: { ...request(rig).env, CLAUDE_PACKS_GOVERNOR_CORES: '10', CLAUDE_PACKS_GOVERNOR_LOAD: load, CLAUDE_PACKS_GOVERNOR_NOW: String(now) } });
        const busyMarks = () => (readText(join(rig.dir, '.claude/hooks.log')) ?? '').split('\n')
            .filter((l) => /\tbusy-(start|end)\t/.test(l)).map((l) => l.split('\t')[2]).join(',');
        await ask(rig, eventText(rig, 'Fast'), planted('9.5', 1000));
        await ask(rig, eventText(rig, 'Fast'), planted('0', 2000));
        cases.push(['a busy machine is marked; one dip under the budget leaves the window open', busyMarks(), 'busy-start']);
        await ask(rig, eventText(rig, 'Fast'), planted('0', 2000 + BUSY_CALM_MS));
        cases.push(['the window closes once the load has stayed under the budget BUSY_CALM_MS', busyMarks(), 'busy-start,busy-end']);
        const t3 = Date.now();
        const slowPost = await ask(rig, eventText(rig, 'PostSlow', {}, 'PostToolUse'));
        cases.push(['a PostToolUse call whose recorder takes 300 ms: answered without waiting for it', slowPost.code === 0 && Date.now() - t3 < 150 && !existsSync(join(rig.dir, 'postslow.txt')), true]);
        await waitFor(() => existsSync(join(rig.dir, 'postslow.txt')), 3000);
        cases.push(['and the recorder still ran, after the reply', existsSync(join(rig.dir, 'postslow.txt')), true]);
        const exited = await ask(rig, eventText(rig, 'Exit'));
        cases.push(['a hook calling process.exit(0): the event is answered, as a crash of that hook', exited.code === 2 && exited.stderr.includes('exits crashed'), true]);
        await nap(80);
        await ask(rig, eventText(rig, 'Fast')); // the pid file is rewritten after an event, at most every 20 ms in this run
        await nap(80);
        cases.push(['and the pool size is kept (its worker replaced)', readState(filesOf(rig).pid)?.workers ?? null, 4]);
        const rejected = await ask(rig, eventText(rig, 'Reject'));
        await waitFor(() => (readText(filesOf(rig).log) ?? '').includes('rejected after return'));
        cases.push(['a hook rejecting a promise after returning: the call passes, the rejection is in the daemon log', rejected.code === 0 && (readText(filesOf(rig).log) ?? '').includes('unhandled rejection'), true]);
        cases.push(['and the daemon is alive and serving', (await ask(rig, eventText(rig, 'Fast'))).code, 0]);
        // KWB-next: after a refusal the other judges get the grace; one still running then is not over the client's deadline, so the call is
        // refused by the daemon (a task's refused writes went whole to the TypeScript path, 131 false 'over time' crashes)
        const tg = Date.now();
        const graced = await ask(rig, eventText(rig, 'Grace'));
        cases.push(['a refusal beside a judge still running: the daemon refuses after the grace, not the TypeScript path', graced.code === 2 && graced.fallback === undefined && graced.stderr.includes('REFUSED by grace-ref') && Date.now() - tg < 250, true]);
        await nap(400);
        cases.push(['and the judge still running is no "over time" crash', logs('crashes.jsonl').some((r) => r.hook === 'grace-slow'), false]);
        const t2 = Date.now();
        const over = await ask(rig, eventText(rig, 'Over'), { deadline: Date.now() + 300 });
        cases.push(['an event past the client\'s deadline is handed whole to the TypeScript path, never answered by the judges that were in time (KWB-216)', Date.now() - t2 < 900 && over.fallback === 'ts' && over.code === 0 && over.stdout === '', true]);
        cases.push(['a slow secrets-guard beside a judge that was in time: the quick judge\'s pass is not the verdict, and no "over time" note leaves the daemon', over.fallback === 'ts' && !over.stdout.includes('not judged'), true]);
        cases.push(['and the crash log records it', logs('crashes.jsonl').some((r) => r.hook === 'secrets-guard' && String(r.reason).includes('over time')), true]);
        await waitFor(() => logs('refusals.jsonl').some((r) => r.hook === 'secrets-guard'), 4000);
        cases.push(['the hook that finishes after the reply is logged `late`, its exit 2 kept as a refusal', logs('refusals.jsonl').some((r) => r.hook === 'secrets-guard' && r.late === true), true]);
        const other = makeRig([{ name: 'intruder', source: INTRUDER, row: { events: ['PreToolUse'], matcher: 'Fast', role: 'judge' } }], {}, 'resident-other-');
        const foreign = await ask(rig, eventText(rig, 'Fast'), { env: { CLAUDE_PROJECT_DIR: other.dir } });
        cases.push(['a request naming another project\'s folder is not judged by it: the TypeScript path\'s', foreign.fallback === 'ts' && foreign.code === 0, true]);
        cases.push(['and that folder\'s hooks were never loaded', existsSync(join(other.hooks, 'intruder-ran')), false]);
        dropRig(other);
        put(join(rig.dir, 'src/one.ts'), `${STATEMENTS}\n`);
        const first = await ask(rig, eventText(rig, 'Ask', { content: STATEMENTS }));
        put(join(rig.dir, 'src/two.ts'), `${STATEMENTS}\n`);
        await ask(rig, eventText(rig, 'Write', { file_path: join(rig.dir, 'src/two.ts') }, 'PostToolUse'));
        const second = await ask(rig, eventText(rig, 'Ask', { content: STATEMENTS }));
        cases.push(['a worker asks the main thread\'s index for the files holding its statements', first.stderr.trim(), 'FILES src/one.ts']);
        cases.push(['a write, then a second text served by another worker: the index holds the first', second.stderr.trim(), 'FILES src/one.ts,src/two.ts']);
        // KWB-410: the daemon's own refusal of a write no law could read is logged as the hooks' are, so it can be marked right or wrong
        const inline = `python3 - <<'E'\nfrom pathlib import Path\nPath('src/drawn.cpp').write_text(str(6 * 7))\nE`; // computed: no law can read it
        const unread = await ask(rig, eventText(rig, 'Bash', { command: inline }));
        cases.push(['an inline program\'s unread write is refused by the daemon', unread.code === 2 && unread.stderr.includes('BLOCKED by unread-writes'), true]);
        await waitFor(() => logs('refusals.jsonl').some((r) => r.hook === 'unread-writes'), 4000);
        cases.push(['and the refusal is in refusals.jsonl as unread-writes (KWB-410)', logs('refusals.jsonl').some((r) => r.hook === 'unread-writes'), true]);
        const state = readState(filesOf(rig).pid);
        cases.push(['the pid file says which daemon, how many events and how many workers', up.kind === 'ready' && state?.pid === up.pid && (state?.events ?? 0) > 30 && state?.workers === 4, true]);
        cases.push(['the daemon\'s log says how it started', /started pid \d+, 4 workers \(at most 4\)/.test(readFileSync(filesOf(rig).log, 'utf8')), true]);
    }
    finally {
        await stopAll(rig);
    }
    cases.push(['stopped: no daemon of the rig is left running', up.kind === 'ready' && !alive(up.pid), true]);
}
