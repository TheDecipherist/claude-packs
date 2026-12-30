// build-census: what a checkout's build output is made of (KWB-590: one build folder held 432 targets and 65 GB, its test programs
// each about 1.1 GB of the same editor objects, and nothing showed it). Read by `kit.mjs clean` and the disk watch.
//   buildFolders(checkout)   the outermost build folders under its out/ and build/
//   census(folder)           each CMake target's size, and the objects more than one target compiles
//   causeLines(folder)       that, in words: the five largest targets and what is compiled again and again
//   BUILD_RECORD             where an install keeps the build measures and their targets
// A source in more than MANY_TARGETS targets is the fault of KWB-591: test plants compiling the whole app again.
import { lstatSync, readdirSync } from 'node:fs';
import { basename, dirname, join, posix, relative } from 'node:path';
import { buildTrees, builtFolders } from './built.mts';
import { gigabytes } from './disk.mts';

export function buildFolders(checkout: string): string[] {
  const all = [...new Set([...builtFolders(checkout), ...buildTrees(checkout)])].sort();
  return all.filter((dir) => !all.some((other) => other !== dir && dir.startsWith(`${other}/`)));
}

export interface Target { name: string; bytes: number }
/** The product, one shared library and a few plants of one file may compile a source; past this it is compiled for target after target. */
export const MANY_TARGETS = 8;
export const BUILD_RECORD = '.claude/skills/build-preflight/build-speed-and-size.md';
interface Compiled { object: string; targets: number }
export interface Census {
  targets: number; largest: Target[]; shared: number; extraBytes: number; most: Compiled | null;
  /** The sources compiled by more than MANY_TARGETS targets: how many, and the one compiled most. */
  many: (Compiled & { sources: number }) | null;
}

const entries = (dir: string) => { try { return readdirSync(dir, { withFileTypes: true }); } catch { return []; } };
const onDisk = (path: string): number => { try { return lstatSync(path).blocks * 512; } catch { return 0; } };

/** Every `CMakeFiles/<target>.dir` of a build folder. Links are not followed. */
function targetDirs(folder: string, depth = 0): string[] {
  return entries(folder).filter((e) => e.isDirectory()).flatMap((e) => {
    const at = join(folder, e.name);
    if (e.name.endsWith('.dir') && basename(folder) === 'CMakeFiles') return [at];
    return depth < 12 ? targetDirs(at, depth + 1) : [];
  });
}

export function census(folder: string): Census {
  const objects = new Map<string, { targets: number; bytes: number; first: number }>();
  const sizes = targetDirs(folder).map((dir) => {
    let bytes = 0;
    // CMake puts an object at its source's path from the folder that declares the target, `..` written `__`
    const declared = relative(folder, dirname(dirname(dir)));
    const source = (inTarget: string): string => posix.join(declared, ...inTarget.split('/').map((part) => (part === '__' ? '..' : part)));
    const walk = (at: string): void => {
      for (const e of entries(at)) {
        const path = join(at, e.name);
        if (e.isDirectory()) { walk(path); continue; }
        const size = onDisk(path);
        bytes += size;
        if (!/\.(o|obj)$/.test(e.name)) continue;
        const key = source(path.slice(dir.length + 1));
        const seen = objects.get(key);
        if (seen) { seen.targets += 1; seen.bytes += size; } else objects.set(key, { targets: 1, bytes: size, first: size });
      }
    };
    walk(dir);
    return { name: basename(dir).slice(0, -'.dir'.length), bytes };
  });
  const again = [...objects].filter(([, o]) => o.targets > 1).sort((a, b) => b[1].bytes - a[1].bytes);
  const top = again[0];
  const over = again.filter(([, o]) => o.targets > MANY_TARGETS).sort((a, b) => b[1].targets - a[1].targets);
  const worst = over[0];
  return {
    many: worst ? { sources: over.length, object: worst[0], targets: worst[1].targets } : null,
    targets: sizes.length, largest: sizes.sort((a, b) => b.bytes - a.bytes).slice(0, 5), shared: again.length,
    extraBytes: again.reduce((sum, [, o]) => sum + o.bytes - o.first, 0), most: top ? { object: top[0], targets: top[1].targets } : null,
  };
}

export function causeLines(folder: string): string[] {
  const c = census(folder);
  if (!c.targets) return [];
  const lines = [`${c.targets} CMake targets; the five largest: ${c.largest.map((t) => `${t.name} (${gigabytes(t.bytes)})`).join(', ')}`];
  if (c.many) {
    lines.push(`${c.many.sources} source(s) are compiled by more than ${MANY_TARGETS} targets (${basename(c.many.object)} in ${c.many.targets}), ` +
      `${gigabytes(c.extraBytes)} beyond one copy of each: a test plant compiles only the file its fault lives in and links the rest from one ` +
      'shared OBJECT library (rule cpp-a-plant-compiles-only-its-file)', `the build measures, their targets and how to take them: ${BUILD_RECORD}`);
  } else if (c.most) {
    lines.push(`likely cause: ${c.shared} object file(s) are compiled by more than one target, ${gigabytes(c.extraBytes)} beyond one copy of each ` +
      `(the largest of them, ${basename(c.most.object)}, in ${c.most.targets} targets): build those sources once, as a library the targets link`);
  }
  return lines;
}
