// claude-packs: per-project Claude Code rules, checks, hooks and skills, for any project.
// Everything installs into the project's own .claude/ (and nested skill folders).
// The one exception is `global`: latest-versions (skill and hook), gnu-shell, shell-traps and claude-packs-publish.
import { readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson } from '../packs/base/hooks/lib/json.mts';
import type { Layout } from '../packs/base/hooks/lib/types.d.mts';
import { describeConfigs, layoutConfiguration, readConfig, switchConfig } from './config-cli.mts';
import type { PackSource } from './custom-packs.mts';
import { addCustomPack, loadCustomPacks, newPack } from './custom-packs.mts';
import { preflight } from './cli-guards.mts';
import { doctor } from './doctor.mts';
import { fixPlan } from './fix-plan.mts';
import { globalAdd, globalDoctor, globalRemove } from './global.mts';
import { cleanCommand } from './kit-clean.mts';
import { blockPacks, installFrom, readInstallBlock } from './install-block.mts';
import { lockCommand } from './kit-lock.mts';
import { ensureBase } from './kit-base.mts';
import { worktreeCommand } from './kit-worktree.mts';
import { daemonCommand } from './daemon-cli.mts';
import { topCommand } from './top-cli.mts';
import { inventory } from './inventory.mts';
import { logsCommand } from './logs.mts';
import { declineCommand } from './decline.mts';
import { finish } from './install-finish.mts';
import { lspCommand } from './lsp-cli.mts';
import { machineCommand } from './machine-cli.mts';
import { readLock } from './manifest.mts';
import { newProject } from './new.mts';
import { dupScan } from './once-only-report.mts';
import { listPacks } from './packs.mts';
import type { CheckSpec } from './pack-template.mts';
import { addCheck } from './pack-template.mts';
import { plannerSkills } from './planner.mts';
import { scan } from './scan.mts';
import { wallProblem } from './wall-budget.mts';
import { ensureShape, isSynth, shapeCommand } from './shape-cli.mts';
import { statusCommand } from './status-cli.mts';
import { detectedConfig, suggest, suggestionOf } from './suggest.mts';
import { listing } from './written.mts';
import { sync } from './sync.mts';
import { workorderCheck } from './workorder-check.mts';
import { compileTask } from './workorder-compile.mts';
import { toolchainCommand } from './toolchain.mts';
import { assertTemplate, newWorkorder } from './workorder.mts';

const INSTALLING = { installing: true }; // doctor at the end of an install: what the project has yet to do is a note
const SHAPE_WRITTEN = '  design/shape.json: written empty; add a row per concept (one or many) before building it';
const HELP = readFileSync(fileURLToPath(new URL('../prompts/help.txt', import.meta.url)), 'utf8').trimEnd();

// ---- The command line: switches, flags that take a value, and the words left ----

const SWITCHES = { '--dry-run': 'dryRun', '--force': 'force', '--strict': 'strict', '--fresh': 'fresh', '--hook': 'hook', '--all': 'all' } as const;
type Switch = (typeof SWITCHES)[keyof typeof SWITCHES];
const VALUE_FLAGS = ['--dir', '--packs', '--profile', '--layout', '--config', '--home', '--from', '--template', '--out', '--zip', '--repo', '--branch', '--pack', '--rule', '--pattern', '--bad', '--good', '--globs', '--why', '--kind'] as const;
type ValueFlag = (typeof VALUE_FLAGS)[number];
const isSwitch = (word: string): word is keyof typeof SWITCHES => Object.hasOwn(SWITCHES, word);
const isValueFlag = (word: string): word is ValueFlag => (VALUE_FLAGS as readonly string[]).includes(word);

/** Everything one run of the command knows: its words, its flags, and what the project has installed. */
interface Run extends Record<Switch, boolean> {
  /** The words after the command, flags included, as typed (status reads its own). */
  argv: readonly string[];
  /** The words that are not a known flag or its value. */
  rest: string[];
  dir: string;
  value: Partial<Record<ValueFlag, string>>;
  packs: string[] | null;
  seedLayout: Partial<Layout> | null;
  installed: readonly string[];
  fetched: Record<string, PackSource>;
}

