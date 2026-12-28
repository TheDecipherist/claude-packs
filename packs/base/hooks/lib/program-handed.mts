// program-handed: which string literals of a program name only what it runs (KWB-565). A program with a write whose path cannot be
// worked out makes the literals it names writes (program-named.mts). A literal that is run (subprocess, os.system, execFileSync),
// printed, or handed to a function the program imports whose name says nothing of writing (`judge(Path("out/dev/prog"), c)`) is not
// one, nor is a name assigned such a literal and used only so. program-flow.mts keeps whatever feeds the unresolved path itself.
import type { Lang } from './program-read.mts';

const CALLEE = /(\.?)\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*$/;
// calls that only shape a path or an argument: the literal belongs to the call around them
const WRAPPER = /^(Path|PurePath|PosixPath|pathlib\.(Path|PurePath|PosixPath)|str|os\.fspath|os\.path\.\w+|path\.(join|resolve)|shlex\.(split|quote))$/;
const RUNS: Readonly<Record<Lang, RegExp>> = {
  python: /^(subprocess\.(run|Popen|call|check_call|check_output|getoutput|getstatusoutput)|os\.(system|popen|exec\w+|spawn\w+))$/,
  node: /(^|\.)(execSync|execFileSync|execFile|spawnSync|spawn|exec)$/,
  perl: /^(system|exec)$/,
  ruby: /^(system|exec|spawn)$/,
};
const PRINTS = /^(print|console\.log)$/;
// an imported function with such a name may write what it is given, so its literal stays a guess
const WRITER = /save|writ|dump|export|creat|remove|delete|unlink|rm|copy|cp|move|mv|rename|mk|make|touch|trunc|open|append|record|store|put|emit|gen|build|render|link|chmod|chown|download|extract|unpack/i;

interface Frame { callee: string; method: boolean; up: Frame | null }

// the names a python program imports: modules, and what it takes from them (those from subprocess run a program)
function imported(stmts: readonly string[]): { names: Set<string>; runs: Set<string> } {
  const names = new Set<string>();
  const runs = new Set<string>();
  for (const s of stmts) {
    const m = /^(?:from\s+([\w.]+)\s+)?import\s+\(?([^)]*)\)?/.exec(s);
    if (!m) continue;
    for (const part of (m[2] ?? '').split(',')) {
      const [name, alias] = part.trim().split(/\s+as\s+/);
      const bound = alias ?? name?.split('.')[0];
      if (!bound) continue;
      names.add(bound);
      if (m[1] === 'subprocess') runs.add(bound);
    }
  }
  return { names, runs };
}

// the innermost call around each place in the code, brackets matched
function framesOf(code: string): Array<Frame | null> {
  const out: Array<Frame | null> = [];
  let top = null as Frame | null;
  for (let k = 0; k < code.length; k += 1) {
    const c = code[k] ?? '';
    out.push(top);
    if (c === '(') { const m = CALLEE.exec(code.slice(Math.max(0, k - 80), k)); top = { callee: m?.[2] ?? '', method: m?.[1] === '.', up: top }; }
    else if (c === '[' || c === '{') top = { callee: '', method: false, up: top };
    else if (')]}'.includes(c)) top = top?.up ?? null;
  }
  return out;
}

/** The indexes of the literals (written \x01n\x02 in the scanned code) that are only run, printed or handed to imported code. */
export function handedLiterals(code: string, stmts: readonly string[], lang: Lang): Set<number> {
  const { names, runs } = lang === 'python' ? imported(stmts) : { names: new Set<string>(), runs: new Set<string>() };
  const frames = framesOf(code);
  // true: handed over; false: some other call takes it; null: no call takes it
  const handed = (at: number): boolean | null => {
    for (let f = frames[at] ?? null; f; f = f.up) {
      if (!f.callee || (!f.method && WRAPPER.test(f.callee))) continue;
      if (f.method) return false;
      const parts = f.callee.split('.');
      return RUNS[lang].test(f.callee) || runs.has(f.callee) || PRINTS.test(f.callee) || (names.has(parts[0] ?? '') && !WRITER.test(parts.at(-1) ?? ''));
    }
    return null;
  };
  const out = new Set<number>();
  for (const m of code.matchAll(/\x01(\d+)\x02/g)) {
    const own = handed(m.index);
    if (own) out.add(Number(m[1]));
    if (own !== null) continue;
    // `exe = Path('out/dev/prog')`, every later use of `exe` handed over
    const name = stmts.map((s) => (s.includes(m[0]) ? /^([A-Za-z_]\w*)\s*=(?!=)/.exec(s)?.[1] : undefined)).find((n) => n !== undefined);
    if (name === undefined) continue;
    const uses = [...code.matchAll(new RegExp(`(?<![\\w$.])${name}(?![\\w$])(?!\\s*=(?!=))`, 'g'))];
    if (uses.length && uses.every((u) => handed(u.index) === true)) out.add(Number(m[1]));
  }
  return out;
}
