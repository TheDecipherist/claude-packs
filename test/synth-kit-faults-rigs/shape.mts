// Rigs for the shape slices' corpus cases: what shape-symmetry and `logs` print, for a case to judge by the `call` kind.
import { logsCommand } from '../../lib/logs.mts';
import { runConcept } from '../../packs/base/tools/shape-symmetry.mts';

/** shape-symmetry's run of one concept in `dir`: its exit code, then every line it printed. */
export function symmetryOf(dir: string, concept: string): string {
  const said: string[] = [];
  const code = runConcept(dir, concept, (line: string) => { said.push(line); });
  return `exit ${code}\n${said.join('\n')}`;
}

/** `logs` run in `dir` with these arguments: its exit code, then every line it printed. */
export function logsOf(dir: string, args: readonly string[]): string {
  const said: string[] = [];
  const code = logsCommand(dir, args, (line: string) => { said.push(line); });
  return `exit ${code}\n${said.join('\n')}`;
}
