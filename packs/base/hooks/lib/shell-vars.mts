// shell-vars: the variables a command defines for itself, so a judge reads the words the shell will run, not the names it
// reads them through (KWB-502: `TARGETS="--target a --target b"; cmake --build out/b $TARGETS` has its targets named).
//   assignmentsIn(command) -> the NAME=value definitions of the command's simple commands, the last of each name
//   expandWords(words, vars) -> the words with each `$NAME` / `${NAME}` the command defines replaced by its value, split on
//       blanks as an unquoted expansion is; a name it does not define is left as written
//   hasUnresolved(words) -> whether a word still reads a variable
import { simpleCommands } from './shell-lex.mts';

const DEFINES = /^([A-Za-z_]\w*)=(.*)$/s;
const READS = /\$(?:\{([A-Za-z_]\w*)\}|([A-Za-z_]\w*))/g;
const PREFIXES: ReadonlySet<string> = new Set(['export', 'declare', 'local', 'readonly', 'typeset']);

/** The variables a command defines, as plain text (a value that itself reads a variable is left as it is). */
export function assignmentsIn(command: string): Map<string, string> {
  const vars = new Map<string, string>();
  for (const words of simpleCommands(command)) {
    for (const word of words) {
      const m = DEFINES.exec(word);
      if (m) vars.set(m[1] ?? '', m[2] ?? '');
      else if (!PREFIXES.has(word)) break;
    }
  }
  return vars;
}

/** The words with the defined variables replaced; a value of several words becomes several. */
export function expandWords(words: readonly string[], vars: ReadonlyMap<string, string>): string[] {
  return words.flatMap((word) => {
    if (!word.includes('$')) return [word];
    const whole = word.replace(READS, (all, a: string | undefined, b: string | undefined) => vars.get(a ?? b ?? '') ?? all);
    return whole === word ? [word] : whole.split(/\s+/).filter(Boolean);
  });
}

export const hasUnresolved = (words: readonly string[]): boolean => words.some((w) => new RegExp(READS.source).test(w));
