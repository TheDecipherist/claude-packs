#!/usr/bin/env node
// Run the test command and hand back only the verdict, so a 5,000-line CTest log never enters
// the conversation. The full output goes to a log file whose path is in the JSON.
//   node .claude/tools/test-verdict.mjs [-R <regex>] [--test-dir <dir>]  layout.commands.test, else ctest on the configured folder
//   node .claude/tools/test-verdict.mjs --red <name,name> [-R <regex>]  Red Gate: these tests MUST fail
//   node .claude/tools/test-verdict.mjs -- <any command>                your own command
//   node .claude/tools/test-verdict.mjs --help                          this usage; nothing is run (KWB-123)
// Exit 0: verdict as required (green, or the --red tests all failing). Exit 1: real failures
// (or a --red test passing). Exit 2: the runner itself broke (no tests ran, command missing):
// never a verdict about the code; fix the runner first.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ensureDir, put } from '../hooks/lib/files.mts';
import { isMain } from '../hooks/lib/hook-log.mts';
import { readLayout } from '../hooks/lib/layout.mts';
import { toJson } from '../hooks/lib/json.mts';

export interface CtestFailure { name: string; why: string }
export interface CtestResult { total: number; failed: CtestFailure[] }

export const USAGE = `usage: test-verdict [-R <regex>]                    run the project's test command (layout.commands.test) and print only the verdict
       test-verdict --red <name,name> [-R <regex>]  Red Gate: these tests MUST fail (RED_CONFIRMED, else RED_GATE_FAILED)
       test-verdict --test-dir <dir>                ctest on this build folder (else layout.commands.test, else the last configured)
       test-verdict -- <command>                    run your own command
       test-verdict --help                          this usage; nothing is run
Exit 0: the verdict as required. Exit 1: failures (or a --red test passing). Exit 2: the runner itself broke.`;

export function parseCtest(out: string): CtestResult | null {
  // an all-green run says "100% tests passed out of 22", with no failed clause (KWB-236, supernova2_monitor WB-166)
  const total = out.match(/(\d+)% tests passed(?:, (\d+) tests? failed)? out of (\d+)/);
  const failed: CtestFailure[] = [];
  const block = out.split(/The following tests FAILED:/)[1] ?? '';
  for (const m of block.matchAll(/^\s*\d+\s+-\s+(\S+)\s+\(([^)]+)\)/gm)) failed.push({ name: m[1] ?? '', why: m[2] ?? '' });
  if (!total) return null;
  return { total: Number(total[3]), failed };
}

/** pytest's run: its summary (`1 failed, 2 passed in 0.12s`, `3 passed in ...`, errors counted as failures) and its `FAILED
 *  path::name` rows, each failure by its test's own name; null when the output holds no pytest summary (KWB-351). */
export function parsePytest(out: string): CtestResult | null {
  const summary = [...out.matchAll(/^=*\s*((?:\d+ (?:failed|passed|errors?|skipped|xfailed|xpassed|deselected)(?:, )?)+) in [\d.]+s/gm)].at(-1)?.[1];
  if (summary === undefined) return null;
  const count = (word: string): number => Number(new RegExp(`(\\d+) ${word}`).exec(summary)?.[1] ?? 0);
  const failed: CtestFailure[] = [...out.matchAll(/^(?:FAILED|ERROR)\s+(\S+?)(?:\s+-\s+(.*))?$/gm)]
    .map((m) => ({ name: (m[1] ?? '').split('::').pop() ?? '', why: m[2] ?? 'Failed' }));
  return { total: count('failed') + count('passed') + count('errors?'), failed };
}

/** The run's result from whichever runner spoke: CTest, else pytest. */
export const parseRun = (out: string): CtestResult | null => parseCtest(out) ?? parsePytest(out);

function detail(out: string, name: string): string {
  const at = out.indexOf(`Test: ${name}`) >= 0 ? out.indexOf(`Test: ${name}`) : out.indexOf(name);
  return at < 0 ? '' : out.slice(at, at + 1200).split('\n').slice(0, 15).join('\n');
}

/** A ctest -R pattern that matches exactly the named tests, each escaped. */
function namesPattern(names: readonly string[]): string {
  return `^(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\']/g, '\\$&')).join('|')})$`;
}

/** The words after `--` when there are several: run as given, with no shell between (KWB-326: joined into `bash -c`, a quoted glob
 *  was expanded). One word after `--` is a shell line, run by `bash -c` as before; null when there is no `--`. */
const givenArgv = (args: readonly string[]): string[] | null => {
  const given = args.includes('--') ? args.slice(args.indexOf('--') + 1) : [];
  return given.length > 1 ? given : null;
};
const givenLine = (args: readonly string[]): string | null => (args.includes('--') ? args.slice(args.indexOf('--') + 1).join(' ') : null);

const BUILD_ROOTS = ['build', 'out'] as const;
const configured = (dir: string): boolean => existsSync(join(dir, 'CTestTestfile.cmake'));
const changedAt = (dir: string): number => statSync(join(dir, existsSync(join(dir, 'CMakeCache.txt')) ? 'CMakeCache.txt' : 'CTestTestfile.cmake')).mtimeMs;

/** The configured CTest folder: build/, out/ or a folder directly in one, the last one configured; null when there is none (KWB-621). */
export function buildFolderIn(root: string): string | null {
  const beside = (dir: string): string[] => {
    try { return readdirSync(join(root, dir), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => `${dir}/${e.name}`); } catch { return []; }
  };
  const found = BUILD_ROOTS.flatMap((dir) => [dir, ...beside(dir)]).filter((dir) => configured(join(root, dir)));
  return found.sort((a, b) => changedAt(join(root, b)) - changedAt(join(root, a)))[0] ?? null;
}