const pathOf = (run: Run, flag: ValueFlag): string | null => (run.value[flag] === undefined ? null : resolve(run.value[flag]));

function seedOf(value: Run['value']): Partial<Layout> | null {
  // --profile and --layout both take the path of a layout file (the two shipped profiles became test fixtures, W5.4)
  const named = value['--profile'] ?? value['--layout'];
  const file = named === undefined || named === '' ? null : resolve(named);
  if (file === null) return null;
  const seed = readJson<Partial<Layout>>(file);
  if (seed === null) throw new Error(`${file}: not a layout (missing or not JSON)`);
  return seed;
}

// The only commands that load a team's custom packs (a git fetch each): the ones that install (init, add, update; remove and config sync the lock's custom packs too). Every other command reads, or makes
// something new, and pays nothing for packs it does not use (W8.4, d-9).
const CUSTOM_PACK_COMMANDS = new Set(['init', 'add', 'update', 'remove', 'config']);

function parse(command: string | undefined, argv: readonly string[]): Run {
  const flags: Record<Switch, boolean> = { dryRun: false, force: false, strict: false, fresh: false, hook: false, all: false };
  const value: Run['value'] = {};
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const word = argv[i] ?? '';
    if (isSwitch(word)) flags[SWITCHES[word]] = true;
    else if (isValueFlag(word)) { i += 1; value[word] = argv[i] ?? ''; }
    else rest.push(word);
  }
  const dir = resolve(value['--dir'] ?? process.cwd());
  const packs = value['--packs']?.split(',').map((p) => p.trim()).filter(Boolean) ?? null;
  const fetched = command !== undefined && CUSTOM_PACK_COMMANDS.has(command) ? loadCustomPacks(dir, { latest: command === 'update' }) : {};
  return { ...flags, argv, rest, dir, value, packs, seedLayout: seedOf(value), installed: readLock(resolve(dir, '.claude')).packs, fetched };
}

// ---- The commands, one row each ----

type Command = (run: Run) => number | Promise<number>;

async function installAndCheck(run: Run, packs: readonly string[], config: string | null = null): Promise<number> {
  await sync(run.dir, packs, { force: run.force, mkdirs: true, seedLayout: run.seedLayout, config });
  if (isSynth(packs) && ensureShape(run.dir)) console.log(SHAPE_WRITTEN);
  return finish(run.dir);
}

async function init(run: Run): Promise<number> {
  const config = run.value['--config'] ?? null;
  if (run.rest.includes('--auto')) {
    const pick = suggestionOf(run.dir);
    await sync(run.dir, pick.packs.map((p) => p.pack), { force: run.force, mkdirs: true, seedLayout: run.seedLayout, config: pick.config });
    return finish(run.dir);
  }
  const from = pathOf(run, '--from');
  if (from) {
    const block = await installFrom(run.dir, from, { force: run.force });
    if (isSynth(blockPacks(block)) && ensureShape(run.dir)) console.log(SHAPE_WRITTEN);
    return finish(run.dir);
  }
  if (run.rest.length === 0 && !config) throw new Error('name at least one pack or a configuration, e.g. `init audio-core` or `init --config base` (`configs` lists them)');
  const chosen = run.rest.length || !config ? run.rest : [...readConfig(config).packs.default];
  return installAndCheck(run, chosen, config ?? detectedConfig(run.dir, chosen));
}

async function newCommand(run: Run): Promise<number> {
  const config = run.value['--config'] ?? null;
  const from = pathOf(run, '--from');
  const block = from ? readInstallBlock(from) : null;
  if (block?.configuration && config && block.configuration !== config) throw new Error(`--config ${config} and the install block's configuration ${block.configuration} differ: name one`);
  const named = config ?? block?.configuration ?? null;
  const fallback = named ? [...readConfig(named).packs.default] : ['base'];
  const chosen = run.packs ?? (block ? blockPacks({ ...block, configuration: named }) : fallback);
  // --template <t>: the project's work order too, docs/workorders/<name>/ from that template (checked before anything is made)
  const template = run.value['--template'];
  if (template) assertTemplate(template);
  const made = await newProject(run.dir, run.rest[0], { packs: chosen, seedLayout: run.seedLayout, config: named, block });
  if (template) newWorkorder(made.dir, run.rest[0], { template });
  return made.code;
}

