// build-guard's selftest: each law planted (its refused commands and its quiet twins), then the hook itself through the runner.
// The hook hands in its own laws (importing it here would be a cycle: it imports this file to run its selftest).
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { bashOf, promptFile, put, runHook, scratchProject, snapshot, verdicts, writtenSince } from './selftest.mts';
import type { VerdictRow } from './types.d.mts';

/** The tests `ctest -R <pat>` would run in `dir`; `picked`: only those the pattern itself matches, no fixture test ctest adds. */
export type TestCount = (dir: string, pat: string, picked?: boolean) => number;

/** The laws of build-guard.mts, as its selftest plants them. */
export interface BuildLaws {
  offending: (cmd: string) => string | null;
  launchesApp: (cmd: string) => boolean;
  tooWide: (cmd: string, cwd: string, countTests: TestCount, quiet?: boolean) => string | null;
}

type Plant = readonly [command: string, refused: boolean];

const OFFENDING: readonly Plant[] = [
  ['cmake --build build --target X -j18', true], ['cd x && cmake --build build', true], ['ctest --test-dir build', true],
  ['make -j8', true], ['ninja -C out', true], ['cargo build --release', true], ['xcodebuild -scheme A', true],
  ['(cd w && ctest -j6)', true], ['FOO=1 time make', true],
  ['buildq cmake --build build -j18', false], ['~/.claude/bin/buildq ctest --test-dir b', false],
  ['bash tools/build.sh build build Synth_Standalone', false], ['cmake -B build -DX=1', false],
  ['./build/SynthBankProbe_artefacts/RelWithDebInfo/SynthBankProbe --starter', true],
  ['cd w && build/SynthFaceProbe_artefacts/RelWithDebInfo/SynthFaceProbe --pad', true],
  ['buildq ./build/SynthBankProbe_artefacts/RelWithDebInfo/SynthBankProbe --starter', false],
  ['ls build/', false], ['command -v ninja', false], ['ninja -C build -t inputs X', false], ['/opt/homebrew/bin/ninja --version', false],
  ['ninja -C build X', true], ['ctest --test-dir build -N', false], ['ctest --test-dir build --show-only=json-v1', false], ['ctest --version', false],
  ['ctest --help', false], ['ctest --help-command ctest_test', false], ['ctest --preset dev', true],  // KWB-420
 
  ['which ninja', false], ['cargo fmt', false], ['go vet ./...', false], ["grep -n 'cmake --build' f.md", false], ["git commit -m 'make it'", false],
  ["cat > f.py <<'EOF'\ncases = [(\"cmake --build b\", True)]\nmake -j8\nEOF\npython3 f.py", false],
  ['python3 - <<EOF\nctest --test-dir b\nEOF', false], ['echo "run ctest later"', false],
  ['for f in $(git diff --name-only a b) build/evidence/M17/differences.txt; do [ -f "$f" ] && grep -l x "$f"; done', false], // KWB-89: a list's word
  ['ls $(pwd)/x build/notes.txt', false], ['for i in 1 2; do ./build/A_artefacts/Release/AProbe --x; done', true], // a command after do
  ['if true; then make -j8; fi', true], ['while read x; do ninja -C out; done < l', true], ['true || { ctest --test-dir b; }', true],
  // KWB-322: a continued line's -D option is an argument, never a program run from a build folder
  ['cmake --preset dev -DX=1 \\\n  -DA=/w/build/analog -DB=2', false], ['cmake --build b \\\n  -j8', true],  // KWB-392: a path inside another program's quoted argument is text, never a program; a real run is refused in every position
  ['for n in a b; do echo "$n now $(node h.mjs --key $n) report $(python3 -c "import json;print(json.load(open(\'build/evidence/app/$n.json\'))[\'code\'])")"; done', false],
  ['python3 -c "open(\'build/x.json\')"', false], ['cat build/x.json', false], ['jq . build/x.json', false],
  ['echo "$(cat build/x.json) and $(jq -r \'.a\' \"build/y.json\")"', false],
  // KWB-653: a path after a process substitution is the outer command's argument; a reading tool's argument is never a program
  ['diff build/evidence/a.txt build/evidence/b.txt', false], ['diff <(grep -v x build/evidence/j2.txt) build/evidence/j.txt', false],
  ['cmp <(head -3 a) build/evidence/b.bin', false], ['wc -l < <(cat a) build/evidence/b.txt', false],
  ['diff <(build/dev/x) a.txt', true], ['./build/bin/test_x', true], ['timeout 60 build/foo', true],
  ['build/dev/x', true], ['./build/dev/x', true], ['echo $(build/dev/x)', true], ['a && build/dev/x', true], ['timeout 60 build/dev/x', true],
  ['for i in 1 2; do build/dev/x; done', true], ['echo "r: $(build/dev/x)"', true],
];
const LAUNCHES: readonly Plant[] = [
  ['open build/Synth_artefacts/RelWithDebInfo/Standalone/Synth.app', true], ['open -a Synth', true],
  ['python3 tools/record_app_probe.py build/x/Synth.app/Contents/MacOS/Synth', true],
  ['cd w && build/T.app/Contents/MacOS/Synth --record /tmp/x.mov &', true],
  ['ls build/Synth_artefacts', false], ['open docs/report.md', false], ["echo 'open X.app'", false],
];
const WIDE: readonly Plant[] = [
  ['cmake --build build --target all -j6', true], ['cd w && cmake --build build -j6', true], ['bash tools/build.sh build build', true],
  // one word after build: a folder that exists (or a path) builds everything; a target name builds one (WB-90/95)
  ['bash tools/build.sh build synth_block_probe', false], ['bash tools/build.sh build out/', true],
  ['bash tools/build.sh build synth_slots_probe && echo ok', false],
  ['bash tools/build.sh build build SynthFaceProbe Synth_Standalone', false], ['cmake --build build --target SynthBankProbe -j5', false],
  ['bash tools/build.sh test build --output-on-failure', true], ['ctest --test-dir build -j3', true],
  ["bash tools/build.sh test build -R 'record' --output-on-failure", false], ["ctest --test-dir build -R 'gate'", true],
  // a note or title that names the test runner is not a test run; a real bare run after a quoted note still is
  ['python3 tools/step.py save "the look gate hung inside ctest"', false], ["python3 tools/next_number.py wb --take 'ctest holds the turn'", false],
  ['git commit -m "ctest: fix"', false], ['python3 tools/step.py save "note" && bash tools/build.sh test build', true],
  ['bash tools/build.sh test build --full-gate', false], ['bash tools/build.sh test build --changed', false],
  // KWB-322: a listing runs no test, and the runner's name in a file name, a grep or an echo is no run; a cd before a semicolon holds
  ['ctest --test-dir out/dev -N', false], ['node .claude/tools/buildq.mjs ctest --test-dir out/dev --show-only=json-v1', false],
  ['ctest --test-dir out/dev --print-labels', false], ["ctest --test-dir out/dev -N -R 'wide'", false],
  ['grep -c "" build/evidence/W9/voice-ctest-1.txt', false], ['git commit -m x -- a.cpp; tail -20 build/evidence/W8/x-ctest-y.txt', false],
  ['caffeinate -i -w 83687; echo ctest-ended', false], ['cd out/dev; ctest -j4', true], ['cd out/dev; ctest -N', false],
  // KWB-502: targets that come through a variable this command defines are named; a variable it does not define names nothing
  ['TARGETS="--target a --target b"; cmake --build out/b201 $TARGETS', false], ['export T="--target a"\ncmake --build out/b ${T} -j4', false],
  ['T=--target\ncmake --build o $T x', false], ['cmake --build out/b201 $TARGETS', true], ['TARGETS=-j4; cmake --build out/b $TARGETS', true],
  ['TARGETS="--target all"; cmake --build out/b $TARGETS', true], ['cmake --build out/b', true],
  ["ctest --test-dir out/dev -R '-N'", true],   // W10: the listing flag as a pattern's value is no listing
];
// KWB-323: in a project with quiet-test, an agent's ctest run goes through it
const QUIET: readonly Plant[] = [
  ["node .claude/tools/buildq.mjs ctest --test-dir out/dev -R 'record'", true], ["node .claude/tools/quiet-test.mjs ctest --test-dir out/dev -R 'record'", false],
  ["node .claude/tools/buildq.mjs node .claude/tools/quiet-test.mjs ctest --test-dir out/dev -R 'record'", false], ['ctest --test-dir out/dev -N', false],
];

