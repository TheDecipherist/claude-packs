// never-ends: the commands in a shell line that do not end by themselves, and no timer on them (KWB-447: `tail -n +1 -f` of a
// log, started as a background job and waited for, held a session two hours). The one reader, shared by base's ends-by-itself
// hook. Read over shell-lex's `simpleCommands`, so a word inside a quote, a path, an echo or a heredoc is never a program.
//   neverEnds(command) -> { why, shown } of the first command that follows or serves forever, or null
// Bounded, so allowed: a `timeout N` / `gtimeout N` in front, and the end each tool gives itself (`tail --pid=N -f`, `ping -c N`,
// `watch -g`, `docker logs` with no -f). A `bash -c '...'` is read through, with the timer it was given.
import { bareWords } from './command-prefix.mts';
import { simpleCommands } from './shell-lex.mts';
import { blankQuotes, dropHeredocs } from './shell-lex.mts';

/** What a command that never ends is, and the command as the refusal shows it. */
export interface Endless { why: string; shown: string }

const base = (w: string | undefined): string => (w ?? '').split('/').pop() ?? '';
/** A short flag of the word list: `-f`, `-fn5` and `-nf` all hold f; a long one never matches (`--follow` is not `-f`). */
const short = (args: readonly string[], letters: string): boolean => args.some((a) => new RegExp(`^-[A-Za-z]*[${letters}]`).test(a) && !a.startsWith('--'));
/** A long flag, bare or with a value: `--follow`, `--pid=4`. */
const long = (args: readonly string[], name: string): boolean => args.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
const SCRIPT = /^(?:dev|serve|start:dev|storybook)(?::.+)?$|(?:^|[:-])watch$/;
const PACKAGERS: ReadonlySet<string> = new Set(['npm', 'pnpm', 'yarn', 'bun']);
const LOGGERS: ReadonlySet<string> = new Set(['docker', 'docker-compose', 'podman', 'kubectl', 'nerdctl']);
const SERVERS: ReadonlySet<string> = new Set(['nodemon', 'live-server', 'http-server', 'ts-node-dev', 'webpack-dev-server', 'tsc-watch']);
const SHELLS: ReadonlySet<string> = new Set(['bash', 'sh', 'zsh']);
const WATCH_OFF = (args: readonly string[]): boolean => args.some((a) => /^--(?:no-watch|watch=(?:false|0))$/.test(a));

/** Why one command never ends, or null. `args` are the words after the program; `piped` is true when its output goes into a pipe. */
function why(program: string, args: readonly string[], piped: boolean): string | null {
  const first = args.find((a) => !a.startsWith('-'));
  if (program === 'tail' && (short(args, 'fF') || long(args, 'follow')) && !long(args, 'pid')) return 'tail -f follows a file forever';
  if (program === 'journalctl' && (short(args, 'f') || long(args, 'follow'))) return 'journalctl -f follows the journal forever';
  if (LOGGERS.has(program)) {
    const at = args.indexOf('logs');
    if (at >= 0 && (short(args.slice(at), 'f') || long(args.slice(at), 'follow'))) return `${program} logs -f follows the logs forever`;
  }
  if (program === 'watch' && !short(args, 'ge') && !long(args, 'chgexit') && !long(args, 'errexit')) return 'watch repeats its command forever';
  if (program === 'yes' && !piped) return 'yes prints forever';
  if (/^ping6?$/.test(program) && !short(args, 'cwt') && !long(args, 'count') && !long(args, 'deadline')) return 'ping with no count sends forever';
  if (program === 'less' && args.includes('+F')) return 'less +F follows a file forever';
  if (program === 'sleep' && /^inf(?:inity)?$/i.test(args[0] ?? '')) return 'sleep infinity sleeps forever';
  if (program === 'kubectl' && args.includes('get') && (short(args, 'w') || long(args, 'watch'))) return 'kubectl get -w watches forever';
  if (PACKAGERS.has(program) && !WATCH_OFF(args)) {
    const script = first === 'run' || first === 'run-script' ? args.filter((a) => !a.startsWith('-'))[1] : first;
    if (script && SCRIPT.test(script)) return `${program} ${script} is a dev server or a watch mode that runs until it is stopped`;
  }
  if (SERVERS.has(program)) return `${program} is a dev server or a watch mode that runs until it is stopped`;
  if (program === 'vite' && (first === undefined || ['dev', 'serve', 'preview'].includes(first))) return 'vite serves until it is stopped';
  if (program === 'vitest' && (first === undefined || ['watch', 'dev'].includes(first)) && !args.includes('--run')) return 'vitest watches until it is stopped';
  if (['next', 'nuxt', 'astro'].includes(program) && first === 'dev') return `${program} dev serves until it is stopped`;
  if (program === 'ng' && first === 'serve') return 'ng serve serves until it is stopped';
  if (program === 'webpack' && first === 'serve') return 'webpack serve serves until it is stopped';
  if ((program === 'cargo' || program === 'cargo-watch') && (program === 'cargo-watch' || first === 'watch')) return 'cargo watch runs until it is stopped';
  if (program === 'tsx' && first === 'watch') return 'tsx watch runs until it is stopped';
  if (program === 'tsc' && (short(args, 'w') || long(args, 'watch'))) return 'tsc --watch runs until it is stopped';
  if (/^python3?(?:\.\d+)?$/.test(program) && args[0] === '-m' && args[1] === 'http.server') return 'python -m http.server serves until it is stopped';
  if ((long(args, 'watch') || long(args, 'watchAll')) && !WATCH_OFF(args)) return `${program} --watch runs until it is stopped`;
  return null;
}

// A `yes` with its output in a pipe ends when the reader does (`yes | head -3`).
const pipedYes = (command: string): boolean => /(?:^|[;&|(\n])\s*(?:\S*\/)?yes\b[^|;&\n]*\|(?!\|)/.test(blankQuotes(dropHeredocs(command)));

/** The first command of the line that never ends by itself and has no timer, or null. */
export function neverEnds(command: string, timed = false): Endless | null {
  const piped = pipedYes(command);
  for (const words of simpleCommands(command)) {
    // gtimeout and a path to timeout are the timeout the wrapper table knows
    const raw = words.map((w) => (['timeout', 'gtimeout'].includes(base(w)) ? 'timeout' : w));
    const bare = bareWords(raw);
    const bounded = timed || raw.slice(0, raw.length - bare.length).includes('timeout');
    const program = base(bare[0]);
    const args = bare.slice(1);
    const script = SHELLS.has(program) ? args[args.findIndex((a) => /^-[a-z]*c$/.test(a)) + 1] : undefined;
    if (script !== undefined && args.some((a) => /^-[a-z]*c$/.test(a))) {
      const inner = neverEnds(script, bounded);
      if (inner) return inner;
      continue;
    }
    if (bounded) continue;
    const found = why(program, args, piped);
    if (found) return { why: found, shown: bare.join(' ').slice(0, 80) };
  }
  return null;
}
