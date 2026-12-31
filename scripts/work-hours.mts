// Where the hours go when a synth is built: reads the Claude Code transcripts of real projects and their git history, and writes totals only,
// never a line of what was said. A stretch of work runs from one commit to the next in the same transcript and is the work of that commit
// (work-topics.mts). Left out: a pause over five minutes with no tool running, and any wait for another agent or for the user.
// Agents side by side each count, so these are agent hours, never days on a calendar.
//   node scripts/work-hours.mts --project <folder>=<label>[:effects] ... [--out docs/performance/synth-work.json] [--sample 45]
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { put } from '../packs/base/hooks/lib/files.mts';
import { isRecord, parseJson, toJson } from '../packs/base/hooks/lib/json.mts';
import { TOPIC, topicsOf, type Change, type Topic } from './work-topics.mts';

const IDLE_MS = 5 * 60_000;
const NEAR_MS = 2000;   // a commit's time is whole seconds, the transcript's is not
const WAITS = /^(Agent|Task|TaskOutput|Monitor|AskUserQuestion)$/;
const COMMITS = /\bgit\b[^\n|;&]*\bcommit\b/;

interface Commit { at: number; subject: string; shares: Map<Topic, number> }
interface Call { name: string; command: string; at: number }
interface Totals { hours: Map<Topic, number>; days: Set<string>; asked: number; matched: number; sample: string[] }

function commitsOf(dir: string, effectsUnit: boolean): Commit[] {
  const r = spawnSync('git', ['log', '--all', '--no-merges', '--numstat', '--format=%x01%ct%x02%s'], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`git log in ${dir}: ${r.stderr}`);
  return r.stdout.split('\x01').slice(1).map((block) => {
    const [head = '', ...rows] = block.split('\n');
    const [time = '', subject = ''] = head.split('\x02');
    const changes = rows.flatMap((row): Change[] => {
      const [added, removed, file] = row.split('\t');
      return file ? [{ file, lines: (Number(added) || 0) + (Number(removed) || 0) }] : [];
    });
    return { at: Number(time) * 1000, subject, shares: topicsOf(subject, changes, effectsUnit) };
  });
}

/** The commits a call made: those of its time whose subject its command holds, else the only one of its time. */
function madeBy(call: Call, end: number, commits: readonly Commit[]): Commit[] {
  const near = commits.filter((c) => c.at >= call.at - NEAR_MS && c.at <= end + NEAR_MS);
  const named = near.filter((c) => call.command.includes(c.subject.slice(0, 30)));
  return named.length > 0 ? named : near.length === 1 ? near : [];
}

function share(ms: number, made: readonly Commit[], totals: Totals): void {
  const weights = new Map<Topic, number>();
  for (const c of made) for (const [topic, w] of c.shares) weights.set(topic, (weights.get(topic) ?? 0) + w);
  const sum = [...weights.values()].reduce((a, b) => a + b, 0);
  for (const [topic, w] of weights) totals.hours.set(topic, (totals.hours.get(topic) ?? 0) + (ms * w) / sum);
  if (ms > 60_000) totals.sample.push(`${[...weights.keys()].join(' + ')} | ${made[0]?.subject.slice(0, 140) ?? ''}`);
}

const blocksOf = (entry: Record<string, unknown>): Record<string, unknown>[] => {
  const content = isRecord(entry['message']) ? entry['message']['content'] : null;
  return Array.isArray(content) ? content.filter(isRecord) : [];
};

/** One transcript's time, added to the totals; `seen` keeps an entry a resumed session copied from counting twice. */
async function read(file: string, commits: readonly Commit[], seen: Set<string>, totals: Totals): Promise<void> {
  const calls = new Map<string, Call>();
  let last = 0;
  let stretch = 0;
  for await (const line of createInterface({ input: createReadStream(file) })) {
    const entry = parseJson<Record<string, unknown>>(line);
    const stamp = String(entry?.['timestamp'] ?? '');
    const at = Date.parse(stamp);
    if (entry === null || Number.isNaN(at)) continue;
    const id = String(entry['uuid'] ?? '');
    if (id && seen.has(id)) continue;
    seen.add(id);
    const blocks = blocksOf(entry);
    const done = blocks.flatMap((b) => (b['type'] === 'tool_result' ? [calls.get(String(b['tool_use_id']))] : [])).filter((c) => c !== undefined);
    const gap = last ? at - last : 0;
    if (gap > 0 && !done.some((c) => WAITS.test(c.name)) && (done.length > 0 || gap <= IDLE_MS)) {
      stretch += gap;
      totals.days.add(stamp.slice(0, 10));
    }
    last = Math.max(last, at);
    for (const b of blocks) {
      if (b['type'] !== 'tool_use') continue;
      const command = isRecord(b['input']) ? String(b['input']['command'] ?? '') : '';
      calls.set(String(b['id']), { name: String(b['name']), command, at });
    }
    for (const call of done.filter((c) => COMMITS.test(c.command))) {
      const made = madeBy(call, at, commits);
      totals.asked += 1;
      if (made.length === 0) continue;
      totals.matched += 1;
      share(stretch, made, totals);
      stretch = 0;
    }
  }
  totals.hours.set(TOPIC.rest, (totals.hours.get(TOPIC.rest) ?? 0) + stretch);   // after the last commit: nothing says what it was
}

const filesUnder = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? filesUnder(join(dir, e.name)) : e.name.endsWith('.jsonl') ? [join(dir, e.name)] : []));

/** The project's transcripts: its own folder's, and its worktrees'. */
function transcriptsOf(dir: string): string[] {
  const root = join(homedir(), '.claude/projects');
  const own = dir.replace(/[^A-Za-z0-9]/g, '-');
  return existsSync(root) ? readdirSync(root).filter((d) => d === own || d.startsWith(`${own}--claude-worktrees`)).flatMap((d) => filesUnder(join(root, d))) : [];
}

async function main(args: readonly string[]): Promise<void> {
  const value = (name: string): string => args[args.indexOf(name) + 1] ?? '';
  const projects = args.flatMap((a, i) => (a === '--project' ? [/^(.+)=([^:]+)(:effects)?$/.exec(args[i + 1] ?? '')] : [])).filter((m) => m !== null);
  const out = [];
  // in turn: a one-off report: each project's rows print in the order asked
  for (const [, folder = '', label = '', effects] of projects) {
    const dir = resolve(folder);
    const commits = commitsOf(dir, effects !== undefined);
    const totals: Totals = { hours: new Map(), days: new Set(), asked: 0, matched: 0, sample: [] };
    const files = transcriptsOf(dir);
    const seen = new Set<string>();
    // in turn: every transcript adds to the same seen set and totals
    for (const file of files) await read(file, commits, seen, totals);
    const hours = Object.fromEntries(Object.values(TOPIC).map((t) => [t, Math.round((totals.hours.get(t) ?? 0) / 3.6e5) / 10]));
    const days = [...totals.days].sort();
    out.push({ label, from: days[0], to: days.at(-1), daysWorked: days.length, transcripts: files.length, commitCalls: totals.asked, matched: totals.matched, hours });
    const step = Math.max(1, Math.floor(totals.sample.length / Math.max(1, Number(value('--sample')) || 1)));
    if (args.includes('--sample')) console.log(totals.sample.filter((_, i) => i % step === 0).join('\n'));
  }
  console.log(toJson(out, { pretty: true }));
  if (args.includes('--out')) put(resolve(value('--out')), `${toJson({ synths: out }, { pretty: true })}\n`);
}

await main(process.argv.slice(2));
