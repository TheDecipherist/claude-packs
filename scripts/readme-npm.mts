#!/usr/bin/env node
// What npm shows of the README, checked before a publish and after it (KWB-527). The registry keeps at most 64 KB of a README
// (`npm view <pkg> readme` returned 65,537 characters for every version from 2.1.4 to 2.1.7, cut mid-sentence) and npmjs.com then shows
// none at all: "This package does not have a README". npm also resolves no relative path, so a relative link or image is dead there.
//   - before: the README is at most NPM_README_LIMIT bytes; every link and image is a whole URL or an anchor the README holds; every
//     link into this repository names a file the tree holds, and an anchor that file holds;
//   - after: what the registry serves for the version is the README, byte for byte.
// The release's verify step runs the first and its publish step the second (scripts/release-steps.mts); the repo's own hook
// publish-guard refuses a bare `npm publish`, `npm run release` or `npm run ship` while the first finds anything.
//   node scripts/readme-npm.mts [--root <dir>]        exit 1 with every problem, 0 when the README fits npm
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { isMain } from '../packs/base/hooks/lib/hook-log.mts';
import { BLOB } from './counts-book.mts';

/** The registry cuts a README at 65,536 characters; the limit keeps a margin under it. */
export const NPM_README_LIMIT = 60_000;
const RAW = 'https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/';

/** A heading's anchor as GitHub makes it. */
export const anchorOf = (title: string): string => title.trim().toLowerCase().replace(/[^\w\- ]/g, '').replace(/ /g, '-');

/** The anchors a markdown text holds: its headings outside code fences. */
export function anchorsIn(text: string): Set<string> {
  const found = new Set<string>();
  let fence = false;
  for (const line of text.split('\n')) {
    if (line.trimStart().startsWith('```')) fence = !fence;
    const m = fence ? null : /^#{1,6} (.+)$/.exec(line);
    if (m?.[1] !== undefined) found.add(anchorOf(m[1]));
  }
  return found;
}

/** Every link and image target of a markdown or HTML text, outside code fences. */
export function targetsIn(text: string): string[] {
  const out: string[] = [];
  let fence = false;
  for (const line of text.split('\n')) {
    if (line.trimStart().startsWith('```')) { fence = !fence; continue; }
    if (fence) continue;
    for (const m of line.matchAll(/!?\[[^\]]*\]\(([^)\s]+)\)/g)) out.push(m[1] ?? '');
    for (const m of line.matchAll(/\b(?:src|srcset|href)="([^"]+)"/g)) out.push(m[1] ?? '');
  }
  return out;
}

/** Why npm would not show this README whole and working; empty when it would. `fileText` reads a file of the tree by its path. */
export function readmeProblems(readme: string, fileText: (path: string) => string | null): string[] {
  const problems: string[] = [];
  const bytes = Buffer.byteLength(readme, 'utf8');
  if (bytes > NPM_README_LIMIT) problems.push(`README.md is ${bytes} bytes; npm keeps 65,536 and shows no README past it (the limit here is ${NPM_README_LIMIT}): move a section to a page under docs/`);
  const own = anchorsIn(readme);
  for (const target of new Set(targetsIn(readme))) {
    if (target.startsWith('#')) {
      if (!own.has(target.slice(1))) problems.push(`README.md links to ${target}, an anchor it does not hold`);
      continue;
    }
    if (/^mailto:/.test(target)) continue;
    if (!/^https?:\/\//.test(target)) { problems.push(`README.md links to ${target}, a relative path npm cannot resolve: write the whole URL`); continue; }
    const base = target.startsWith(BLOB) ? BLOB : target.startsWith(RAW) ? RAW : null;
    if (base === null) continue;
    const [path = '', anchor] = target.slice(base.length).split('#');
    const text = fileText(decodeURIComponent(path));
    if (text === null) problems.push(`README.md links to ${path}, which the tree does not hold`);
    else if (anchor !== undefined && anchor !== '' && !anchorsIn(text).has(anchor)) problems.push(`README.md links to ${path}#${anchor}, an anchor ${path} does not hold`);
  }
  return problems;
}

/** Why the README the registry serves is not this one; empty when it is. */
export function servedProblems(readme: string, served: string): string[] {
  if (served.trimEnd() === readme.trimEnd()) return []; // the registry and `npm view` each handle the last newline their own way
  return [`npm serves a README of ${served.length} characters, not the ${readme.length} of README.md${served.length >= 65_536 ? ' (cut at the registry\'s limit)' : ''}: the package page is wrong`];
}

/** The README of a checkout, checked against its own tree. */
export function checkRoot(root: string): string[] {
  const readme = readText(join(root, 'README.md'));
  if (readme === null) return ['no README.md: npm would show the package with none'];
  return readmeProblems(readme, (path) => readText(join(root, path)));
}

if (isMain(import.meta.url)) {
  const at = process.argv.indexOf('--root');
  const root = at === -1 ? fileURLToPath(new URL('..', import.meta.url)) : (process.argv[at + 1] ?? '.');
  const problems = checkRoot(root);
  if (problems.length > 0) { console.error(`the README would not show on npm (${problems.length}):\n${problems.map((p) => `  - ${p}`).join('\n')}`); process.exit(1); }
  console.log(`README.md fits npm: ${Buffer.byteLength(readText(join(root, 'README.md')) ?? '', 'utf8')} bytes of ${NPM_README_LIMIT}, every link whole and found`);
}