async function workorder(run: Run): Promise<number> {
  const [sub, name] = run.rest;
  if (sub === 'check') return workorderCheck(run.dir, name);
  if (sub === 'compile') { process.stdout.write(compileTask(run.dir, name ?? '', run.rest[2] ?? '').prompt); return 0; }
  const template = run.value['--template'];
  newWorkorder(run.dir, sub, template ? { template } : {});
  console.log(`  What is left to fill in, as \`workorder check ${sub ?? ''}\` will judge it before a run starts:`);
  await workorderCheck(run.dir, sub, { withDoctor: false });
  return 0;
}

async function updateAll(run: Run): Promise<number> {
  let failed = 0;
  for (const d of run.rest.map((x) => resolve(x))) {
    const lockPacks = readLock(resolve(d, '.claude')).packs;
    if (lockPacks.length === 0) continue;
    console.log(`\n== ${d}`);
    try {
      failed += await listing(d, async () => { await sync(d, lockPacks, { force: run.force, mkdirs: true }); return finish(d); });
    } catch (e) {
      failed += 1;
      console.log(`  PROBLEM: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return failed ? 1 : 0;
}

/** One lesson check from the template: the flags are its fields; exclude and kind are filled, the examples are proved, the rule names it. */
function addLessonCheck(run: Run): number {
  const need = (flag: ValueFlag): string => {
    const got = run.value[flag];
    if (got === undefined || got === '') throw new Error(`add-lesson-check <id> needs ${flag}: --why, --rule, --globs, --pattern, --bad and --good (--kind, --pack optional)`);
    return got;
  };
  const text = (flag: ValueFlag): string => need(flag).replaceAll('\\n', '\n');
  const kind = run.value['--kind'];
  const pack = run.value['--pack'];
  const folder = pack === undefined ? join(run.dir, '.claude') : join(run.dir, 'packs', pack);
  const spec: CheckSpec = {
    id: run.rest[0] ?? '',
    why: need('--why'),
    rule: need('--rule'),
    globs: need('--globs').split(',').map((g) => g.trim()),
    pattern: need('--pattern'),
    bad: text('--bad'),
    good: text('--good'),
    ...(kind === undefined ? {} : { kind }),
  };
  const written = addCheck(join(folder, 'checks'), join(folder, 'rules'), spec);
  console.log(`  ${relative(run.dir, written)}: its bad example is caught and its good example passes`);
  return 0;
}

const printPrompt =(name: string): number => {
  process.stdout.write(readFileSync(fileURLToPath(new URL(`../prompts/${name}`, import.meta.url)), 'utf8'));
  return 0;
};

const GLOBAL: Record<string, Command> = {
  add: (run) => globalAdd({ home: pathOf(run, '--home') ?? undefined, force: run.force }),
  remove: (run) => globalRemove({ home: pathOf(run, '--home') ?? undefined }),
  doctor: (run) => globalDoctor({ home: pathOf(run, '--home') ?? undefined }),
};

const COMMANDS: Record<string, Command> = {
  new: newCommand,
  workorder,
  init: (run) => listing(run.dir, () => init(run)),
  'planner-skills': (run) => plannerSkills(pathOf(run, '--out'), console.log, { zip: pathOf(run, '--zip') }),
  configs: (run) => { console.log(describeConfigs(layoutConfiguration(run.dir))); return 0; },
  config: (run) => switchConfig(run.dir, run.rest[0], run.installed, { force: run.force, dryRun: run.dryRun }),
  add: (run) => listing(run.dir, async () => {
    const from = run.value['--from'];
    const sources = from ? { ...run.fetched, [run.rest[0] ?? '']: addCustomPack(run.rest[0], from) } : run.fetched;
    await sync(run.dir, [...run.installed, ...run.rest], { force: run.force, mkdirs: true, sources });
    return doctor(run.dir, console.log, INSTALLING);
  }),
  remove: async (run) => {
    await sync(run.dir, run.installed.filter((p) => p === 'base' || !run.rest.includes(p)), { force: run.force });
    return doctor(run.dir, console.log, INSTALLING);
  },
  update: (run) => {
    if (run.installed.length === 0) throw new Error('nothing installed here; run init first');
    return listing(run.dir, async () => {
      await sync(run.dir, run.installed, { force: run.force, mkdirs: true, sources: run.fetched, all: run.all });
      ensureBase(run.dir, console.log);
      return finish(run.dir);
    });
  },
  'update-all': updateAll,
  inventory: (run) => inventory(run.dir, console.log),
  doctor: (run) => doctor(run.dir, console.log, { strict: run.strict, fresh: run.fresh }),
  shape: (run) => shapeCommand(run.rest[0], run.dir),
  scan: async (run) => {
    if (run.rest.includes('--prompt')) return printPrompt('scan-review.md');
    const began = Date.now();
    await scan(run.dir, { out: pathOf(run, '--out') });
    const slow = wallProblem('scan', began, Date.now());
    if (slow !== null) console.log(`  note: ${slow}`);
    return 0;
  },
  // logs reads its own flags from the words as typed: --hook is also new-pack's switch, which parse() takes
  logs: (run) => logsCommand(run.dir, run.argv.filter((w, i, all) => w !== '--dir' && all[i - 1] !== '--dir')),
  daemon: (run) => daemonCommand(run.dir, run.rest, console.log),
  top: (run) => topCommand(run.dir, run.rest),
  status: (run) => statusCommand(run.argv.includes('--dir') ? [...run.rest, '--dir', run.dir] : run.rest), // no --dir: every run on the machine
  suggest: (run) => { suggest(run.dir); return 0; },
  decline: (run) => declineCommand(run.dir, run.rest[0], run.rest[1], console.log),
  lsp: (run) => lspCommand(run.dir, run.rest[0]),
  machine: (run) => machineCommand(run.dir, run.rest[0]),
  fix: async (run) => { await fixPlan(run.dir, { from: pathOf(run, '--from'), out: pathOf(run, '--out') }); return 0; },
  'new-pack': (run) => newPack(run.dir, run.rest[0], { repo: run.value['--repo'] ?? null, hook: run.hook }),
  'add-lesson-check': addLessonCheck,
  toolchain: (run) => toolchainCommand(run.rest, pathOf(run, '--out')),
  survey: () => printPrompt('survey.md'),
  global: (run) => {
    const command = run.rest[0] !== undefined && Object.hasOwn(GLOBAL, run.rest[0]) ? GLOBAL[run.rest[0]] : undefined;
    if (!command) throw new Error('use `global add`, `global remove` or `global doctor`');
    return command(run);
  },
  symmetry: async (run) => (await import('../packs/base/tools/shape-symmetry.mts')).main([...run.rest, '--dir', run.dir]),
  dup: (run) => {
    if (run.rest[0] !== 'scan') throw new Error('use `dup scan [--dir <project>]`');
    return dupScan(run.dir);
  },
  worktree: (run) => worktreeCommand(run.dir, run.rest, run.value, console.log, run.dryRun, run.fresh, run.force),
  clean: (run) => cleanCommand(run.dir, console.log, { apply: run.argv.includes('--apply'), force: run.force }),
  lock: (run) => lockCommand(run.rest[0] ?? '', run.dir, { force: run.force, branch: run.value['--branch'] }),
  list: () => listPacks(),
};

async function main(): Promise<number> {
  const [command, ...argv] = process.argv.slice(2);
  if (command === undefined || command === '--help' || command === '-h') { console.log(HELP); return 0; }
  const run = Object.hasOwn(COMMANDS, command) ? COMMANDS[command] : undefined;
  if (!run) { console.log(HELP); return 2; }
  const stopped = preflight(command, argv, { help: HELP, switches: Object.keys(SWITCHES), values: VALUE_FLAGS, entry: process.argv[1] ?? '' });
  return stopped ?? run(parse(command, argv));
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => {
    console.error(`claude-packs: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  },
);
