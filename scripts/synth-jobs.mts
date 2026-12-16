// The work a synth is made of, as the tool calls Claude makes for it: compare-releases --jobs synth plays each job whole into a
// published release and into this tree, so the sum is what the hooks cost a module, a page or a bug fix, not one call.
// The files are written to disk between a call's hooks as Claude Code would, and taken away after the job, so every round starts the same.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { put, readText } from '../packs/base/hooks/lib/files.mts';

/** One call of a job. A write names its file (relative to the project) and the whole text it leaves there; an edit, what it swaps. */
export type JobCall = { tool: 'Read'; file: string } | { tool: 'Bash'; command: string }
  | { tool: 'Write'; file: string; text: string } | { tool: 'Edit'; file: string; from: string; to: string };
export interface Job { name: string; prompt: string; calls: readonly JobCall[] }

const BUILD: JobCall = { tool: 'Bash', command: 'node .claude/tools/buildq.mjs cmake --build build -j4' };
const test = (name: string): JobCall => ({ tool: 'Bash', command: `node .claude/tools/quiet-test.mjs ctest --test-dir build -R ${name} --output-on-failure` });

const HEADER = `#pragma once

#include <array>

namespace dsp {

/** A four stage ladder low pass: one pole a stage, the last stage fed back to the first. */
class LadderFilter {
public:
    void prepare(double sampleRate) noexcept;
    void setCutoff(float hertz) noexcept;
    void setResonance(float amount) noexcept;
    float process(float input) noexcept;
    void reset() noexcept;

private:
    static constexpr int kStages = 4;
    std::array<float, kStages> stage_{};
    float sampleRate_ = 48000.0f;
    float gain_ = 0.0f;
    float feedback_ = 0.0f;
};

} // namespace dsp
`;
const SOURCE = `#include "LadderFilter.h"

#include <algorithm>
#include <cmath>
#include <numbers>

namespace dsp {
namespace {
constexpr float kLowestHertz = 20.0f;
constexpr float kNyquistShare = 0.45f;
constexpr float kMostFeedback = 3.95f;
} // namespace

void LadderFilter::prepare(double sampleRate) noexcept
{
    sampleRate_ = static_cast<float>(sampleRate);
    reset();
}

void LadderFilter::setCutoff(float hertz) noexcept
{
    const float held = std::clamp(hertz, kLowestHertz, sampleRate_ * kNyquistShare);
    const float warped = std::tan(std::numbers::pi_v<float> * held / sampleRate_);
    gain_ = warped / (1.0f + warped);
}

void LadderFilter::setResonance(float amount) noexcept
{
    feedback_ = std::clamp(amount, 0.0f, 1.0f) * kMostFeedback;
}

float LadderFilter::process(float input) noexcept
{
    float signal = std::tanh(input - feedback_ * stage_.back());
    for (float& held : stage_) {
        held += gain_ * (signal - held); // smooth-ok: a stage of the filter, not a control
        signal = held;
    }
    return signal;
}

void LadderFilter::reset() noexcept
{
    stage_.fill(0.0f);
}

} // namespace dsp
`;
const FILTER_TEST = `#include "../src/dsp/LadderFilter.h"

#include <cassert>
#include <cmath>

int main()
{
    dsp::LadderFilter filter;
    filter.prepare(48000.0);
    filter.setCutoff(200.0f);
    float peak = 0.0f;
    for (int n = 0; n < 4800; ++n) {
        const float out = filter.process(n % 2 == 0 ? 1.0f : -1.0f);
        if (n > 2400) peak = std::max(peak, std::fabs(out));
    }
    assert(peak < 0.001f);
    return 0;
}
`;
const PAGE = `#include "FilterPage.h"

namespace ui {
namespace {
constexpr float kMargin = 16.0f;
constexpr float kDialRadius = 28.0f;
constexpr float kColumnWidth = 96.0f;
constexpr float kGlowWidth = 6.0f;
} // namespace

void FilterPage::layout(Rect area)
{
    const Rect inner = area.reduced(kMargin);
    float x = inner.x + kColumnWidth * 0.5f;
    for (Dial& dial : dials_) {
        dial.setCentre({ x, inner.centreY() });
        dial.setRadius(kDialRadius);
        x += kColumnWidth;
    }
    curve_.setBounds(inner.withTrimmedLeft(x - inner.x));
}

void FilterPage::paint(Canvas& canvas) const
{
    canvas.fill(bounds(), theme_.ground);
    canvas.strokeRounded(curve_.bounds(), theme_.hairline, theme_.cornerSmall);
    canvas.strokePath(curve_.path(), theme_.accent, kGlowWidth);
    for (const Dial& dial : dials_) dial.paint(canvas, theme_);
}

void FilterPage::parameterChanged(ParamId id, float value)
{
    if (Dial* dial = dialFor(id)) dial->setValue(value);
    if (id == ParamId::cutoff || id == ParamId::resonance) curve_.invalidate();
}

} // namespace ui
`;

