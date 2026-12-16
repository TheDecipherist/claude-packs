// lists-only: does a test command only LIST its tests, running none? One answer for every hook that asks (suite-once, build-guard;
// KWB-393): `ctest -N`, `ctest --show-only=json-v1`, `pytest --collect-only`, `jest --listTests`, `go test -list .`,
// `cargo test -- --list`. A lead lists the registered names to pick the tests a change reaches (the pick-tests skill), so a listing
// is never a whole-suite run and never a heavy one.

// ctest's flags that take the next word as their value: `-R '-N'` is a pattern, never the listing flag (W10's try)
const CTEST_VALUED: ReadonlySet<string> = new Set(['-R', '-E', '-L', '-LE', '-j', '--test-dir', '--preset', '-C', '-I', '--timeout', '-O', '--tests-regex', '--label-regex']);

// what ctest answers without running a test: a listing, its version, its help (KWB-420)
const ANSWERS: ReadonlySet<string> = new Set(['--version', '-N', '--show-only', '--print-labels', '--help', '-h', '-help', '-H']);

/** A ctest that lists tests or answers a question runs none (KWB-322). `args` are the words after `ctest`. */
export const ctestListing = (args: readonly string[]): boolean =>
  args.some((x, i) => !CTEST_VALUED.has(args[i - 1] ?? '') && (ANSWERS.has(x) || /^--(?:show-only=|help-)/.test(x)));

/** A command line (one simple command, its words) that only lists tests. */
export function listsOnly(command: string): boolean {
  const words = command.trim().split(/\s+/);
  const at = (name: string): number => words.findIndex((w) => w === name || w.endsWith(`/${name}`));
  const ctest = at('ctest');
  if (ctest >= 0) return ctestListing(words.slice(ctest + 1));
  const go = at('go');
  if (go >= 0 && words[go + 1] === 'test') return words.slice(go + 2).some((w) => w === '-list' || w === '--list' || w.startsWith('-list='));
  const cargo = at('cargo');
  if (cargo >= 0 && /^(?:test|nextest)$/.test(words[cargo + 1] ?? '')) {
    const dashes = words.indexOf('--', cargo);
    return dashes >= 0 && words.slice(dashes + 1).includes('--list');
  }
  return words.some((w) => w === '--collect-only' || w === '--co' || w === '--listTests');
}
