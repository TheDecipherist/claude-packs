#!/usr/bin/env node
// Empties a scratch folder, so an agent never writes `cd x && rm -f out/scratch/y/*` (Claude Code cannot follow the cd and stops
// to ask the user "Dangerous rm operation"; the shell-traps hook refuses that shape, KWB-453).
//   node .claude/tools/clear-scratch.mjs <dir>
// It empties <dir> only when <dir> resolves (links followed) to the project's scratch folder (layout `scratch`, else out/scratch)
// or a folder inside it. Anything else is refused with why: the project root, a folder outside the scratch folder, a link that
// leads out. What is inside is removed as it lies: a link is removed as a link and never followed. Exit 0 emptied, 1 refused.
import { existsSync, lstatSync, readdirSync, realpathSync, rmSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { contextOf, isMain } from '../hooks/lib/hook-log.mjs';
import { readLayout, scratchFolder } from '../hooks/lib/layout.mjs';
import { checkoutRoot } from '../hooks/lib/project.mjs';
import { reaches, recordingsOf } from '../hooks/lib/recordings.mjs';
const within = (base, path) => {
    const rel = relative(base, path);
    return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};
/** Empties `dir` (measured from `cwd`) in the project at `root`; its lines go to `say`. Returns the exit code. */
export function clearScratch(root, dir, cwd, say) {
    const scratchRel = scratchFolder(readLayout(root));
    const scratch = join(root, scratchRel);
    if (!dir) {
        say('clear-scratch: usage: node .claude/tools/clear-scratch.mjs <dir>');
        return 1;
    }
    const asked = resolve(cwd, dir);
    if (!existsSync(asked)) {
        say(`clear-scratch: ${asked} does not exist: nothing to clear`);
        return 1;
    }
    if (!existsSync(scratch)) {
        say(`clear-scratch: the project has no scratch folder (${scratchRel}): refused`);
        return 1;
    }
    const target = realpathSync(asked);
    const base = realpathSync(scratch);
    if (!statSync(target).isDirectory()) {
        say(`clear-scratch: ${asked} is not a folder: refused`);
        return 1;
    }
    if (!within(base, target)) {
        const link = asked !== target ? ` (it leads to ${target})` : '';
        say(`clear-scratch: ${asked}${link} is outside the scratch folder ${base}: refused, nothing removed`);
        return 1;
    }
    if (reaches(target, recordingsOf(root, process.env['HOME']))) {
        say(`clear-scratch: ${target} holds the recordings (layout.json "recordings"): refused, nothing removed`);
        return 1;
    }
    let removed = 0;
    for (const name of readdirSync(target)) {
        const path = join(target, name);
        // lstat, and rmSync of a link removes the link: a link inside is never followed
        lstatSync(path);
        rmSync(path, { recursive: true, force: true });
        removed += 1;
    }
    say(`clear-scratch: emptied ${target} (${removed} entr${removed === 1 ? 'y' : 'ies'})`);
    return 0;
}
if (isMain(import.meta.url)) {
    const ctx = contextOf();
    const root = checkoutRoot(ctx.projectDir, join(ctx.cwd, 'x'), ctx.cwd);
    const dir = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '';
    process.exitCode = clearScratch(root, dir, ctx.cwd, (l) => process.stdout.write(`${l}\n`));
}
