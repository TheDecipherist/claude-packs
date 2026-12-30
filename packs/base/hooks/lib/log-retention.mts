// A project's rotated logs (KWB-606: 817 files of about 1 MB in one project). One stays plain for 14 days, then moves to
// .claude/logs/archive/<year>-<month>/<name>.gz: a gzip per file, so a reader streams one without the others and no archive is
// ever rewritten. The plain copy goes only once the archive holds it byte for byte. The kit deletes no log, archived or not: a
// build is traced through them, so deleting is a person's act. Rotation moves a few at a time, `clean --apply` all of them.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

// loaded at the first archive: every hook imports the rotation, and zlib in each worker put the warm pool over its 130 MB
let loaded: typeof import('node:zlib') | undefined;
const zlib = (): typeof import('node:zlib') => (loaded ??= createRequire(import.meta.url)('node:zlib') as typeof import('node:zlib'));

export const PLAIN_DAYS = 14;
const ARCHIVE = 'archive';
const ROTATED = /^.+?-(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)(?:-\d+)?\.(?:jsonl|log)$/;

const list = (dir: string): string[] => { try { return readdirSync(dir).sort(); } catch { return []; } };

/** A log's text, archived or not; '' when it cannot be read. */
export function readLogText(file: string): string {
  try { return (file.endsWith('.gz') ? zlib().gunzipSync(readFileSync(file)) : readFileSync(file)).toString('utf8'); } catch { return ''; }
}

/** Every file of a logs folder whose log name (without .gz) passes `wanted`, the archived months first, each oldest first. */
export function logFiles(dir: string, wanted: (name: string) => boolean): string[] {
  const folders = [...list(join(dir, ARCHIVE)).map((month) => join(dir, ARCHIVE, month)), dir];
  return folders.flatMap((f) => list(f).filter((n) => wanted(n.replace(/\.gz$/, ''))).map((n) => join(f, n)));
}

/** What a logs folder holds and what archiving did: `freed` is what the archived files gave back, `bytes` what is left. */
export interface Archived { archived: number; freed: number; bytes: number }

// One file into its month: written (never over another), read back, compared, and only then is the plain copy removed.
function move(dir: string, name: string, month: string, apply: boolean): number | null {
  const file = join(dir, name);
  const whole = readFileSync(file);
  const small = zlib().gzipSync(whole);
  if (!apply) return whole.length - small.length;
  const to = join(dir, ARCHIVE, month, `${name}.gz`);
  mkdirSync(join(dir, ARCHIVE, month), { recursive: true });
  if (!existsSync(to)) {
    const { atime, mtime } = statSync(file);
    writeFileSync(to, small, { flag: 'wx' });
    utimesSync(to, atime, mtime);   // the age a person prunes by is the log's, not the archive's
  }
  if (!zlib().gunzipSync(readFileSync(to)).equals(whole)) return null;
  unlinkSync(file);
  return whole.length - statSync(to).size;
}

/** Moves the rotated logs older than 14 days into the archive. `apply: false` only counts; `limit` bounds one call. */
export function archiveLogs(dir: string, { apply = true, now = Date.now(), limit = Infinity } = {}): Archived {
  const done: Archived = { archived: 0, freed: 0, bytes: 0 };
  for (const name of list(dir)) {
    try {
      done.bytes += statSync(join(dir, name)).isFile() ? statSync(join(dir, name)).size : 0;
      const [, y, mo, d, h, mi, s] = ROTATED.exec(name) ?? [];
      if (!y || done.archived >= limit) continue;
      if (now - Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)) <= PLAIN_DAYS * 86_400_000) continue;
      const freed = move(dir, name, `${y}-${mo}`, apply);
      if (freed === null) continue;
      done.archived += 1;
      done.freed += freed;
      if (apply) done.bytes -= freed;
    } catch { /* another process has the file: it is that one's work now */ }
  }
  return done;
}
