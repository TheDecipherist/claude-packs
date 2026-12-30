// A node:test reporter that writes what a gate needs to run a red file again (KWB-596), one JSON line each: every failed test with
// the file it is written in, every test file's own summary, and the run's. A test declared in a helper carries the helper's path, so
// only the file's summary says which test file ran it (scripts/failed-files.mts maps them).
import type { TestEvent } from 'node:test/reporters';

/** One line the reporter writes. */
export type FailLine =
  | { kind: 'fail'; file: string }
  | { kind: 'file'; file: string; success: boolean; failed: number }
  | { kind: 'end' };

interface Summary { file?: string; entryFile?: string; success: boolean; counts: { failed: number; cancelled: number } }

export default async function* report(source: AsyncIterable<TestEvent>): AsyncGenerator<string> {
  const line = (value: FailLine): string => `${JSON.stringify(value)}\n`;
  for await (const event of source) {
    if (event.type === 'test:fail' && event.data.details.type !== 'suite') yield line({ kind: 'fail', file: event.data.file ?? '' });
    if (event.type !== 'test:summary') continue;
    const s = event.data as unknown as Summary;
    const file = s.entryFile ?? s.file;
    yield line(file === undefined ? { kind: 'end' } : { kind: 'file', file, success: s.success, failed: s.counts.failed + s.counts.cancelled });
  }
}
