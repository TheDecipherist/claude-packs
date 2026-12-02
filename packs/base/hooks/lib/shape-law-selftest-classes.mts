// shape-law's selftest rows for the kit-faults work order's W5 (KWB-334 to KWB-342): each class of word that names no instance,
// on the selftest's own manifest (slot: many, 4; planet: many; mixer: one), beside the literal of the same shape that still does.
import type { VerdictRow } from './types.d.mts';

type Write = (rel: string, text: string) => number | null;

export function classRows(w: Write): VerdictRow[] {
  return [
    // KWB-334: a path in prose names a file
    ['KWB-334: an evidence path in build.md names a file', w('build.md', '- W5.2: the gate, its output in build/evidence/L5/slot-3.txt\n'), 0],
    ['KWB-334: and prose naming the instance outright is still one', w('build.md', '- W5.2: build it on slot 3 first\n'), 2],
    // KWB-340: a count, a thousands group, an id, an address, a bytes literal
    ['KWB-340: "per slot 2 planets" counts planets', w('src/ui/Count.cpp', '// per slot 2 planets, drawn in a ring\n'), 0],
    ['KWB-340: a thousands group after the word is a count', w('docs/notes.md', 'The gate reads every factory slot (1,413) and its planets.\n'), 0],
    ['KWB-340: an id after the word ("slot 1/347")', w('docs/notes.md', '| the costliest slot 1/347 at its own polyphony | 4 |\n'), 0],
    ['KWB-340: an address after the word ("Slot 00 08 00")', w('docs/notes.md', 'The record sits at Bank Slot 00 08 00 in the map.\n'), 0],
    ['KWB-340: a bytes literal is binary', w('tools/reader.py', 'MAGIC = b"SLOT1"\n'), 0],
    ['KWB-340: two words with their counts state the manifest', w('docs/notes.md', 'shape.json counts: slot 4, padBank 4.\n'), 0],
    ['KWB-340: and a lone "slot 4" is still an instance', w('docs/notes.md', 'Build it on slot 4.\n'), 2],
    // KWB-341: a compound after the word
    ['KWB-341: "the second slot pool" is a pool', w('docs/notes.md', 'The second slot pool is empty.\n'), 0],
    ['KWB-341: "the XT slot record" is a record', w('src/ui/Rec.cpp', '// the XT slot record is longer\n'), 0],
    ['KWB-341: a heading\'s compound and its anchor', w('docs/notes.md', '### Third-round slot-map {#third-slot-map}\n'), 0],
    ['KWB-341: "the second slot is" is still an instance', w('docs/notes.md', 'The second slot is empty.\n'), 2],
    // KWB-342: a name is the concept's by its head noun
    ['KWB-342: SLOT_FX_TYPES[3] is a list of types', w('src/ui/Fx.cpp', 'auto kind = SLOT_FX_TYPES[3];\n'), 0],
    ['KWB-342: world.slotObjectWord != 0 is a word', w('src/ui/Word.cpp', 'void f() { if (world.slotObjectWord != 0) g(); }\n'), 0],
    ['KWB-342: and currentSlot == 2 is still the slot', w('src/ui/Word.cpp', 'void f() { if (currentSlot == 2) g(); }\n'), 2],
    // KWB-337: a method's local, another thing's index
    ['KWB-337: an index local in a method marks no container', w('tools/decoder.py', 'class Decoder:\n    def read(self, site):\n        index = (site - 8) // 2\n        return index\n'), 0],
    ['KWB-337: getterIndex is a getter\'s index', w('src/ui/Filled.h', 'struct Filled { int getterIndex; int count; };\n'), 0],
    // KWB-338: an array parameter
    ['KWB-338: an array taken by reference is a parameter', w('src/ui/Rules.h', 'struct Rule { int code; };\nvoid fill (const std::array<Rule, kRules>& rules);\n'), 0],
    // KWB-339: the plural in a name works on every instance
    ['KWB-339: refillSlotsFor is no selector', w('src/ui/Refill.h', 'void refillSlotsFor (const Note& note);\n'), 0],
    // KWB-362: two declared senses said with one shared name
    ['KWB-362: "SLOT 1 and SLOT 2 Gain", two declared senses', w('src/ui/Fx.h', '// the stage: two sweeps, SLOT 1 and SLOT 2 Gain\n'), 0],
    ['KWB-362: and a coordination of names no sense declares is still two instances', w('src/ui/Fx2.h', '// SLOT 1 and SLOT 2 Sweep get the arp\n'), 2],
    // KWB-335: an indexed array names its own concept
    ['KWB-335: bytes[1] to bytes[4] beside the word are the bytes\'', w('src/ui/On.cpp', 'void f() { slotOn (slot, bytes[1], bytes[2], bytes[3], bytes[4]); }\n'), 0],
  ];
}
