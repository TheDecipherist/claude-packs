// emulator-samples: the planted files and briefs of emulator-in-the-library's selftest and tests (KWB-474, KWB-475): the shapes that
// must be refused, and the ordinary code that must pass. Each is the shape of the real thing, not a copy of it. Each is a list of lines
// joined, so no line of sample code stands at the start of a line of this module (gates 11 and 12 read a module's top level).
/** The WSP machine's shape (vsynthgt tools/gt_wsp_machine.py): a run over a program's steps, an op table keyed by the step's control word. */
export const WSP_MACHINE = [
    "OPS = {\"load\": lambda acc, p, m: p, \"add\": lambda acc, p, m: acc + p, \"sub\": lambda acc, p, m: acc - p}",
    "",
    "def run(band, ops, x):",
    "    out, mem, regs = [], {}, [0.0, 0.0]",
    "    for n, xn in enumerate(x):",
    "        mem = moved(mem)",
    "        for k, st in enumerate(prog):",
    "            one_step(band, regs, k, st, mem)",
    "        out.append(mem.get(sink, 0.0))",
    "    return out",
    "",
    "def one_step(here, regs, k, st, mem):",
    "    r = 1 if st.word in here.second else 0",
    "    regs[r] = OPS[here.ops.get(st.word)](regs[r], st.coefficient, st.multiplicand)",
    '',
].join('\n');
/** The house SH-4 interpreter's shape (the library's sh4a machine): a loop fetching at the pc, a table of ops keyed by the decoded row. */
export const SH4_INTERPRETER = [
    "class Machine:",
    "    def run(self, limit):",
    "        pc, count = self.cpu.pc, 0",
    "        while count < limit:",
    "            op = cache_get(pc) or self.compile(pc)",
    "            pc = op(pc)",
    "            count += 1",
    "        self.cpu.pc = pc",
    "        return count",
    "",
    "    def compile(self, pc):",
    "        decoded = decode(self.mem.fetch(pc))",
    "        return OPS[decoded.row.key](self, decoded)",
    '',
].join('\n');
/** A C++ core: a switch on the opcode inside a loop over the program. */
export const CPP_CORE = [
    "void Cpu::run(const std::vector<uint16_t>& program) {",
    "  while (pc < program.size()) {",
    "    uint16_t insn = program[pc++];",
    "    switch (insn >> 12) {",
    "      case 0x1: regs[(insn >> 8) & 0xF] = insn & 0xFF; break;",
    "      case 0x2: acc += regs[(insn >> 8) & 0xF]; break;",
    "      default: flags |= 1;",
    "    }",
    "    cycles += 1;",
    "  }",
    "}",
    '',
].join('\n');
/** A project's rig: it imports a library emulator and drives it; no dispatch of its own. */
export const LIBRARY_RIG = [
    "import sys",
    "sys.path.insert(0, \"../reference-library/toolchain/emulators\")",
    "from sh4a.machine import Machine",
    "",
    "def run_routine(image, entry):",
    "    m = Machine(image)",
    "    while m.cpu.pc != RETURN:",
    "        m.step()",
    "    return m.cpu.r[0], m.mem.read32(0x8C000000)",
    '',
].join('\n');
/** A MIDI parser: a switch on status bytes, no program to run. */
export const MIDI_PARSER = [
    "void Parser::feed(uint8_t byte) {",
    "  if (byte & 0x80) { status = byte; count = 0; return; }",
    "  switch (status & 0xF0) {",
    "    case 0x90: if (++count == 2) noteOn(data[0], data[1]); break;",
    "    case 0x80: if (++count == 2) noteOff(data[0]); break;",
    "    case 0xB0: if (++count == 2) controller(data[0], data[1]); break;",
    "  }",
    "}",
    '',
].join('\n');
/** A signal-processing block: a per-sample loop with an accumulator and a delay memory. */
export const COMB_BLOCK = [
    "void Comb::process(float* out, const float* in, int n) {",
    "  for (int i = 0; i < n; ++i) {",
    "    float acc = in[i] + feedback * mem[pos];",
    "    mem[pos] = acc;",
    "    pos = (pos + 1) % size;",
    "    out[i] = acc;",
    "  }",
    "}",
    '',
].join('\n');
/** A UI state machine: a switch on its state, with registers of its own. */
export const UI_STATE = [
    "function step(state, event) {",
    "  switch (state.mode) {",
    "    case 'idle': return event.type === 'press' ? { ...state, mode: 'held', memory: event.at } : state;",
    "    case 'held': return event.type === 'release' ? { ...state, mode: 'idle' } : state;",
    "    default: return state;",
    "  }",
    "}",
    '',
].join('\n');
/** A brief that asks for the core to be written in a project's tools folder (the briefs that grew the WSP machine). */
export const BRIEF_RED = 'Round 33 of the WSP work. Extend the WSP machine in tools/gt_wsp_machine.py with the new rule set, then rerun the delay band.';
export const BRIEF_RED_2 = 'Write a new SH-4 interpreter under tools/sh4/ that runs the boot code, and test it on the dump.';
/** Briefs that are right: the core goes to the library; a project rig drives a library emulator. */
export const BRIEF_LIBRARY = 'Extend the WSP machine in toolchain/emulators/wsp/ with the new rule set; the project keeps its rig in tools/gt_wsp_rig.py.';
export const BRIEF_RIG = 'Write tools/gt_sh4_rig.py: a rig that imports the library\'s sh4a emulator and drives it over the boot code, then reports the writes.';
/** KWB-501: a research brief that only RUNS a built probe; `build` is a path segment, not the verb. */
export const BRIEF_PROBE_RUN = 'Run the probe in /w/.claude/worktrees/pc-meg/build (it runs the firmware on an emulator) with tests/meg_words_probe.cpp as the input and list the words.';
export const BRIEF_PROBE_RUN_2 = 'Run build/an1x_meg_words over the dump; it is the emulator probe of tests/meg_words_probe.cpp and prints the words.';
export const BRIEF_PLAIN = 'Find the delay-time table in tools/find_tables.py and add its three offsets to docs/firmware/delay.md.';