/** The project's test command: `--test-dir` when named, else layout.commands.test, else ctest on the configured folder; null: none. */
function testCommand(args: readonly string[], root: string): string | null {
  const at = args.indexOf('--test-dir');
  const ctest = (dir: string): string => `ctest --test-dir '${dir}' --output-on-failure`;
  if (at >= 0) return ctest(args[at + 1] ?? '.');
  const own = readLayout(root).commands?.test;
  if (own) return own;
  const folder = buildFolderIn(root);
  return folder === null ? null : ctest(folder);
}

/** The run's line, for the verdict and the log: the given words, or the layout's test command for `bash -c`. */
function command(args: readonly string[], root: string, red: readonly string[] | null): string | null {
  const given = givenLine(args);
  if (given !== null) return given;
  const base = testCommand(args, root);
  if (base === null) return null;
  const r = args.indexOf('-R');
  if (r >= 0) return `${base} -R '${args[r + 1] ?? ''}'`;
  // a red gate names its tests: run those, never the whole suite (supernova2_monitor WB-165: --red with no -R ran
  // every test for 9 minutes, unasked, twice in two days)
  return red?.length ? `${base} -R '${namesPattern(red)}'` : base;
}

/** Runs the command in `root` and prints the verdict; the exit code. `--help` prints the usage and runs nothing. */
export function main(args: readonly string[], root: string, log: (line: string) => void = console.log): number {
  if (args.includes('--help') || args.includes('-h')) {
    log(USAGE);
    return 0;
  }
  const red = args.includes('--red') ? (args[args.indexOf('--red') + 1] ?? '').split(',').filter(Boolean) : null;
  // --red takes the tests' plain names: `--red -R <regex>` read "-R" as a test (RED_GATE_FAILED), and a regex as a name was
  // wrapped again and found nothing (RUNNER_BROKEN); two runs of an 88 s gate lost (KWB-237, supernova2_monitor WB-234)
  const badName = red?.find((n) => n.startsWith('-') || /[\^$*()|\\[\]]/.test(n));
  if (red && badName !== undefined) {   // an empty --red still runs the command as given (WB-165's planted case)
    log(`test-verdict: --red takes the tests' plain names, comma-separated, never a flag or a regex (got "${badName ?? ''}").\n${USAGE}`);
    return 2;
  }
  const cmd = command(args, root, red);
  if (cmd === null) {
    log(toJson({ verdict: 'RUNNER_BROKEN', tail: 'no layout.commands.test and no configured build folder (CTestTestfile.cmake under build/ or out/): configure it, or name it with --test-dir <dir>' }, { pretty: true }));
    return 2;
  }
  const given = givenArgv(args);
  const [exe = 'bash', ...rest] = given ?? ['bash', '-c', cmd];
  const run = spawnSync(exe, rest, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const out = `${run.stdout ?? ''}${run.stderr ?? ''}`;
  ensureDir(join(root, '.claude', 'state'));
  const logFile = join('.claude', 'state', 'last-test.log');
  put(join(root, logFile), out);
  const parsed = parseRun(out);
  if (!parsed || parsed.total === 0) {
    log(toJson({ verdict: 'RUNNER_BROKEN', command: cmd, exit: run.status, log: logFile, tail: out.split('\n').slice(-15).join('\n') }, { pretty: true }));
    return 2;
  }
  const failures = parsed.failed.map((f) => ({ ...f, detail: detail(out, f.name) }));
  if (red) {
    const failedNames = new Set(parsed.failed.map((f) => f.name));
    const passing = red.filter((n) => !failedNames.has(n));
    const verdict = passing.length ? 'RED_GATE_FAILED' : 'RED_CONFIRMED';
    log(toJson({ verdict, mustFail: red, passingUnexpectedly: passing, total: parsed.total, log: logFile }, { pretty: true }));
    return passing.length ? 1 : 0;
  }
  const verdict = failures.length ? 'FAILED' : 'GREEN';
  log(toJson({ verdict, total: parsed.total, failed: failures, log: logFile }, { pretty: true }));
  return failures.length ? 1 : 0;
}

/** The parser's own cases; the exit code. Runs nothing of the project's. */
export function selftest(log: (line: string) => void = console.log): number {
  const sample = '50% tests passed, 1 tests failed out of 2\n\nThe following tests FAILED:\n\t  2 - svf_stable_under_fm (Failed)\nErrors while running CTest\n';
  const p = parseCtest(sample);
  const ok = p?.total === 2 && p.failed[0]?.name === 'svf_stable_under_fm' && parseCtest('100% tests passed, 0 tests failed out of 9')?.failed.length === 0 && parseCtest('100% tests passed out of 22')?.total === 22 && parseCtest('No tests were found!!!') === null;
  const said: string[] = [];
  const refusesFlag = main(['--red', '-R', '^x$'], '/nonexistent-root', (l) => said.push(l)) === 2 && /plain names/.test(said.join(''));
  const refusesRegex = main(['--red', '^SN2Monitor.x$'], '/nonexistent-root', () => undefined) === 2;
  const all = ok && refusesFlag && refusesRegex;
  log(all ? 'test-verdict selftest: OK (5 cases)' : `test-verdict selftest FAILED${refusesFlag && refusesRegex ? '' : ': --red took a flag or a regex as a test name'}`);
  return all ? 0 : 1;
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  process.exit(args.includes('--selftest') ? selftest() : main(args, process.env.CLAUDE_PROJECT_DIR ?? process.cwd()));
}
