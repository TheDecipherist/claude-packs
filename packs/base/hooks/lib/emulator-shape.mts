// emulator-shape: what a CPU or signal-processor core looks like in source, and what a brief for one says (KWB-474, KWB-475; vsynthgt KF-1704).
// The rule house-tools-live-in-the-library says an emulator is written once, in the reference library's toolchain/emulators/, never in
// one project. The `disassembler-in-the-library` check reads the word "disassembler" in a comment, so the WSP machine (seven Python
// files in a project's tools/, grown round by round) was never refused. An emulator is recognised by its three parts together, on code
// with comments and strings blanked:
//   a run: a loop over a program's decoded instruction or step words (`for k, st in enumerate(prog)`, `while pc < n`), or a step function;
//   a dispatch on an opcode or a field of the word: a switch or match on it, a table indexed by it (`OPS[op]`, `ops.get(st.word)`),
//     an if-chain of three or more tests of it, or two shifted-and-masked fields;
//   machine state: two of registers, accumulator, program counter, flags, cycle count, memory.
// Any one or two of them is ordinary code: a MIDI parser switches on status bytes with no program to run, a filter block loops over
// samples, a UI state machine switches on its state, and a project's rig that imports a library emulator drives it (`cpu.step()`) with
// no dispatch of its own.
//   emulatorShape(rel, text) -> null | the parts found          inProjectTools(rel) -> whether the path is a project's own tools or tests
//   emulatorBrief(prompt) -> null | the sentence that asks for one under a project path
import { extname } from 'node:path';
import { languageOf } from './languages.mts';

const LIBRARY = '~/projects/reference-library/toolchain/emulators/<FAMILY>/';