const plantedRows = (name: string, found: (cmd: string) => unknown, plants: readonly Plant[]): VerdictRow[] =>
  plants.map(([cmd, refused]): VerdictRow => [`${name}: ${cmd.replace(/\n/g, ' / ')}`, found(cmd) !== null && found(cmd) !== false ? 1 : 0, refused ? 1 : 0]);

/** The tool file an advice names (`node .claude/tools/<file>`), or '' when it names none. */
const namedTool = (advice: string): string => advice.match(/node (\.claude\/tools\/[\w.-]+)/)?.[1] ?? '';

/** KWB-390: the advice names the wrapper the project has, and the file it names exists there. */
function adviceRows(hookFile: string): VerdictRow[] {
  const ask = (files: Record<string, string>, command: string): { advice: string; dir: string } => {
    const dir = scratchProject(files);
    return { advice: runHook(hookFile, dir, bashOf(command, dir)).stderr, dir };
  };
  const row = (label: string, files: Record<string, string>, command: string, wants: string, absent: string): VerdictRow[] => {
    const { advice, dir } = ask(files, command);
    const tool = namedTool(advice);
    return [
      [`advice, ${label}: names ${wants}`, advice.includes(wants) ? 1 : 0, 1],
      [`advice, ${label}: never names ${absent}`, advice.includes(absent) ? 1 : 0, 0],
      [`advice, ${label}: the named tool exists in the project`, tool === '' || existsSync(join(dir, tool)) ? 1 : 0, 1],
    ];
  };
  const buildq = { '.claude/tools/buildq.mjs': '//\n', '.claude/tools/governed.mjs': '//\n' };
  const governed = { '.claude/tools/governed.mjs': '//\n' };
  return [
    ...row('a project with buildq', buildq, 'go test ./...', 'node .claude/tools/buildq.mjs go test', 'governed.mjs'),
    ...row('a project with only governed (a test)', governed, 'go test ./...', 'node .claude/tools/governed.mjs --for test -- go test', 'buildq.mjs'),
    // a target named, so the scope law (which judges the lead too since KWB-535) leaves the advice to be read
    ...row('a project with only governed (a build)', governed, 'cmake --build build --target X', '--for build -- cmake --build', 'buildq.mjs'),
    ...row('a project with neither', {}, 'go test ./...', "the project's own", 'buildq.mjs'),
  ];
}

