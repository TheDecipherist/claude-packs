// A hook's selftest run against the code as the base had it, with only the selftest files kept new: the proof that a new row
// is red without its fix (the order's "see each new selftest red without its fix"). The hooks' sources of base and the hook's
// pack are copied into one folder, as an install lays them out; every hook file the branch changed since the base is put back as
// the base had it (a new one removed), except the files named in --keep; then `node <hook>.mts --selftest` runs there.
//   node scripts/red-without-fix.mts --hook synth-creator/time-guard --base origin/work/2.0.0-audit --keep lib/time-guard-selftest.mts,lib/x.mts
//   node scripts/red-without-fix.mts --hook synth-creator/time-guard --fixed     (the same layout, the branch's code: green)
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { put, scratchDir } from '../packs/base/hooks/lib/files.mts';
import { isMain } from '../packs/base/hooks/lib/hook-log.mts';

const KIT = fileURLToPath(new URL('..', import.meta.url));
const HOOK_FILE = /^packs\/([^/]+)\/hooks\/(.+\.mts)$/;

const gitOut = (...args: string[]): { ok: boolean; out: string } => {
  const r = spawnSync('git', args, { cwd: KIT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: r.stdout ?? '' };
};

/** The hooks' sources of base and `pack`, in one folder, the way an install merges them (a pack's file over base's). */
function sources(pack: string): string {
  const hooks = join(scratchDir('red-without-fix-'), 'hooks');
  for (const from of ['base', pack]) {
    const dir = join(KIT, 'packs', from, 'hooks');
    if (existsSync(dir)) cpSync(dir, hooks, { recursive: true, filter: (f) => !f.endsWith('.mjs') });
  }
  return hooks;
}

/** Every hook file of base and `pack` the working tree changed since `base`: put back as `base` had it, or removed when new. */
function putBack(hooks: string, pack: string, base: string, keep: ReadonlySet<string>): string[] {
  const changed = gitOut('diff', '--name-only', base, '--', 'packs/base/hooks', `packs/${pack}/hooks`).out.split('\n').filter(Boolean);
  const untracked = gitOut('ls-files', '--others', '--exclude-standard', 'packs/base/hooks', `packs/${pack}/hooks`).out.split('\n').filter(Boolean);
  const done: string[] = [];
  for (const path of [...changed, ...untracked]) {
    const m = HOOK_FILE.exec(path);
    const rel = m?.[2];
    if (!rel || keep.has(rel)) continue;
    const old = gitOut('show', `${base}:${path}`);
    if (old.ok) put(join(hooks, rel), old.out);
    else rmSync(join(hooks, rel), { force: true });
    done.push(`${old.ok ? 'base' : 'removed'} ${path}`);
  }
  return done;
}

function main(argv: readonly string[]): number {
  const flag = (name: string): string | undefined => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
  const [pack, hook] = (flag('--hook') ?? '').split('/');
  const base = flag('--base') ?? 'origin/work/2.0.0-audit';
  const keep = new Set((flag('--keep') ?? '').split(',').filter(Boolean));
  if (!pack || !hook) { console.error('use: red-without-fix.mts --hook <pack>/<hook> [--base <ref>] [--keep lib/a.mts,lib/b.mts]'); return 2; }
  const hooks = sources(pack);
  // --fixed: the branch's code as it stands, nothing put back: the same selftest green with the fix
  const put_ = argv.includes('--fixed') ? [] : putBack(hooks, pack, base, keep);
  console.log(`red-without-fix: ${hook} at ${base}, ${put_.length} file(s) put back, kept new: ${[...keep].join(', ') || 'none'}`);
  for (const line of put_) console.log(`  ${line}`);
  if (!readdirSync(hooks).includes(`${hook}.mts`)) { console.error(`no ${hook}.mts in packs/base or packs/${pack}`); return 2; }
  const r = spawnSync(process.execPath, [join(hooks, `${hook}.mts`), '--selftest'], { encoding: 'utf8', env: process.env });
  process.stdout.write(r.stdout ?? '');
  process.stdout.write(r.stderr ?? '');
  // a selftest that crashed proves nothing: only one that ran and judged its rows says red or green
  const judged = /selftest: OK|selftest FAILED/.test(`${r.stdout ?? ''}${r.stderr ?? ''}`);
  console.log(judged ? `red-without-fix: the selftest exited ${r.status} (1 is the red this proves)`
    : `red-without-fix: the selftest CRASHED (exit ${r.status}): no row was judged, so this proves nothing; keep what it imports with --keep`);
  return judged ? 0 : 1;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
