// build-guard (PreToolUse, Bash): no heavy job takes the whole machine.
//
// "nothing should be able to take the entire system". Five agents each compiling with -j18 at once put
// ~90 jobs on 18 cores and every build took hours. Every compile and test run goes through the machine-wide queue
// .claude/tools/buildq.mjs (two at a time; the kit ships it, KF-1). This refuses (exit 2) a heavy command started any other way, an
// agent's build or test run of everything (a polling loop is base's no-polling hook, KWB-204), and any build from an agent started as `KIND: light`
// (~/.claude/agent-cap-state.json keeps the kinds).
//
// Allowed: a command run as `node .claude/tools/buildq.mjs <cmd>` (or a `buildq` on the path), or through a project's own wrapper that
// calls buildq (for example `bash tools/build.sh ...`, the `build` and `test` commands in .claude/layout.json).
// Configuring (`cmake -B build`) is light and allowed. Text that only MENTIONS a command (inside a heredoc, a quoted
// string, a commit message) is never read as running it. A project with its own PreToolUse dispatcher
// (.claude/hooks/pre.js) is left to it.
//
//   node build-guard.mjs --selftest   (lib/build-guard-selftest.mts)
// On the hook contract (typescript order W4): a judge; the project, the home and the folder come from the event's context.
import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BuildLaws, TestCount } from './lib/build-guard-selftest.mts';
import { COMMAND_TOOLS, whatRuns } from './lib/commands.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { readJson } from './lib/json.mts';
import { askedForFull } from './lib/full-run.mts';
import { ctestListing } from './lib/lists-only.mts';
import { lastPrompt } from './lib/turn.mts';
import { wrapperAdvice } from './lib/tool-advice.mts';
import { blankQuotes, commandsIn, dropHeredocs } from './lib/shell-lex.mts';
import { assignmentsIn, expandWords, hasUnresolved } from './lib/shell-vars.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Env, Hook, HookEvent } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';

const WRAPPERS: readonly string[] = ['buildq', 'buildq.mjs', 'build.sh'];
const base = (p: string): string => p.split('/').pop() ?? '';