/** KWB-593: a build run in a folder without the wrapper (a linked library) is given the project's by its full path, which passes. */
function linkedRows(hookFile: string): VerdictRow[] {
  const linked = scratchProject();
  return ['buildq.mjs', 'governed.mjs'].flatMap((tool): VerdictRow[] => {
    const dir = scratchProject({ [`.claude/tools/${tool}`]: '//\n' });
    const command = `cd ${linked} && cmake --build out/x --target X`;
    const advice = runHook(hookFile, dir, bashOf(command, dir)).stderr;
    const named = advice.match(/node (\S+?\.claude\/tools\/[\w.-]+)/)?.[1] ?? '';
    const through = tool === 'buildq.mjs' ? runHook(hookFile, dir, bashOf(`cd ${linked} && node ${named} cmake --build out/x --target X`, dir)).status : 0;
    return [
      [`advice in a linked library without ${tool} (KWB-593): the named file exists from there`, named !== '' && existsSync(resolve(linked, named)) ? 1 : 0, 1],
      [`the build through that ${tool} path passes (KWB-593)`, through, 0],
    ];
  });
}

/** KWB-549: a count past the cap says what ctest added to the tests the pattern picks. */
function fixtureRows(laws: BuildLaws, dir: string): VerdictRow[] {
  const why = (picked: number, run: number): string => laws.tooWide("ctest --test-dir b -R 'x'", dir, (_dir, _pat, only) => (only ? picked : run)) ?? '';
  return [
    ['fixture setups past the cap are refused and named', why(28, 34).includes('matches 34 tests (28 the pattern picks, 6 fixture tests ctest adds)') ? 1 : 0, 1],
    ['with no fixture test the count stands alone', why(31, 31).includes('fixture') ? 1 : 0, 0],
  ];
}

export function selftest(hookFile: string, laws: BuildLaws): number {
  const dir = scratchProject();
  put(join(dir, 'build/.keep'), '');
  // the turn's prompts (suite-once's form), written before the snapshot so the write trap judges only the hook
  const full = promptFile(dir, 'full', 'something looks truly off, run the full suite');
  const land = promptFile(dir, 'land', 'land the branch');
  const before = snapshot(dir);
  const sh = (command: string): number | null => runHook(hookFile, dir, bashOf(command, dir)).status;
  // the lead's command with the turn's prompt: the prompt decides whether a full run was asked for
  const leadAsked = (command: string, transcript: string): number | null =>
    runHook(hookFile, dir, { ...bashOf(command, dir), transcript_path: transcript }).status;
  return verdicts('build-guard', [
    ...plantedRows('offending', laws.offending, OFFENDING),
    ...plantedRows('launchesApp', laws.launchesApp, LAUNCHES),
    ...plantedRows('tooWide', (cmd) => laws.tooWide(cmd, dir, (_dir, pat) => (pat === 'record' ? 4 : 99)), WIDE),
    ...plantedRows('tooWide with quiet-test', (cmd) => laws.tooWide(cmd, dir, () => 4, true), QUIET),
    ['a build outside the queue is refused through the runner', sh('cmake --build build --target X -j8'), 2],
    ['the same through buildq passes', sh('buildq cmake --build build --target X -j8'), 0],
    // KWB-535: the lead is judged too: its build of every target, through the queue, was let through (26,016 steps to gate a landing)
    ["the lead's build of every target through buildq is refused (KWB-535)", sh('buildq cmake --build build -j8'), 2],
    ["the lead's test run of everything through buildq is refused (KWB-535)", sh('buildq ctest --test-dir build -j3'), 2],
    ['the same with the user asking for a full run that turn passes (KWB-535)', leadAsked('buildq cmake --build build -j8', full), 0],
    ['a landing prompt is no full run (KWB-535)', leadAsked('buildq cmake --build build -j8', land), 2],
    ['an agent is refused even when the user asked for a full run (KWB-535)',
      runHook(hookFile, dir, { ...bashOf('buildq cmake --build build -j8', dir), transcript_path: full, agent_id: 'a1' }).status, 2],
    ...fixtureRows(laws, dir),
    ...adviceRows(hookFile),
    ...linkedRows(hookFile),
    ['a judge writes no file (the write trap)', writtenSince(dir, before).join(','), ''],
  ]);
}
