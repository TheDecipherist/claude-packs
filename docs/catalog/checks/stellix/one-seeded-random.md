<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# one-seeded-random

`one-seeded-random`, a lesson check of the `stellix` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/stellix/checks/one-seeded-random.json)

Stellix rule 4: formulas by default; the only randomness is the world's one seeded generator (RANDOM, 6.6). No other random call may exist in the engine, the world or the drawing.

The rule it holds: [stellix-deterministic-world](../../rules/stellix/stellix-deterministic-world.md).

, leaving out `@seeded_random`, `**/tests/**`.

## The pattern

Flags ``.

```
(?<![\w.])(?:std::)?(?:s?rand|random|drand48|lrand48|arc4random(?:_uniform)?)\s*\(|\b(?:random_device|mt19937(?:_64)?|minstd_rand0?|default_random_engine|ranlux\w+|knuth_b)\b|\b\w+_distribution\b|\bjuce::Random\b|(?<![\w:])Random\s*(?:::|\w+\s*[;({=])|\bgetSystemRandom\b|\bSecRandomCopyBytes\b|\bRAND_bytes\b
```

## Refused

```
float jitter = juce::Random::getSystemRandom().nextFloat();
std::mt19937 g (42);
std::uniform_real_distribution<float> d (0, 1);
uint32_t v = arc4random_uniform (8);
```

## Passes

```
float jitter = world.seeded().next01();
auto n = randomSource.next(); int operand (int); bool israndom;
inline float hash (int i) { return std::sin (float (i) * 12.98f) * 43758.5f; }
```
