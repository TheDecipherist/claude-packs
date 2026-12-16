// The command line's guards (KWB-384, bandwarp WB-1095): --help answers with usage and writes nothing; an unknown flag is refused first.
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { cli } from '../../kit-cli.mts';
import { fixture } from '../../fixtures/installs.mts';
import { helpRequested, unknownFlags, usageOf } from '../../../lib/cli-guards.mts';
import { readText, scratchDir } from '../../../packs/base/hooks/lib/files.mts';

const HELP = readText(new URL('../../../prompts/help.txt', import.meta.url).pathname) ?? '';
const KNOWN = { switches: ['--dry-run', '--force', '--strict', '--fresh', '--hook'], values: ['--dir', '--packs', '--config'] };

test('--help and -h are found among the words', () => {
  assert.equal(helpRequested(['--help']), true);
  assert.equal(helpRequested(['base', '-h']), true);
  assert.equal(helpRequested(['base', '--force']), false);
});

test('a command\'s usage is its own entry of the help text, and a command with none gets all of it', () => {
  const update = usageOf('update', HELP);
  assert.match(update, /^ {2}update +re-sync installed packs/m);
  assert.doesNotMatch(update, /\bdoctor \[--strict\]/);
  const scan = usageOf('scan', HELP);
  assert.match(scan, /scan --prompt prints the review brief/);
  assert.doesNotMatch(scan, /re-sync installed packs/);
  assert.equal(usageOf('no-such-command', HELP), HELP);
});

test('every command the command line takes is in the help text, so none is missing from --help or the README (toolchain was)', () => {
  const source = readText(new URL('../../../lib/cli.mts', import.meta.url).pathname) ?? '';
  const table = source.slice(source.indexOf('const COMMANDS'), source.indexOf('async function main'));
  const names = [...table.matchAll(/^ {2}'?([a-z][\w-]*)'?[:,]/gm)].map((m) => m[1] ?? '');
  assert.ok(names.length >= 30, `${names.length} commands read`);
  assert.deepEqual(names.filter((name) => !new RegExp(`^ {2}${name}(?: |$)`, 'm').test(HELP)), []);
});

test('every form of logs has its own line, and `logs --help` shows them all', () => {
  const usage = usageOf('logs', HELP);
  for (const form of ['logs', 'logs skills', 'logs rules', 'logs refusals', 'logs mark', 'logs crashes', 'logs clear']) assert.match(usage, new RegExp(`^ {2}${form}(?: |$)`, 'm'));
});

test('an unknown flag is named, a known one and a value flag\'s value are not', () => {
  assert.deepEqual(unknownFlags('update', ['--dry-run', '--bogus', '--dir', '--not-a-flag', '-x'], KNOWN), ['--bogus', '-x']);
  assert.deepEqual(unknownFlags('scan', ['--prompt'], KNOWN), []);
  assert.deepEqual(unknownFlags('update', ['--prompt'], KNOWN), ['--prompt'], '--prompt is scan\'s alone');
  assert.deepEqual(unknownFlags('logs', ['--hook', '--whatever'], KNOWN), [], 'logs reads its own flags');
});

const filesOf = (dir: string): string[] => readdirSync(dir, { recursive: true }).map(String).sort();

test('`update --help` prints its usage and writes nothing, in a project that has an install and in an empty folder', () => {
  const empty = scratchDir('help-empty-');
  const r = cli(empty, 'update', '--help');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /update +re-sync installed packs/);
  assert.deepEqual(filesOf(empty), [], 'nothing was written');
  const installed = fixture('base');
  const before = filesOf(installed);
  const lock = readText(join(installed, '.claude/claude-packs.lock.json'));
  for (const command of ['update', 'add', 'remove', 'config', 'doctor', 'scan', 'fix', 'new', 'workorder', 'global']) {
    const h = cli(installed, command, '-h');
    assert.equal(h.status, 0, `${command} -h: ${h.stderr}`);
    assert.match(h.stdout, /usage:/);
  }
  assert.deepEqual(filesOf(installed), before, 'no command wrote anything for --help');
  assert.equal(readText(join(installed, '.claude/claude-packs.lock.json')), lock);
});

test('an unknown flag is refused before anything is written, with its name and the usage', () => {
  const dir = scratchDir('help-unknown-');
  const r = cli(dir, 'update', '--hepl');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /unknown flag --hepl/);
  assert.equal(existsSync(join(dir, '.claude')), false);
  assert.deepEqual(filesOf(dir), []);
});

test('the bare --help and -h answer exit 0', () => {
  const dir = scratchDir('help-bare-');
  assert.equal(cli(dir, '--help').status, 0);
  assert.equal(cli(dir, '-h').status, 0);
});