const [H, CPP, TEST, VIEW] = ['src/dsp/LadderFilter.h', 'src/dsp/LadderFilter.cpp', 'tests/test_ladder_filter.cpp', 'src/app/FilterPage.cpp'];
const read = (file: string): JobCall => ({ tool: 'Read', file });
const write = (file: string, text: string): JobCall => ({ tool: 'Write', file, text });
const edit = (file: string, from: string, to: string): JobCall => ({ tool: 'Edit', file, from, to });

/** What is on disk before a job that changes code already written. */
export const STANDING: Readonly<Record<string, string>> = { [H]: HEADER, [CPP]: SOURCE, [TEST]: FILTER_TEST, [VIEW]: PAGE };
export const SYNTH_JOBS: readonly (Job & { starts: readonly string[] })[] = [
  { name: 'Write a DSP module', prompt: 'Write the ladder filter with its test.', starts: [],
    calls: [read('src/dsp/m1/f1.cpp'), write(H, HEADER), write(CPP, SOURCE), write(TEST, FILTER_TEST), BUILD, test('ladder')] },
  { name: 'Build a panel page', prompt: 'Build the filter page.', starts: [],
    calls: [read('src/dsp/m1/f1.cpp'), write(VIEW, PAGE), edit(VIEW, 'kDialRadius = 28.0f', 'kDialRadius = 32.0f'), edit(VIEW, 'kColumnWidth = 96.0f', 'kColumnWidth = 104.0f'),
      edit(VIEW, 'theme_.hairline, theme_.cornerSmall', 'theme_.hairline, theme_.cornerLarge'), BUILD] },
  { name: 'Tune a sound', prompt: 'The resonance should go a little further.', starts: [H, CPP],
    calls: [read(CPP), edit(CPP, 'kMostFeedback = 3.95f', 'kMostFeedback = 3.98f'), BUILD] },
  { name: 'Find and fix a bug', prompt: 'The filter is silent at very low cutoff.', starts: [H, CPP, TEST],
    calls: [{ tool: 'Bash', command: 'grep -rn "setCutoff" src/dsp' }, read(CPP), edit(CPP, 'kLowestHertz = 20.0f', 'kLowestHertz = 8.0f'),
      edit(TEST, 'filter.setCutoff(200.0f)', 'filter.setCutoff(8.0f)'), BUILD, test('ladder')] },
];

/** The tool_input Claude Code sends for a call. */
export function inputOf(dir: string, call: JobCall): object {
  if (call.tool === 'Bash') return { command: call.command };
  const file_path = join(dir, call.file);
  if (call.tool === 'Read') return { file_path };
  return call.tool === 'Write' ? { file_path, content: call.text } : { file_path, old_string: call.from, new_string: call.to };
}

/** The call itself, done: what it leaves on disk before the hooks after it run. */
export function doCall(dir: string, call: JobCall): void {
  if (call.tool === 'Write') put(join(dir, call.file), call.text);
  if (call.tool === 'Edit') put(join(dir, call.file), (readText(join(dir, call.file)) ?? '').replace(call.from, call.to));
}

/** The project as a job finds it: the files it starts from, and none another job left. */
export function setStage(dir: string, starts: readonly string[]): void {
  for (const [file, text] of Object.entries(STANDING)) {
    if (starts.includes(file)) put(join(dir, file), text); else rmSync(join(dir, file), { force: true });
  }
}
