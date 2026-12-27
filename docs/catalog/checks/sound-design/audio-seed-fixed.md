<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# audio-seed-fixed

`audio-seed-fixed`, a lesson check of the `sound-design` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/sound-design/checks/audio-seed-fixed.json)

An unseeded source makes two renders differ, and every measurement then carries noise.

The rule it holds: [meter-before-engine](../../rules/sound-design/meter-before-engine.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
\bstd::random_device\b|\bsrand\s*\(\s*(?:std::)?time\s*\(|\bjuce::Random::getSystemRandom\s*\(|\bjuce::Random\s+\w+\s*;
```

## Refused

```
std::mt19937 rng{std::random_device{}()};
```

## Passes

```
std::mt19937 rng{kNoiseSeed};
```