export function heavy(w: readonly string[]): boolean {
  const first = w[0] ?? '';
  const exe = base(first);
  const args = w.slice(1);
  // A PROGRAM RUN STRAIGHT FROM A BUILD FOLDER (a probe, a prototype, a test binary): one bank render took ~8 cores
  if (/(^|\/)(build[^/]*|[^/]*_artefacts)\//.test(first) || /^[A-Z]\w*(Probe|Proto|Tests?)$/.test(exe)) return true;
  if (exe === 'cmake') return w.includes('--build');
  if (exe === 'ninja' && args.some((x) => ['-t', '--version', '-n'].includes(x) || x.startsWith('-t'))) return false; // a question to the build graph
  if (exe === 'ctest' && ctestListing(args)) return false;
  if (['ctest', 'ninja', 'xcodebuild', 'msbuild', 'gradle', 'gradlew', 'mvn', 'make', 'gmake'].includes(exe)) return true;
  if (['cargo', 'swift', 'go', 'bazel', 'bazelisk'].includes(exe)) return w.length > 1 && ['build', 'test', 'bench', 'run', 'install'].includes(w[1] ?? '');
  return false;
}

// A command that only asks where a program is runs nothing
const ASKS: ReadonlySet<string> = new Set(['which', 'type', 'whence', 'hash']);
const asks = (w: readonly string[]): boolean => ASKS.has(w[0] ?? '') || (w[0] === 'command' && ['-v', '-V'].includes(w[1] ?? ''));

/** The commands a shell line runs, each as its program past keywords, launchers and the kit's tools (lib/commands.mts), with the
 *  folder it runs in. Heredoc bodies, quoted text and the words of an argument are never a command (shell-lex: KWB-89, KWB-322). */
function runsOf(cmd: string, cwd: string): { program: string[]; through: string[]; cwd: string }[] {
  return commandsIn(cmd, cwd, homedir()).filter((r) => !asks(r.words)).map((r) => ({ ...whatRuns(r.words), cwd: r.cwd }));
}

/** The first heavy command of a line that goes round the queue, and the folder it runs in. */
export function offendingRun(cmd: string, cwd: string): { what: string; cwd: string } | null {
  for (const run of runsOf(cmd, cwd)) {
    const { program, through } = run;
    if (!program.length || WRAPPERS.includes(base(program[0] ?? '')) || through.some((t) => COMMAND_TOOLS.has(t))) continue;
    if (heavy(program)) return { what: program.slice(0, 3).join(' '), cwd: run.cwd };
  }
  return null;
}
export const offending = (cmd: string): string | null => offendingRun(cmd, '.')?.what ?? null;

// Opening an .app or running the binary inside one (kept for the agent-jobs rule; the refusal itself is off: The user,
// 2026-10-11, agents may open the app; the fault was one agent doing it on repeat).
export function launchesApp(cmd: string): boolean {
  return /(^|[;&|(\s])open\s+(-[a-zA-Z]+\s+)*[^\s;&|]*\.app\b|(^|[;&|(\s])open\s+-a\s|\.app\/Contents\/MacOS\//.test(blankQuotes(dropHeredocs(cmd)));
}

const isFolder = (word: string, from: string): boolean => {
  const p = word.replace(/^~(?=\/|$)/, homedir());
  try { return word.includes('/') || statSync(isAbsolute(p) ? p : join(from, p)).isDirectory(); } catch { return false; }
};

/** How many tests `ctest -N -R <pat>` lists in a build folder (0 when ctest cannot say); `picked`: without the fixture setup and
 *  cleanup tests ctest adds to the ones the pattern matches (`-FA '.*'`). */
function ctestCount(dir: string, pat: string, env: Env, picked = false): number {
  try {
    const out = execFileSync('ctest', ['--test-dir', dir, '-N', '-R', pat, ...(picked ? ['-FA', '.*'] : [])], { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'ignore'], env: { ...env } });
    return Number(out.match(/Total Tests:\s*(\d+)/)?.[1] ?? 0);
  } catch {
    return 0;
  }
}

const MOST_TESTS = 30;
const after = (args: readonly string[], flag: string): string | undefined => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);

// A build of every target: `cmake --build` with no --target, `--target all`; `build.sh build <one word>` when the word is a folder
// (`build.sh build <dir> [target ...]`), never when it is a target (KWB-14: one target was read as a folder)
function buildsAll(exe: string, args: readonly string[], cwd: string): boolean {
  if (after(args, '--target') === 'all') return true;
  if (exe === 'cmake') return args.includes('--build') && !args.includes('--target');
  return exe === 'build.sh' && args[0] === 'build' && args.length === 2 && isFolder(args[1] ?? '', cwd);
}

// A test run's scope: why it is too wide, or null (no -R, more than MOST_TESTS matched; for an agent where the project has
// quiet-test, a ctest run that does not go through it, KWB-323)
function testScope(test: readonly string[], cwd: string, through: readonly string[], quiet: boolean, countTests: TestCount): string | null {
  if (test.includes('--full-gate') || test.includes('--changed')) return null;
  const pat = after(test, '-R');
  if (pat === undefined) return 'a test run with no -R pattern runs the whole suite.';
  const dir = resolve(cwd, after(test, '--test-dir') ?? 'build');
  const n = countTests(dir, pat);
  if (n > MOST_TESTS) {
    const picked = countTests(dir, pat, true);
    const added = picked < n ? ` (${picked} the pattern picks, ${n - picked} fixture tests ctest adds)` : '';
    return `the -R pattern '${pat}' matches ${n} tests${added}.`;   // KWB-549: the cap is on what runs
  }
  if (quiet && !through.includes('quiet-test.mjs')) {
    return 'a ctest run not through quiet-test.mjs runs its window tests on the real display (test-only-what-changed). Run it as `node .claude/tools/quiet-test.mjs ctest ...`.';
  }
  return null;
}

// A build of everything, or a test run with no -R or one matching more than 30 tests: judged on each command the line runs, its
// program and its own arguments, from the folder every cd before it left (KWB-322). null when the scope is named.
export function tooWide(cmd: string, cwd: string, countTests: TestCount, quiet = false): string | null {
  const vars = assignmentsIn(cmd);   // KWB-502: `--target` flags that come through a variable the command defines are read as written
  for (const run of runsOf(cmd, cwd)) {
    const exe = base(run.program[0] ?? '');
    const args = expandWords(run.program.slice(1), vars);
    if (buildsAll(exe, args, run.cwd)) {
      return hasUnresolved(args) ? 'a build of every target is refused (a variable this command does not define cannot be read: write the --target flags out, or define them in the same command).'
        : 'a build of every target is refused.';
    }
    const test = exe === 'ctest' && !ctestListing(args) ? args : exe === 'build.sh' && args[0] === 'test' ? args.slice(1) : null;
    const scope = test ? testScope(test, run.cwd, run.through, quiet && exe === 'ctest', countTests) : null;
    if (scope) return scope;
  }
  return null;
}

/** Whether a line compiles or runs tests: what an agent started as `KIND: light` may not do. */
const compilesOrTests = (cmd: string): boolean => runsOf(cmd, '.').some(({ program }) => {
  const exe = base(program[0] ?? '');
  const args = program.slice(1);
  if (exe === 'build.sh') return ['build', 'test'].includes(args[0] ?? '');
  return (exe === 'cmake' && args.includes('--build')) || (exe === 'ctest' && !ctestListing(args)) || ['make', 'ninja', 'xcodebuild'].includes(exe);
});

/** Whether the cap hook's state file names this agent a `light` one (never when it cannot be read). */
function lightAgent(event: HookEvent, home: string): boolean {
  const state = readJson<Record<string, { kinds?: Record<string, string> } | undefined>>(join(home, '.claude/agent-cap-state.json'));
  return state?.[event.session_id ?? 'default']?.kinds?.[event.agent_id ?? ''] === 'light';
}

export const hook: Hook = (event, ctx) => {
  if (existsSync(join(ctx.projectDir, '.claude', 'hooks', 'pre.js'))) return pass; // a project's own dispatcher wins
  if (event.tool_name !== 'Bash') return pass;
  const cmd = String(event.tool_input?.command ?? '');
  const aid = event.agent_id;
  // EVERY SESSION BUILDS AND TESTS ONLY WHAT ITS CHANGE NEEDS (one agent ran all 425 tests on 1 core); the lead too, unless the
  // user's prompt this turn asks for a full run (KWB-535: a lead built all 26,016 steps to gate a landing that needed a handful)
  const fullAsked = !aid && askedForFull(event.transcript_path ? lastPrompt(event.transcript_path) : '');
  if (!fullAsked) {
    const quiet = existsSync(join(ctx.projectDir, '.claude', 'tools', 'quiet-test.mjs'));
    const scope = tooWide(cmd, event.cwd ?? ctx.cwd, (dir, pat, picked) => ctestCount(dir, pat, ctx.env, picked), quiet);
    if (scope) {
      return refuse(`build-guard: ${scope} Build only the targets your change needs (\`--target X --target Y\`), and run only its tests (\`-R 'pattern'\`, at most 30). ` +
        'The whole suite runs only when the user asks for a full run; the gate before landing is the tests the branch reaches.');
    }
  }
  // A light agent may RUN an already-built program through the queue (a render), never compile or run a test suite
  if (aid && compilesOrTests(cmd) && lightAgent(event, ctx.env.HOME ?? homedir())) {
    return refuse('build-guard: this agent was started as KIND: light, and light agents do not build or run tests (at most 3 build agents run at once, ' +
      '). Do the light part, and say in your report what needs building.');
  }
  const found = offendingRun(cmd, event.cwd ?? ctx.cwd);
  if (!found) return pass;
  const { what } = found;
  return refuse(`build-guard: \`${what}\` straight from the shell is refused. Nothing may take the whole machine. Run it through the ` +
    `machine-wide queue, which waits for a free slot by itself:\n    ${wrapperAdvice(ctx.projectDir, `${what} ...`, found.cwd)}\n` +
    'or the project\'s own wrapper if it has one (the build and test commands in .claude/layout.json). Do not wrap it in a loop.');
};

/** A build outside the queue is refused from a worktree; the same through buildq is not. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a build outside the queue', event: { tool_name: 'Bash', tool_input: { command: 'cd {wt} && cmake --build build --target X -j8' } }, want: 2 },
    // a target named: the lead's build of every target is refused too since KWB-535
    { label: 'the same through buildq', event: { tool_name: 'Bash', tool_input: { command: 'cd {wt} && buildq cmake --build build --target X -j8' } }, want: 0 },
  ],
};

export async function selftest(): Promise<number> {
  const laws: BuildLaws = { offending, launchesApp, tooWide };
  return (await import('./lib/build-guard-selftest.mts')).selftest(fileURLToPath(import.meta.url), laws);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'build-guard', hook, selftest);
