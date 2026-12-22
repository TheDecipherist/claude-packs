// Go for a machine that lacks it or has an older one (KWB-487): go.dev's latest stable release for this OS and processor, its
// SHA-256 checked against go.dev's own list, unpacked into ~/.local/go with no sudo, the same on macOS and Linux. A Go the machine
// already has at that version is used as it is; an older one elsewhere (Homebrew's, a package manager's) stays where it is and the
// kit's goes beside it, first on PATH (lib/shell-profile.mts). The version is looked up at every install, never written here.
//   pickRelease(list)        the first stable release go.dev lists, with this machine's archive
//   goVersionOf(file, env)   what a go program says it is (go1.27.5), or null when it does not run
//   installGo(options)       downloads, checks and unpacks it, or keeps the one there; says which
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { asRecord } from '../packs/base/hooks/lib/json.mts';
import { goFound, KIT_GO_DIR } from '../packs/base/hooks/lib/machine.mts';
import type { Env, Logger } from '../packs/base/hooks/lib/types.d.mts';

export const RELEASES = 'https://go.dev/dl/?mode=json';
const DOWNLOADS = 'https://go.dev/dl/';
const SECONDS = 30;

export interface GoArchive { version: string; filename: string; sha256: string }
/** How go.dev is read: the web, or a test's own answers. */
export interface Fetcher { json: (url: string) => Promise<unknown>; bytes: (url: string) => Promise<Uint8Array> }

async function get(url: string): Promise<Response> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} answered HTTP ${r.status}`);
  return r;
}
export const webFetcher: Fetcher = {
  json: async (url) => (await get(url)).json(),
  bytes: async (url) => new Uint8Array(await (await get(url)).arrayBuffer()),
};

const goArch = (arch: string): string => (arch === 'x64' ? 'amd64' : arch);

/** go.dev's newest stable release and its archive for this platform; it throws when go.dev lists none. */
export function pickRelease(list: unknown, platform: string = process.platform, arch: string = process.arch): GoArchive {
  for (const release of Array.isArray(list) ? list : []) {
    const r = asRecord(release);
    if (r?.['stable'] !== true || !Array.isArray(r['files'])) continue;
    const file = r['files'].map(asRecord).find((f) => f?.['os'] === platform && f['arch'] === goArch(arch) && f['kind'] === 'archive');
    if (file) return { version: String(r['version']), filename: String(file['filename']), sha256: String(file['sha256']) };
  }
  throw new Error(`go.dev lists no stable Go archive for ${platform}-${goArch(arch)}`);
}

/** The version a go program is itself (GOTOOLCHAIN=local: never one it would fetch), or null when it does not run. */
export function goVersionOf(file: string, env: Env): string | null {
  const r = spawnSync(file, ['env', 'GOVERSION'], { encoding: 'utf8', env: { ...env, GOTOOLCHAIN: 'local' }, timeout: SECONDS * 1000 });
  return r.status === 0 ? r.stdout.trim() || null : null;
}

export interface GoInstalled { kind: 'had' | 'installed'; version: string; goroot: string }
export interface GoInstallOptions { env?: Env; log?: Logger; fetcher?: Fetcher; platform?: string; arch?: string }

/** Unpacks the checked archive beside ~/.local/go and swaps it in by rename, so a failure leaves the Go that was there. */
function unpack(bytes: Uint8Array, archive: GoArchive, goroot: string, env: Env): string {
  const stage = `${goroot}.new-${process.pid}`;
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(stage, { recursive: true });
  try {
    writeFileSync(join(stage, archive.filename), bytes);
    const untar = spawnSync('tar', ['-xzf', archive.filename], { cwd: stage, encoding: 'utf8' });
    if (untar.status !== 0) throw new Error(`tar could not unpack ${archive.filename}: ${(untar.stderr || untar.error?.message || '').trim()}`);
    const version = goVersionOf(join(stage, 'go', 'bin', 'go'), env);
    if (version !== archive.version) throw new Error(`the unpacked go says ${version ?? 'nothing'}, not ${archive.version}`);
    const old = `${goroot}.old-${process.pid}`;
    if (existsSync(goroot)) renameSync(goroot, old);
    renameSync(join(stage, 'go'), goroot);
    rmSync(old, { recursive: true, force: true });
    return version;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

/** Go at go.dev's latest stable, or the reason it could not be (thrown): kept when the machine has it, else put in ~/.local/go. */
export async function installGo({ env = process.env, log = console.log, fetcher = webFetcher, platform, arch }: GoInstallOptions = {}): Promise<GoInstalled> {
  const latest = pickRelease(await fetcher.json(RELEASES), platform, arch);
  const goroot = join(env['HOME'] || homedir(), KIT_GO_DIR);
  const found = goFound(env);
  const had = found === null ? null : goVersionOf(found.file, env);
  // the latest is kept where it is: the go PATH finds, or the kit's own when an older one comes first on this session's PATH
  const current = [found?.file, join(goroot, 'bin', 'go')].find((f) => f !== undefined && existsSync(f) && goVersionOf(f, env) === latest.version);
  if (current !== undefined) {
    log(`  Go: ${latest.version} at ${current}, the latest stable`);
    return { kind: 'had', version: latest.version, goroot: dirname(dirname(current)) };
  }
  log(`  Go: ${found === null ? 'none on this machine' : `${had ?? 'a go that does not run'} at ${found.file}`}; installing ${latest.version} from go.dev`);
  const bytes = await fetcher.bytes(DOWNLOADS + latest.filename);
  const sum = createHash('sha256').update(bytes).digest('hex');
  if (sum !== latest.sha256) throw new Error(`Go: ${latest.filename} has SHA-256 ${sum}, go.dev lists ${latest.sha256}; nothing installed`);
  mkdirSync(dirname(goroot), { recursive: true });
  const version = unpack(bytes, latest, goroot, env);
  log(`  Go: ${version} installed in ${goroot}`);
  return { kind: 'installed', version, goroot };
}
