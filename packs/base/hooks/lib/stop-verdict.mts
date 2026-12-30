// stop-verdict: what git-guard says at Stop (KWB-26): refused, a local branch not on GitHub, and the main checkout's trunk a
// landing left behind (`lag`, trunk-lag.mts, KWB-96). What could not be judged, or cannot be fixed by the session, goes to the
// user as a message. Three refusals with the same list end the session, the list going to the user. With guards.git.pushNeedsYes
// no branch is refused: what GitHub lacks is told once a session, by the cached look unless it would tell something new
// (KWB-157). The state of a session (the last list, how often it was sent) is kept in `stateDir`, the caller's TMPDIR.
//   stopVerdict(root, env, cfg, session, { lag, stateDir }) -> { code, stdout?, stderr? }
import { join } from 'node:path';
import { house } from './house.mts';
import { unmergedNote } from './linked-repos.mts';
import { readJson, toJson, writeJson } from './json.mts';
import { NEVER_DELETE, pushCommand } from './push-form.mts';
import type { GitEnv, GitGuards } from './remote-heads.mts';
import { failed } from './remote-heads.mts';
import { hereOnly, stopLook } from './stop-look.mts';
import type { LagLook } from './stop-look.mts';

export const MAX_SENDS = 3;

/** What a Stop says: the exit code, and what goes to stdout and stderr. */
export interface StopSay { code: number; stdout?: string; stderr?: string }

export interface StopOptions {
  /** Looks at the main checkout's trunk (trunkLag); none by default. */
  lag?: LagLook;
  /** Where the session's state is kept: the caller's TMPDIR, else /tmp. */
  stateDir?: string;
  /** The moment of this Stop, ms since the epoch (the event's own time). */
  now?: number;
  /** Starts the detached refresh of the kept look; called when GitHub did not answer within the second the Stop allows it (W8.3). */
  refresh?: () => void;
}

interface StopState { text?: string; count?: number; told?: string; linked?: string }

/** The pushes a Stop may demand, judged by the same laws that judge the call: one git-guard would refuse is never demanded,
 *  it goes to the user with the refusal (KWB-627: a demand the guard refused left a session unable to end). */
export function demandable(byUrl: ReadonlyMap<string, readonly string[]>, root: string, cfg: GitGuards = {}): { push: Map<string, string>; yours: string[] } {
  const quiet = { dirty: () => [], branch: () => null, hasHead: () => false, login: () => '' };
  const push = new Map<string, string>(); // the remote's URL -> the command demanded
  const yours: string[] = [];
  for (const [url, branches] of byUrl) {
    const command = pushCommand(url, branches, cfg);
    const why = house(command, root, quiet, cfg);
    if (why === null) push.set(url, command);
    else yours.push(`git-guard: ${branches.join(', ')} not on GitHub, and git-guard would refuse the push that sends it, so it is yours to push: ${command}\n    ${why}`);
  }
  return { push, yours };
}

export function stopVerdict(root: string, env: GitEnv, cfg: GitGuards = {}, session: string | undefined = 'session', { lag = () => null, stateDir = env['TMPDIR'] ?? '/tmp', now = Date.now(), refresh }: StopOptions = {}): StopSay {
  const file = join(stateDir, `git-guard-stop-${String(session).replace(/[^\w-]/g, '')}.json`);
  const st = readJson<StopState>(file, {}) ?? {};
  const owner = !!cfg.pushNeedsYes;
  const { found, behind } = stopLook(root, env, cfg, { lag, told: st.told, now, ...(refresh ? { refresh } : {}) });
  const list = Array.isArray(found) ? found : [];
  const notes: string[] = [];
  if (failed(found)) notes.push(`git-guard: GitHub was not checked at the end of this session: ${found.error}. Check by hand that every branch is pushed (KWB-26).`);
  if (behind?.error) notes.push(`git-guard: the main checkout's trunk was not compared with the remote's: ${behind.error} (KWB-96).`);
  if (behind?.warn) notes.push(`git-guard: ${behind.warn}`);
  // KWB-476: the linked repos' unmerged branches, said once a session unless the list changes; never a refusal (they are not this repo's)
  const linked = unmergedNote(root, env, cfg) ?? undefined;
  if (linked && linked !== st.linked) notes.push(linked);
  const tell = owner && list.length ? hereOnly(list) : undefined;
  if (tell && tell !== st.told) notes.push(tell);
  const parts: string[] = [];
  if (!owner && list.length) {
    const byUrl = new Map<string, string[]>();
    for (const f of list) byUrl.set(f.url, [...(byUrl.get(f.url) ?? []), f.branch]);
    const { push, yours } = demandable(byUrl, root, cfg);
    notes.push(...yours);
    const asked = list.filter((f) => push.has(f.url));
    if (asked.length) {
      parts.push(`${asked.length} local branch(es) are not on GitHub:\n` +
        asked.map((f) => `    ${f.branch}: ${f.missing ? 'not on GitHub at all' : `${f.ahead} commit(s) ahead of GitHub`}`).join('\n') +
        `\nPush them before the session ends (KWB-26):\n${[...push.values()].map((c) => `  ${c}`).join('\n')}\n${NEVER_DELETE}`);
    }
  }
  if (behind?.refuse) parts.push(behind.refuse);
  const said = notes.length ? toJson({ systemMessage: notes.join('\n') }) : undefined;
  if (!parts.length) { writeJson(file, { told: tell, linked }); return said === undefined ? { code: 0 } : { code: 0, stdout: said }; }
  const text = parts.join('\n');
  const count = st.text === text ? (st.count ?? 0) + 1 : 1;
  writeJson(file, { text, count, told: tell, linked });
  if (count > MAX_SENDS) return { code: 0, stdout: toJson({ systemMessage: [`git-guard refused the end of this session ${MAX_SENDS} times; it ends here for you to decide.\n${text}`, ...notes].join('\n') }) };
  return { code: 2, stderr: `git-guard: ${[text, ...notes].join('\n')}\n` };
}
