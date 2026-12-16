// scripts/work-topics.mts: a commit's hours go to what it was about. The first cut read folders only, and gave 0.4 h to filters on a synth
// with 34 commits on filter files; each case here is a kind it got wrong, or must keep.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TOPIC, topicsOf } from '../../../scripts/work-topics.mts';

const only = (subject: string, files: string[] = [], effectsUnit = false): string[] =>
  [...topicsOf(subject, files.map((file) => ({ file, lines: 10 })), effectsUnit).keys()];

test('a filter is filter work wherever it lives: an engine, an editor page, a notes-only commit', () => {
  assert.deepEqual(only('turn 12 done', ['src/engines/voice/VoicePreFilter.cpp']), [TOPIC.filters]);
  assert.deepEqual(only('turn 13 done', ['src/app/editor/parts/FilterCurve.cpp']), [TOPIC.filters]);
  assert.deepEqual(only('report: the comb holds its rates', ['docs/report.md']), [TOPIC.filters]);
});

test('an envelope or an LFO named in the subject is modulation work, whatever files it changed', () => {
  assert.deepEqual(only('the LFO page draws its wave', ['src/app/screen/Page.cpp']), [TOPIC.modulation]);
  assert.deepEqual(only('envelope times measured', ['docs/notes.md']), [TOPIC.modulation]);
});

test('two topics of one tier share the time; a subject that says nothing leaves it to the files', () => {
  assert.deepEqual(only('filter and reverb wired').sort(), [TOPIC.effects, TOPIC.filters].sort());
  assert.deepEqual(only('wip', ['src/audio/Mixer.cpp', 'tests/mixer.cpp']), [TOPIC.routing]);
  assert.deepEqual(only('wip', ['tests/mixer.cpp']), [TOPIC.tests]);
});

test('a fix with its bug number is bug work; a word alone is not; nothing to go on is the rest', () => {
  assert.deepEqual(only('B-210 fixed: the filter clicks', ['src/dsp/filter/Ladder.cpp']), [TOPIC.bugs]);
  assert.deepEqual(only('the filter fixed to its spec'), [TOPIC.filters]);
  assert.deepEqual(only('progress', ['docs/plan.md']), [TOPIC.rest]);
});

test('in an effects unit the engines are effects', () => {
  assert.deepEqual(only('wip', ['src/engines/hall/Hall.cpp'], true), [TOPIC.effects]);
  assert.deepEqual(only('wip', ['src/engines/hall/Hall.cpp']), [TOPIC.engines]);
});
