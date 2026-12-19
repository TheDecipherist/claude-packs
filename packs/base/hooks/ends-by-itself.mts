// ends-by-itself (PreToolUse, Bash; KWB-447): a command that never ends by itself carries a timer. An agent started
// `tail -n +1 -f <log>` as a background job and waited for its completion notification; tail -f never exits, so it waited about
// two hours. `no-polling` knew `tail -f` but judges only what stays in the project, and the run was in the archive folder.
// This hook judges a command wherever it runs, in the foreground and in the background alike (a background run is the case that
// happened). Refused: tail -f/-F/--follow, journalctl -f, docker/kubectl logs -f, watch, yes, ping with no count, less +F,
// sleep infinity, a dev server or a watch mode (npm run dev, vite, nodemon, tsc --watch, jest --watch, cargo watch).
// Allowed: `timeout N` / `gtimeout N` in front, and an end the tool has (`tail --pid=N -f`, `ping -c N`, `watch -g`).
import { fileURLToPath } from 'node:url';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { neverEnds } from './lib/never-ends.mts';
import { bashOf, bashRig, bashStep, runHook, verdicts, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';

export function refusal(command: string): string | null {
  const found = neverEnds(command);
  if (!found) return null;
  return `BLOCKED by ends-by-itself: This command never ends by itself (${found.why}). Put a timer on it: timeout 600 ${found.shown}, ` +
    'or wait for the job that writes the file to end, and read the file then. A background run is no exception: the notice that a job ' +
    'ended never comes for one that does not end, and a session waited two hours on a tail -f (KWB-447).\n';
}

// Judged wherever the command runs: a `cd` out of the project does not make a command end (the case that was missed).
export const hook: Hook = (event, _ctx) => {
  const command = event.tool_name === 'Bash' ? event.tool_input?.command ?? '' : '';
  const said = command ? refusal(command) : null;
  return said ? refuse(said) : pass;
};

/** A never-ending command is refused from a worktree, and from a folder outside the project, as in the main checkout. */
export const worktreeCase: WorktreeCase = {
  steps: [
    bashStep('tail -f after a cd into the worktree', 'cd {wt} && tail -f build/x.log', 2),
    bashStep('tail -f after a cd out of the project', 'cd / && tail -n +1 -f x.log', 2),
    bashStep('a timed tail -f in the worktree', 'cd {wt} && timeout 60 tail -f build/x.log', 0),
  ],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const { dir, before, sh } = bashRig(hookFile);
  const background = (cmd: string): number | null => runHook(hookFile, dir, { ...bashOf(cmd, dir), tool_input: { command: cmd, run_in_background: true } }).status;
  const refused: [string, string][] = [
    ['tail -f', 'tail -f build/x.log'], ['tail -F', 'tail -F build/x.log'], ['tail --follow', 'tail --follow=name build/x.log'],
    ['the incident: tail -n +1 -f', 'tail -n +1 -f book.docling.log'], ['a joined flag -fn', 'tail -fn 5 build/x.log'],
    ['tail -f after a cd out of the project', 'cd ~ && tail -n +1 -f x.docling.log'], ['tail -f in a loop', 'for f in a b; do tail -f $f; done'],
    ['tail -f in bash -c', "bash -c 'tail -f x.log'"], ['journalctl -f', 'journalctl -u app -f'], ['docker logs -f', 'docker logs -f web'],
    ['docker compose logs -f', 'docker compose -f c.yml logs -f web'], ['kubectl logs --follow', 'kubectl logs --follow pod/a'],
    ['watch', 'watch -n 2 ls'], ['yes', 'yes > /dev/null'], ['ping with no count', 'ping 8.8.8.8'], ['less +F', 'less +F x.log'],
    ['sleep infinity', 'sleep infinity'], ['npm run dev', 'npm run dev'], ['pnpm dev', 'pnpm dev'], ['npm run test:watch', 'npm run test:watch'],
    ['vite', 'vite'], ['nodemon', 'nodemon server.js'], ['tsc --watch', 'tsc --noEmit --watch'], ['tsc -w', 'tsc -w'], ['jest --watch', 'npx jest --watch'],
    ['cargo watch', 'cargo watch -x test'], ['http.server', 'python3 -m http.server 8000'], ['kubectl get -w', 'kubectl get pods -w'],
    ['a timer past a pipe is not on tail', 'timeout 5 echo hi | tail -f x.log'],
  ];
  const allowed: [string, string][] = [
    ['timeout tail -f', 'timeout 600 tail -f build/x.log'], ['gtimeout tail -f', 'gtimeout 600 tail -f build/x.log'], ['nohup timeout', 'nohup timeout 60 tail -F x.log &'],
    ['tail --pid ... -f', 'tail --pid=123 -f build/x.log'], ['tail --pid in a variable', 'tail --pid=$P -f /dev/null'], ['ping -c', 'ping -c 3 8.8.8.8'],
    ['ping -c3', 'ping -c3 host'], ['watch -g', 'watch -g ls'], ['timeout watch', 'timeout 30 watch ls'], ['timeout in bash -c', "timeout 60 bash -c 'tail -f x.log'"],
    ['timeout npm run dev', 'timeout 300 npm run dev'], ['docker logs', 'docker logs --tail 50 web'], ['journalctl -n', 'journalctl -u app -n 50'],
    ['yes into a pipe', 'yes | head -n 3'], ['vite build', 'vite build'], ['npm run build', 'npm run build'], ['vitest run', 'vitest run'],
    ['jest --watch=false', 'jest --watch=false'], ['tsc', 'tsc --noEmit'], ['git log --follow', 'git log --follow -p -- src/a.ts'],
    ['grep -f', 'grep -f patterns.txt file'], ['tail -n 50', 'tail -n 50 build/x.log'], ['rm -f', 'rm -f a.txt'], ['cp -f', 'cp -f a b'],
    ['the word watch in a string', 'echo "watch the tail -f of this"'], ['watch in a path', 'ls src/watch/yes/ping'], ['a heredoc body', "cat > f.sh <<'EOF'\ntail -f x\nEOF"],
    ['docker compose -f', 'docker compose -f c.yml up -d'], ['sleep 2', 'sleep 2'],
  ];
  return verdicts('ends-by-itself', [
    ...refused.map(([label, cmd]): [string, number | null, number] => [label, sh(cmd), 2]),
    ['a background tail -f is refused too', background('tail -n +1 -f build/x.log'), 2],
    ['the refusal says why and how to fix it', runHook(hookFile, dir, bashOf('tail -f x.log', dir)).stderr.includes('Put a timer on it: timeout 600 tail -f x.log') ? 1 : 0, 1],
    ...allowed.map(([label, cmd]): [string, number | null, number] => [label, sh(cmd), 0]),
    ['a judge writes no file (the write trap)', writtenSince(dir, before).join(','), ''],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'ends-by-itself', hook, selftest);
