// What the command line settles before any command runs or anything is written (KWB-384: `kit.mjs update --help` ran a real update,
// installed 1.9.0 over 2.0.0-dev and deleted a hook proxy, since the command line knew no --help and read an unknown flag as a word).
//   helpRequested(argv)                 --help or -h among the words
//   usageOf(command, help)              that command's lines of prompts/help.txt, or all of it for one with no entry
//   unknownFlags(command, argv, known)  the flags the command does not take, refused before it starts
//   preflight(command, argv, how)       all of it in the order a run needs: the exit code of what answered or refused, null to go on
import { fileURLToPath } from 'node:url';
import { freshOrRerun } from './build-fresh.mts';

const OWN_FLAGS = new Set(['logs', 'status', 'top', 'daemon', 'symmetry']);   // these read their own flags from the words as typed
/** The flags a command takes besides the shared switches and value flags. */
const EXTRA_FLAGS: Readonly<Record<string, readonly string[]>> = { init: ['--auto'], scan: ['--prompt'], clean: ['--apply'] };

export const helpRequested = (argv: readonly string[]): boolean => argv.includes('--help') || argv.includes('-h');

/** The entries of the help text whose first word is `command` (an entry starts at two spaces and a name; its lines indent further). */
export function usageOf(command: string | undefined, help: string): string {
  const lines = help.split('\n');
  const heading = lines[0] ?? '';
  const options = lines.filter((l) => l.startsWith('options:'));
  if (command === undefined || command === '') return help;
  const out: string[] = [];
  let inside = false;
  for (const line of lines.slice(1)) {
    const starts = /^ {2}\S/.test(line);
    if (starts) inside = line.trim().split(/\s+/)[0] === command;
    else if (!/^ {3,}/.test(line)) inside = false;
    if (inside) out.push(line);
  }
  return out.length === 0 ? help : [heading, '', ...out, '', ...options].join('\n');
}

/** The flags in `argv` that `command` does not take, in order; a value flag's value is not read as a flag. */
export function unknownFlags(command: string, argv: readonly string[], known: { switches: readonly string[]; values: readonly string[] }): string[] {
  if (OWN_FLAGS.has(command)) return [];
  const allowed = new Set([...known.switches, ...known.values, ...(EXTRA_FLAGS[command] ?? [])]);
  const unknown: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const word = argv[i] ?? '';
    if (known.values.includes(word)) i += 1;
    else if (word.startsWith('-') && word !== '-' && !allowed.has(word)) unknown.push(word);
  }
  return unknown;
}

// The commands that install from this kit: from a source checkout they install what the build holds, so it is built first (KWB-382)
const INSTALLERS = new Set(['new', 'init', 'add', 'remove', 'update', 'update-all', 'config']);

const KIT_ROOT = fileURLToPath(new URL('..', import.meta.url));

export interface Preflight { help: string; switches: readonly string[]; values: readonly string[]; entry: string }

/** What a command line settles before the command is read or anything is written: its usage on --help (exit 0), a refusal of a flag it
 *  does not take (exit 2), and, for an install, a checkout's build brought up to its sources. Null: the command goes on. */
export function preflight(command: string, argv: readonly string[], how: Preflight): number | null {
  if (helpRequested(argv)) { console.log(usageOf(command, how.help)); return 0; }
  const unknown = unknownFlags(command, argv, how);
  if (unknown.length > 0) {
    console.error(`claude-packs: unknown flag ${unknown.join(', ')} for \`${command}\`: nothing was done (\`${command} --help\` says what it takes)`);
    return 2;
  }
  return INSTALLERS.has(command) ? freshOrRerun(KIT_ROOT, how.entry, [command, ...argv], process.env) : null;
}
