// An install's last steps, for `init`, `add` and `update`: the house files the rules read, this machine's Go and language servers
// (lib/machine-cli.mts, KWB-487), and doctor. The install fails when the machine does, as it does when doctor does.
import { doctor } from './doctor.mts';
import { machineAtInstall } from './machine-cli.mts';
import { ensureHouseFiles } from './new.mts';

const INSTALLING = { installing: true }; // doctor at the end of an install: what the project has yet to do is a note

/** `init`'s house files, where missing (the base rules read them from the first turn), each named. */
function houseFiles(dir: string): void {
  const made = ensureHouseFiles(dir);
  if (made.length) console.log(`  wrote ${made.join(', ')} (the house files the rules read; edit them as the project's own)`);
}

/** The house files, the machine install, then doctor: the worse of the two exit codes. */
export async function finish(dir: string): Promise<number> {
  houseFiles(dir);
  const machine = await machineAtInstall(dir);
  // in turn: doctor reads what the machine install just put on this machine (Go, the language servers)
  const checked = await doctor(dir, console.log, INSTALLING);
  return Math.max(machine, checked);
}
