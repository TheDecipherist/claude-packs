// PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash, and Agent|Task): an emulator or interpreter (a CPU or DSP core) is written once, in the
// reference library's toolchain/emulators/, never in a project's tools/ or tests/ (rule house-tools-live-in-the-library; vsynthgt KF-1704: the
// WSP machine, seven Python files, grew round by round in a project, and no check read an emulator). Judged:
//   - what a write leaves in a project's tools/, tests/, scripts/ or bench/: a file with a run loop over a program's instruction words, a
//     dispatch on an opcode and machine state is refused, new or extended (lib/emulator-shape.mts says how it is read; KWB-474);
//   - an agent's brief that asks for an interpreter or emulator to be built or extended under a project path (KWB-475).
// A rig that imports a library emulator and drives it, a MIDI parser, a DSP loop and a state machine pass. layout.json
// guards.emulator.allow (globs) names a file that is not one. `--selftest` proves it.
// On the hook contract (typescript order W4): a judge; nothing is written.
import { fileURLToPath } from 'node:url';
import { briefRefusal, emulatorBrief, emulatorRefusal, emulatorShape, inProjectTools } from './lib/emulator-shape.mts';
import * as sample from './lib/emulator-samples.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { matchesAny } from './lib/glob.mts';
import { toJson } from './lib/json.mts';
import { readLayout } from './lib/layout.mts';
import { claudeRoot } from './lib/project.mts';
import { runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { judgeVerdict } from './lib/writes.mts';

/** guards.emulator.allow from a layout: the globs of files that are not emulators. */
function allowed(guards: Readonly<Record<string, unknown>> | undefined): string[] {
  const emulator = guards?.['emulator'];
  const allow = typeof emulator === 'object' && emulator !== null ? (emulator as Record<string, unknown>)['allow'] : undefined;
  return Array.isArray(allow) ? allow.filter((g): g is string => typeof g === 'string') : [];
}

export const hook: Hook = (event, ctx) => {
  if (event.tool_name === 'Agent' || event.tool_name === 'Task') {
    const said = emulatorBrief(String(event.tool_input?.prompt ?? ''));
    return said ? refuse(`BLOCKED by emulator-in-the-library: ${briefRefusal(said)}`) : pass;
  }
  return judgeVerdict(event, {
    name: 'emulator-in-the-library',
    write: (w, rel) => {
      if (w.after === null || !inProjectTools(rel)) return null;
      if (matchesAny(rel, allowed(readLayout(claudeRoot(ctx.projectDir, w.path, ctx.cwd)).guards))) return null;
      const parts = emulatorShape(rel, w.after);
      return parts ? emulatorRefusal(rel, parts) : null;
    },
  }, ctx);
};

/** The worktree's layout allows this file; main's does not: the same write passes in the worktree and is refused in main. */
export const worktreeCase: WorktreeCase = {
  files: { '{wt}/.claude/layout.json': JSON.stringify({ guards: { emulator: { allow: ['tools/core.py'] } } }) },
  steps: [
    { label: 'a file the worktree allows', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/tools/core.py', content: sample.WSP_MACHINE }, cwd: '{wt}' }, want: 0 },
    { label: 'the same file where main allows none', event: { tool_name: 'Write', tool_input: { file_path: '{here}/tools/core.py', content: sample.WSP_MACHINE }, cwd: '{here}' }, want: 2 },
  ],
};

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const dir = scratchProject({ '.claude/layout.json': toJson({ folders: {}, concepts: {}, guards: { emulator: { allow: ['tools/wsp_probe.py'] } } }) });
  const before = snapshot(dir);   // the project as the judge finds it: the rows below must leave it as it is
  const file = (rel: string, text: string): number | null => runHook(hookFile, dir, writeOf(`${dir}/${rel}`, text)).status;
  const brief = (prompt: string): number | null => runHook(hookFile, dir, { tool_name: 'Agent', tool_input: { description: 'round', prompt } }).status;
  return verdicts('emulator-in-the-library', [
    ['KWB-474: the WSP machine\'s shape in tools/', file('tools/gt_wsp_machine.py', sample.WSP_MACHINE), 2],
    ['KWB-474: the house SH-4 interpreter\'s shape in tests/', file('tests/sh4_core.py', sample.SH4_INTERPRETER), 2],
    ['KWB-474: a C++ core in tools/', file('tools/core/cpu.cpp', sample.CPP_CORE), 2],
    ['the same core in the library\'s own emulators folder', file('toolchain/emulators/wsp/machine.py', sample.WSP_MACHINE), 0],
    ['a core outside tools and tests (the project\'s source is other laws\')', file('src/engines/core.py', sample.WSP_MACHINE), 0],
    ['a file layout.json guards.emulator.allow names', file('tools/wsp_probe.py', sample.WSP_MACHINE), 0],
    ['a rig that imports a library emulator and drives it', file('tools/sh4_rig.py', sample.LIBRARY_RIG), 0],
    ['a MIDI parser\'s switch on status bytes', file('tools/midi_parser.cpp', sample.MIDI_PARSER), 0],
    ['a DSP block\'s per-sample loop', file('tests/comb.cpp', sample.COMB_BLOCK), 0],
    ['a UI state machine', file('tools/ui_state.mjs', sample.UI_STATE), 0],
    ['KWB-475: a brief to extend the WSP machine in tools/', brief(sample.BRIEF_RED), 2],
    ['KWB-475: a brief to write an SH-4 interpreter under tools/', brief(sample.BRIEF_RED_2), 2],
    ['KWB-475: a brief that puts the core in the library', brief(sample.BRIEF_LIBRARY), 0],
    ['KWB-475: a brief for a rig that drives a library emulator', brief(sample.BRIEF_RIG), 0],
    ['KWB-697: a brief that builds the core through a tool invoked by its path', brief(sample.BRIEF_BUILDQ), 0],
    ['an unrelated brief that names tools/', brief(sample.BRIEF_PLAIN), 0],
    ['a judge writes no file (the write trap)', writtenSince(dir, before).join(','), ''],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'emulator-in-the-library', hook, selftest);
