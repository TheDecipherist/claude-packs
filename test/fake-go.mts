// A Go release no test downloads (KWB-487): a go.dev list and a real .tar.gz holding go/bin/go, a shell script that answers
// `go env GOVERSION` with its version and `go build -o FILE .` by writing FILE (or fails it, to plant a toolchain that does not
// work). The fetcher hands out those bytes and counts what was asked of it.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Fetcher } from '../lib/go-install.mts';
import { put, scratchDir } from '../packs/base/hooks/lib/files.mts';

const goArch = process.arch === 'x64' ? 'amd64' : process.arch;

/** The script a fake go is: its version, and whether `go build` works. */
export const fakeGoScript = (version: string, builds = true): string =>
  '#!/bin/sh\n' +
  `if [ "$1" = env ] && [ "$2" = GOVERSION ]; then echo ${version}; exit 0; fi\n` +
  `if [ "$1" = build ]; then ${builds ? ': > "$3"; exit 0' : 'echo "cannot build" >&2; exit 1'}; fi\n` +
  'exit 1\n';

/** A runnable fake go at `file`. */
export function plantGo(file: string, version: string, builds = true): void {
  put(file, fakeGoScript(version, builds));
  chmodSync(file, 0o755);
}

export interface FakeRelease { fetcher: Fetcher; asked: string[]; filename: string }

/** go.dev as a test sees it: one stable release of `version` for this machine, its archive, and its SHA-256 (or a wrong one). */
export function fakeRelease(version: string, { builds = true, wrongSum = false } = {}): FakeRelease {
  const stage = scratchDir('fake-go-');
  plantGo(join(stage, 'go/bin/go'), version, builds);
  const filename = `${version}.${process.platform}-${goArch}.tar.gz`;
  const tar = spawnSync('tar', ['-czf', filename, 'go'], { cwd: stage });
  if (tar.status !== 0) throw new Error(`tar failed: ${String(tar.stderr)}`);
  const bytes = readFileSync(join(stage, filename));
  const sha256 = wrongSum ? '0'.repeat(64) : createHash('sha256').update(bytes).digest('hex');
  const list = [
    { version: 'go9.9rc1', stable: false, files: [{ os: process.platform, arch: goArch, kind: 'archive', filename: 'rc.tar.gz', sha256: 'x' }] },
    { version, stable: true, files: [{ os: 'windows', arch: goArch, kind: 'archive', filename: 'win.zip', sha256: 'x' },
      { os: process.platform, arch: goArch, kind: 'archive', filename, sha256 }] },
  ];
  const asked: string[] = [];
  const fetcher: Fetcher = {
    json: (url) => { asked.push(url); return Promise.resolve(list); },
    bytes: (url) => { asked.push(url); return Promise.resolve(new Uint8Array(bytes)); },
  };
  return { fetcher, asked, filename };
}
