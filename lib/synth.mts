// Whether a project is a synth, by what it holds (KWB-613): then the synth-creator configuration and its packs are installed whatever
// the init list said, so a synth is never set up without its laws.
import { join } from 'node:path';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { instrumentKindOf } from '../packs/base/hooks/lib/layout.mts';
import type { Layout } from '../packs/base/hooks/lib/types.d.mts';

export const SYNTH_CONFIG = 'synth-creator';
type Known = Partial<Pick<Layout, 'guards'>>;

/** Why the project is a synth, or null when nothing says it is. */
export function synthBecause(projectDir: string, layout: Known): string | null {
  if (layout.guards?.['instrument']) return 'layout.json has guards.instrument';
  for (const rel of ['CMakeLists.txt', 'src/CMakeLists.txt']) {
    const text = (readText(join(projectDir, rel)) ?? '').replace(/#[^\n]*/g, '');
    for (const [call] of text.matchAll(/\bjuce_add_plugin\s*\([^)]*\)/g)) {
      if (/\b(IS_SYNTH|NEEDS_MIDI_INPUT)\s+(TRUE|ON|YES)\b/i.test(call)) return `${rel} adds a plug-in that is a synth or takes MIDI`;
    }
  }
  return null;
}

/** The packs every synth has, beside the configuration's own; a reproduction also reads the machine. */
export const synthPacks = (layout: Known): string[] => ['audio-core', 'instrument-shell', 'midi', 'sound-design',
  ...(instrumentKindOf(layout as Layout) === 'reproduction' ? ['reverse-engineering'] : [])];
