// script-writes: the files a script FILE writes when a command runs it (KWB-431): `python3 tools/x.py build/evidence/a/r.json`,
// `node tools/x.mjs`, `./tools/x.py`, `sh out/scratch/run.sh`. An inline program's writes are program-writes.mts's; a script file
// is read the same way, with the command's own words as its arguments (sys.argv, process.argv, $ARGV), so a path the command hands
// the script is known. Only a guard that asks for it judges these (shellWrites' `scripts` switch): the write-once evidence law, which
// a script's open(p, 'w') walked past while the same redirect was refused. Every other guard keeps a script file as the project's own
// reviewed tool.
//   scriptOf(exe, args, at, readText) -> { kind, code, argv } | null
//     kind: a language (python, node, perl, ruby) or `sh` for a shell script. null: not a script file, or one that cannot be read.
import { basename, extname } from 'node:path';
import { argvOf, langOf } from './program-writes.mts';
import type { Program } from './program-writes.mts';

/** A script file's text, and what runs it: a language, or `sh`. */
export interface Script {
  kind: Program['lang'] | 'sh';
  code: string;
  argv: string[];
  /** The script's own absolute path, what `$0` means in a shell script. */
  file: string;
}

const SHELLS = /^(sh|bash|zsh|dash|ksh)$/;
const MAX_SCRIPT = 400_000;
const BY_EXTENSION: Readonly<Record<string, Script['kind']>> = { '.py': 'python', '.mjs': 'node', '.js': 'node', '.cjs': 'node', '.mts': 'node', '.pl': 'perl', '.rb': 'ruby', '.sh': 'sh', '.bash': 'sh', '.zsh': 'sh' };
// flags that take the next word, so it is not taken for the script
const TAKES_VALUE = /^(-W|-X|-Q|-r|--require|--import|--loader|-C|--conditions|-I|-M|-x|-O|-o|--rcfile|--init-file)$/;

function kindOfShebang(text: string): Script['kind'] | null {
  const line = /^#!\s*(\S+)(?:\s+(\S+))?/.exec(text);
  if (!line) return null;
  const name = ((line[1] ?? '').endsWith('/env') ? line[2] : line[1])?.split('/').pop() ?? '';
  return SHELLS.test(name) ? 'sh' : (langOf(name) ?? null);
}

/** The script file a command runs, read, and the words it is given. `command` is the command word as typed (python3, ./tools/x.py). `at` makes a path absolute. */
export function scriptOf(command: string, args: readonly string[], at: (path: string) => string, readText: (path: string) => string | null): Script | null {
  const exe = basename(command);
  const lang = langOf(exe);
  let script: string | undefined;
  let rest: readonly string[] = [];
  if (lang !== null || SHELLS.test(exe)) {
    for (let k = 0; k < args.length; k += 1) {
      const a = args[k] ?? '';
      if (/^-[A-Za-z]*[cemp]$|^--(eval|print)/.test(a) && lang !== 'perl') return null;   // an inline program, not a file
      if (TAKES_VALUE.test(a)) { k += 1; continue; }
      if (a.startsWith('-')) continue;
      script = a;
      rest = args.slice(k + 1);
      break;
    }
  } else if (command.includes('/')) { script = command; rest = args; }
  if (script === undefined || script === '-') return null;
  const code = readText(at(script));
  if (code === null || code.length > MAX_SCRIPT) return null;
  const kind = lang ?? (SHELLS.test(exe) ? 'sh' : (BY_EXTENSION[extname(script)] ?? kindOfShebang(code)));
  if (!kind) return null;
  return { kind, code, file: at(script), argv: kind === 'sh' ? [...rest] : argvOf(kind, script, rest) };
}
