// Where a shell command runs the project's step tool to end a step (`step.py finish`, or layout.json's `commands.step` followed
// by `finish`), for every gate that judges one. Read through shell-lex, so the words inside a quoted string, a search pattern or
// a heredoc's body are never a command (KWB-573).
//   stepFinishes(command, cwd, home, step?) -> [{ words, cwd }]
import { basenameOf, whatRuns } from './commands.mts';
import { commandsIn } from './shell-lex.mts';
import type { Run } from './shell-lex.mts';

const STEP = /^step(?:\.\w+)?$/;
const INTERPRETER = /^(?:python3?|node|bash|sh)$/;

export function stepFinishes(command: string, cwd: string, home: string, step?: string): Run[] {
  return commandsIn(command, cwd, home).filter(({ words }) => {
    const { program } = whatRuns(words);
    if (step && `${program.join(' ')} `.startsWith(`${step.replace(/^node /, '')} finish `)) return true;
    const at = program.findIndex((w) => STEP.test(basenameOf(w)));
    return program[at + 1] === 'finish' && (at === 0 || (at === 1 && INTERPRETER.test(basenameOf(program[0] ?? ''))));
  });
}
