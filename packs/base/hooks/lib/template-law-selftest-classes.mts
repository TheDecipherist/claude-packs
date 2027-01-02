// template-law's selftest rows for the kit-faults work order's W6 (KWB-343 to KWB-346): what is the template's use or data, never a
// copy, each beside a real copy that is still refused. Its own project: each row's twin is already in it.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { put, readText } from './files.mts';
import { KIT_FORMS } from './kit-version.mts';
import { bashOf, git, runHook, scratchProject, writeOf } from './selftest.mts';
import type { VerdictRow } from './types.d.mts';
import { fillOrder } from './workorder-text.mts';

const consts = (names: readonly string[], base: number): string =>
  `namespace n {\n${names.map((n, i) => `inline constexpr std::uint32_t ${n} = 0x${(base + i * 4).toString(16)}u, ${n}End = 0x${(base + i * 4 + 2).toString(16)}u;`).join('\n')}\n}\n`;
const script = (table: string, title: string): string =>
  `import sys\n\nfrom decided import write_decided\n\nTABLE = "build/evidence/${table}.json"\nFIELDS = ("a", "b", "c")\n\n\n` +
  `def rows():\n    return [{"a": x} for x in ("x", "y")]\n\n\ndef main(argv=None):\n    return write_decided(argv, TABLE, rows(), FIELDS, "${title}", ("on", "off"))\n\n\n` +
  'if __name__ == "__main__":\n    sys.exit(main(sys.argv[1:]))\n';
const setup = (cls: string, a: string, b: string): string =>
  `void ${cls}::allocate (double rate, int block)\n{\n    ${a}.prepare (rate, block);\n    ${a}.reset ();\n    ${b}.prepare (rate, block);\n    ${b}.reset ();\n}\n`;
const sum = (fn: string, v: string, n: string): string =>
  `double ${fn} (const double* ${v}, int ${n}, double top)\n{\n    double t = 0.0;\n    for (int i = 0; i < ${n}; ++i)\n        t += ${v}[i] * ${v}[i];\n` +
  `    if (t > top)\n        t = top;\n    const double m = t / static_cast<double> (${n});\n    return m * 2.0;\n}\n`;

const effect = (cls: string, own: string): string =>
  `class ${cls} final : public fx::Effect\n{\npublic:\n    explicit ${cls} (const fx::TypeSpec& spec) noexcept;\n    void reset() noexcept override;\n` +
  `    void process (fx::Stereo io) noexcept override;\n\nprivate:\n    void allocate (const fx::Context& context) override;\n` +
  `    void changed (std::size_t param, bool snap) noexcept override;\n    void ${own} (bool snap) noexcept;\n};\n`;

// KWB-659: two report builders that only end alike, each followed by a main that starts as every script here does.
const report = (name: string, line: string, work: string): string => `def ${name}(rows):\n    out = []\n    for r in rows:\n` +
  `        out += [${work}]\n    out.append(f"${line}: {sum(out)} of {len(out)}: {out}")\n    return out\n\n\n` +
  'def main(argv: list[str]) -> int:\n    import gfit\n    plant = argv[argv.index("--plant") + 1] if "--plant" in argv else ""\n' +
  `    jobs, fill = gfit.loaded(argv[1])\n`;

// KWB-701: the runner of a work order as the command writes it for one name.
const runner = (name: string): string => {
  const template = readText(fileURLToPath(new URL('./workorder/run.sh', import.meta.url))) ?? '';
  return fillOrder(template, { name, date: '', kit: KIT_FORMS[1] });
};

/** The rows: data and the template's use pass, a copied function is refused. */
export function templateUseRows(hookFile: string): VerdictRow[] {
  const dir = scratchProject({
    'src/a/offsets.h': consts(['kHead', 'kName', 'kTone', 'kLevel', 'kPan', 'kTune', 'kFine', 'kEnv'], 0x10),
    'tools/decide_a.py': script('a', 'the a table'), 'tools/decided.py': 'def write_decided(argv, table, rows, fields, title, states):\n    return 0\n',
    'src/a/lane.cpp': setup('Lane', 'filter', 'amp'), 'src/a/sum.cpp': sum('sumSquares', 'values', 'count'), 'src/a/Plate.h': effect('PlateEcho', 'setTone'),
    'tools/fold_a.py': `${report('offsets', '{name} step {step}', 'r.low, r.high')}    offsets.judge(jobs, fill)\n    return 0\n`,
  });
  put(join(dir, 'docs/workorders/orderA/run.sh'), runner('orderA'));
  git(dir, 'init', '-q');
  const w = (file: string, content: string): number | null => runHook(hookFile, dir, writeOf(join(dir, file), content)).status;
  return [
    ["KWB-701: another order's runner, as the command writes it", w('docs/workorders/orderB/run.sh', runner('orderB')), 0],
    ['KWB-701: the same with one line changed is a copy', w('docs/workorders/orderB/run.sh', runner('orderB').replace('set -euo', 'set -eu')), 2],
    ['KWB-343: a block of named constants of other values is data', w('src/b/offsets.h', consts(['kStart', 'kLoop', 'kLength', 'kRoot', 'kRate', 'kGain', 'kShift', 'kFlags'], 0x100)), 0],
    ['KWB-344: a script whose main is one call of the shared helper, with its own arguments', w('tools/decide_b.py', script('b', 'the b table')), 0],
    ['KWB-345: prepare and reset on two other parts is no copied set-up', w('src/b/chorus.cpp', setup('Chorus', 'delay', 'lfo')), 0],
    ['KWB-346: a move is no copy of itself', runHook(hookFile, dir, bashOf('mv src/a/sum.cpp src/a/sum_squares.cpp', dir)).status, 0],
    ['KWB-361: a class declaring the same interface overrides as another is no copy', w('src/b/Spring.h', effect('SpringEcho', 'setEq')), 0],
    ['KWB-659: a last line, the next header and two common lines are no copy',
      w('tools/fold_b.py', `${report('lines', '{label}', 'described(r)')}    set_mid(jobs, fill, plant)\n    print(jobs)\n    return 1\n`), 0],
    ['KWB-659: and the two files whole, the names changed, are still a copy',
      w('tools/fold_c.py', `${report('again', '{title}', 'r.low, r.high')}    again.judge(jobs, fill)\n    return 0\n`), 2],
    ['KWB-343 to 346: and a function copied with other names is still a copy', w('src/b/energy.cpp', sum('energyOf', 'samples', 'length')), 2],
  ];
}
