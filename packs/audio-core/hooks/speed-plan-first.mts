// speed-plan-first: no engine source before the speed plan says what the machine has that a plug-in never plays (KWB-560).
//   PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): a write to engine source (the layout's audio, engines and dsp folders,
//   or its own `cpu.code`, read as cpu-gate reads them; any route, lib/writes.mts) is refused unless, in the file's own checkout,
//   docs/speed-plan.md (layout.json "speedPlan": { "file" }) is a table | part | on the machine | in the plug-in | why |, every row
//   naming its part, a fate (built, not built, value only, stub, on demand) and a why, no part twice.
//   A plan the same call writes counts as written. --selftest: proves it. A judge: it writes no file.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gateOf } from './lib/cpu-report.mts';
import { readText } from './lib/files.mts';
import { matchesAny } from './lib/glob.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { readLayout } from './lib/layout.mts';
import { checkoutRoot, claudeRoot, insideProject, relInCheckout } from './lib/project.mts';
import { PLAN_HEADER, planFaults } from './lib/speed-plan-judge.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, Layout } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { writesOf } from './lib/writes.mts';

export const DEFAULT_PLAN = 'docs/speed-plan.md';

/** layout.json "speedPlan": { "file" }, else the default. */
function planFileOf(layout: Layout): string {
  const own = layout['speedPlan'];
  const file = own !== null && typeof own === 'object' ? (own as Record<string, unknown>)['file'] : undefined;
  return typeof file === 'string' && file ? file : DEFAULT_PLAN;
}

export const hook: Hook = (event, ctx) => {
  const writes = writesOf(event, event.cwd ?? ctx.projectDir, ctx.env);
  const wrote = new Map(writes.map((w) => [w.path, w.op === 'delete' ? null : w.after] as const));
  const bad: string[] = [];
  const judged = new Set<string>();
  for (const w of writes) {
    if (w.op === 'delete' || !insideProject(ctx.projectDir, w.path, ctx.cwd)) continue;
    const layout = readLayout(claudeRoot(ctx.projectDir, w.path, ctx.cwd));
    const engine = gateOf(layout).code;
    if (!engine.length || !matchesAny(relInCheckout(ctx.projectDir, w.path, ctx.cwd), engine)) continue;
    const root = checkoutRoot(ctx.projectDir, w.path, ctx.cwd);
    const file = planFileOf(layout);
    if (judged.has(join(root, file))) continue;
    judged.add(join(root, file));
    const plan = wrote.has(join(root, file)) ? wrote.get(join(root, file)) ?? null : readText(join(root, file));
    const faults = plan === null ? [`${file} does not exist`] : planFaults(plan);
    if (faults.length) bad.push(`  ${relInCheckout(ctx.projectDir, w.path, ctx.cwd)} waits for ${file}:`, ...faults.map((f) => `    - ${f}`));
  }
  if (!bad.length) return pass;
  return refuse(
    `BLOCKED by speed-plan-first: engine source is written after the speed plan says what the machine has that a plug-in never plays.\n${bad.join('\n')}\n`
    + `Write the plan first (the plan-for-speed skill, step 1): ${PLAN_HEADER}, one row for every output, input, port, sensor, control, `
    + 'display, storage and background job, each with its fate (built, not built, value only, stub, on demand) and why. '
    + 'The rule build-only-what-the-plugin-plays lists the default fates (a headphone output: not built; a ribbon: value only).\n',
  );
};

/** A write is judged by its own checkout: main has no plan and refuses it; the worktree's plan lets the same write through. */
const PLAN = `${PLAN_HEADER}\n|---|---|---|---|\n| headphone output | stereo jack | not built | the host's output is the headphones |\n`;
export const worktreeCase: WorktreeCase = {
  files: { '{wt}/docs/speed-plan.md': PLAN },
  steps: [
    { label: 'the worktree holds a plan: engine source passes', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/src/audio/Voice.cpp', content: '// voice\n' } }, want: 0 },
    { label: 'main has no plan: the same source is refused there', event: { tool_name: 'Write', tool_input: { file_path: '{here}/src/audio/Voice.cpp', content: '// voice\n' } }, want: 2 },
  ],
};

// its selftest module loads only under --selftest, never on a real call
export async function selftest(): Promise<number> {
  return (await import('./lib/speed-plan-first-selftest.mts')).selftest(fileURLToPath(import.meta.url));
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'speed-plan-first', hook, selftest);
