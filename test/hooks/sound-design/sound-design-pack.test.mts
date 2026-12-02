// 1.1.0: the offline VST3 renderer, from a project where it had been run on JE8086 and Osirus. It reaches a project through
// sound-design. Compiling it needs a JUCE checkout, which this suite does not have, so what a real plugin did is measured by hand and
// recorded in the CHANGELOG. No hook owns these: a tool's files, its build script and two skills. They sat in vst3host.test.mjs.
import { join } from 'node:path';
import { KIT, assert, existsSync, fresh, mkdirSync, readFileSync, spawnSync, test } from '../../kit-cli.mts';
import { extraFixture } from '../hook-rig.mts';

const TOOL = join(KIT, 'packs/sound-design/tools/vst3host');
const FILES = ['build.sh', 'host_events.h', 'options.h', 'render.cpp', 'session.h', 'state_file.h'];

test('sound-design installs the renderer and its skill', () => {
  // a new synth's doctor is red until design/shape.json is written, which is not this test: only the install is looked at
  const dir = extraFixture('synth-rebuild', ['synth-rebuild', '--config', 'synth-creator'], { exitsRed: true });
  for (const f of FILES) assert.ok(existsSync(join(dir, '.claude/tools/vst3host', f)), f);
  assert.ok(existsSync(join(dir, '.claude/skills/bounce-a-plugin/SKILL.md')));
});

test('the plugin is an argument: no machine is built in', () => {
  for (const f of FILES) assert.doesNotMatch(readFileSync(join(TOOL, f), 'utf8'), /JE8086|Osirus|JP-8000|Library\/Audio/i, f);
  assert.match(readFileSync(join(TOOL, 'options.h'), 'utf8'), /name the plugin: --vst3 <path>/);
});

test('it links no JUCE: that is why it can load what a JUCE host cannot', () => {
  for (const f of FILES.filter((x) => x !== 'build.sh')) assert.doesNotMatch(readFileSync(join(TOOL, f), 'utf8'), /#include\s+[<"](?:juce|JuceHeader)/i, f);
});

test('a host that hands a plugin fewer buses than it declares gets silence: every output bus has a buffer', () => {
  const session = readFileSync(join(TOOL, 'session.h'), 'utf8');
  assert.match(session, /activateBus \(Vst::kAudio, Vst::kOutput, bus, true\)/);
  assert.match(session, /data\.numOutputs = \(int32\) outputs/);
  assert.match(session, /data\.outputParameterChanges = &outChanges/);
});

test('an effect is measured: audio in, the host tempo, a parameter changed at a time (WB-935)', () => {
  const options = readFileSync(join(TOOL, 'options.h'), 'utf8');
  for (const flag of ['"--in"', '"--tempo"', '"--change"']) assert.ok(options.includes(flag), flag);
  assert.match(readFileSync(join(TOOL, 'session.h'), 'utf8'), /activateBus \(Vst::kAudio, Vst::kInput, 0, true\)/);
});

test('--state hands a file to setState before the controller mirrors it; an XML file goes as a JUCE block', () => {
  // a multi-effect's chain is state, not parameters: a module switched on renders the same until it is in a slot
  const session = readFileSync(join(TOOL, 'session.h'), 'utf8');
  const loads = session.indexOf('statefile::load (component, stateFile)');
  assert.ok(loads > 0, 'the state file is loaded');
  assert.ok(loads < session.indexOf('controller->setComponentState'), 'before the controller mirrors the component');
  const state = readFileSync(join(TOOL, 'state_file.h'), 'utf8');
  assert.match(state, /rfind \("<\?xml", 0\)/);
  assert.match(state, /"VC2!"/);
  assert.match(state, /component->setState \(&stream\)/);
  assert.match(state, /REFUSED/, 'a refused state is said, never silent');
  assert.ok(readFileSync(join(TOOL, 'options.h'), 'utf8').includes('"--state"'));
});

test('build.sh says what is missing when no SDK can be found, and takes VST3_SDK', () => {
  const dir = fresh('nosdk-');
  const none = spawnSync('bash', [join(TOOL, 'build.sh')], { cwd: dir, encoding: 'utf8' });
  assert.equal(none.status, 1);
  assert.match(none.stderr, /no VST3 SDK found/);
  mkdirSync(join(dir, 'out/dev/_deps/juce-src/modules/juce_audio_processors_headless/format_types/VST3_SDK/public.sdk'), { recursive: true });
  const found = spawnSync('bash', [join(TOOL, 'build.sh'), join(dir, 'bin')], { cwd: dir, encoding: 'utf8' });
  assert.doesNotMatch(found.stderr, /no VST3 SDK found/, 'the JUCE 9 path is read');
});

test('comparing with the machine: a patch is matched by name, a recording stays out of git, and nothing claims a percentage', () => {
  const skill = readFileSync(join(KIT, 'packs/sound-design/skills/compare-to-the-machine/SKILL.md'), 'utf8');
  assert.ok(skill.length < 8000);
  assert.match(skill, /^description: Use when/m);
  for (const lesson of [/Match by \*\*name\*\*, never by number alone/, /A multi or combination's name is not the sound's/, /planted fault/, /give a percentage/, /Commit a recording/]) assert.match(skill, lesson);
});

test('the skill carries what it took to learn', () => {
  const skill = readFileSync(join(KIT, 'packs/sound-design/skills/bounce-a-plugin/SKILL.md'), 'utf8');
  assert.ok(skill.length < 8000);
  for (const lesson of [/--boot 12/, /--dump-params/, /returns silence, not an error/, /id, never the row number/, /cracked or unlicensed/]) assert.match(skill, lesson);
});