const PROGRAM = '(?:prog|program|programs|instrs?|instructions?|insns?|opcodes?|microcode|ucode|band)';
const RUN_LOOP = new RegExp(`\\b(?:for|foreach)\\b[^\\n]*\\b${PROGRAM}\\b|\\bwhile\\b[^\\n]*\\b(?:${PROGRAM}|(?:self\\.|this\\.|cpu\\.|m\\.)?(?:pc|ip|program_counter))\\b`);
// a loop that counts instructions and fetches at the pc in its body (`while count < limit: op = cache_get(pc) or compile(pc)`)
const FETCH_LOOP = /\bwhile\b[^\n]*\n(?:[^\n]*\n){0,3}?[^\n]*\b(?:fetch\w*|(?:get|read)_?(?:op|insn|instr|word))\b[^\n]*\bpc\b|\bwhile\b[^\n]*\n(?:[^\n]*\n){0,3}?[^\n]*\w*(?:cache_get|fetch)\w*\s*\(\s*(?:\w+\.)?pc\b/;
const RUN_FUNCTION = /\b(?:def|function|void|bool|int|auto)\s+(?:\w+::)?(?:step|one_step|single_step|run_program|execute|exec_insn|exec_instruction|fetch_decode|run_cpu|run_machine)\s*\(/;
const OPCODE_WORD = '(?:op|opc|opcode|insn|instr|inst|ctrl|cw)\\w*|\\w*\\.(?:word|op|opcode|insn)\\b|word';
const DISPATCH_SWITCH = new RegExp(`(?:switch\\s*\\(|\\bmatch\\s+)[^\\n)]*\\b(?:${OPCODE_WORD})`);
const DISPATCH_TABLE = /\b(?:OPS|OPCODES|OPCODE_TABLE|HANDLERS|DISPATCH|optable)\[|\b(?:ops|handlers|dispatch|table)(?:\[|\.get\()\s*(?:\w+\.)*(?:word|op|opcode|opc|insn|instr|key)\b/;
const DISPATCH_TEST = /\b(?:if|elif|else if)\b[^\n]*\b(?:opcode|opc|insn|instr|inst|word)\s*(?:==|===|in\b)/g;
const FIELD = new RegExp(`\\(\\s*(?:\\w+\\.)?\\w*(?:op|insn|instr|inst|word)\\w*\\s*>>\\s*\\d+\\s*\\)\\s*&\\s*0x[0-9a-f]+`, 'gi');
const STATE = ['regs|registers?|reg_file', 'acc|accumulator', 'pc|ip|program_counter', 'flags?|carry', 'cycles?', 'mem|memory|ram', 'stack'];

/** The parts of an emulator that a file's code shows; null unless all three are there. */
export function emulatorShape(rel: string, text: string): string[] | null {
  const lang = languageOf(extname(rel).toLowerCase());
  if (!lang || !['python', 'js', 'c'].includes(lang.name)) return null;
  const code = lang.blank(text);
  const run = RUN_LOOP.test(code) || FETCH_LOOP.test(code) ? 'a run loop over a program' : RUN_FUNCTION.test(code) ? 'a step or execute function' : null;
  const dispatch = DISPATCH_SWITCH.test(code) ? 'a switch on an opcode' : DISPATCH_TABLE.test(code) ? 'a table indexed by an opcode'
    : (code.match(DISPATCH_TEST)?.length ?? 0) >= 4 ? 'an if-chain on an opcode' : (code.match(FIELD)?.length ?? 0) >= 2 ? 'opcode fields shifted and masked' : null;
  const state = STATE.filter((s) => new RegExp(`\\b(?:${s})\\b`).test(code));
  if (!run || !dispatch || state.length < 2) return null;
  return [run, dispatch, `machine state (${state.map((s) => s.split('|')[0]).join(', ')})`];
}

const SKIP = /(^|\/)(node_modules|build|out|dist|target|third[_-]party|vendor|\.claude|\.next)\//;
const OWN = /(^|\/)(tools|tests?|scripts|bench)\//;

/** A project's own tools or tests: where a written emulator is refused. The library's own emulators folder is where it belongs. */
export const inProjectTools = (rel: string): boolean => OWN.test(rel) && !SKIP.test(rel) && !/(^|\/)toolchain\/emulators\//.test(rel);

/** What the refusal says. */
export function emulatorRefusal(rel: string, parts: readonly string[]): string {
  return `${rel} is an emulator or interpreter (${parts.join('; ')}), written inside the project. Rule house-tools-live-in-the-library: ` +
    `a CPU or signal-processor core is written once, in the reference library at ${LIBRARY} (a README whose first line names its families; ` +
    '`claude-packs toolchain` and the re-toolchain skill list what is there). Keep in the project only the machine\'s own memory map, ' +
    'peripherals and the rig that imports the library\'s core and drives it. A file that is not an emulator is named in layout.json ' +
    'guards.emulator.allow (a glob).\n';
}

const BUILD = '(?:writ(?:e|ing)|build(?:ing)?|creat(?:e|ing)|implement(?:ing)?|extend(?:ing)?|grow(?:ing)?|add(?:ing)?\\s+(?:to|a|an)|port(?:ing)?|develop(?:ing)?|continu(?:e|ing)|refin(?:e|ing)|new)';
const THING = '(?:interpreter|emulator|simulator|cpu core|processor core|virtual machine|\\w*machine|\\w+ core)';
const PROJECT_PATH = /(?:^|[\s`'"(])(?:\.\/)?(?:[\w.-]+\/)*(?:tools|tests?|scripts|bench)\/[\w./*-]*/;
const DRIVES = /\b(?:rig|harness|drives?|driving|imports?)\b/i;
const IN_LIBRARY = /toolchain\/emulators|reference[- ]library/i;

// a tool run by its path, and the kit's own folder, are never where a core is written (KWB-697)
const INVOKED = /(?:\b(?:node|python3?|bash|sh|npx)\s+(?:-\S+\s+)*["']?|(?<![\w./-])(?:\.\/)?\.claude\/)[\w./~-]+/g;

/** A BUILD word touching a `/` is a path segment (`.../build (it runs ...)`), never the verb (KWB-501).
 *  The sentence of a brief that asks for an interpreter or emulator to be built or extended under a project path, else null. A sentence that names the
 *  library's toolchain/emulators/ or says a rig drives one is the right plan. */
export function emulatorBrief(prompt: string): string | null {
  for (const raw of prompt.split(/(?<=[.!?:])\s+|\n+/)) {
    const sentence = raw.trim();
    if (!new RegExp(`(?<!/)\\b${BUILD}\\b(?!/)[^.\\n]{0,60}\\b${THING}\\b`, 'i').test(sentence) || !PROJECT_PATH.test(sentence.replace(INVOKED, ' '))) continue;
    if (IN_LIBRARY.test(sentence) || DRIVES.test(sentence)) continue;
    return sentence.slice(0, 160);
  }
  return null;
}

/** What the refusal of a brief says. */
export const briefRefusal = (sentence: string): string =>
  `this brief asks for an emulator or interpreter to be built or extended under a project path ("${sentence}"). Rule house-tools-live-in-the-library: ` +
  `a CPU or signal-processor core is written once, in the reference library at ${LIBRARY}, never in a project's tools or tests. Brief it to write or extend the core there ` +
  '(its README names the families), and the project\'s part to be the rig that imports it and drives it.\n';
