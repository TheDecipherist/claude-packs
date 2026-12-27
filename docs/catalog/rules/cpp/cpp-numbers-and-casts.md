<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Numbers have names, and casts come after the range check

`cpp-numbers-and-casts`, a rule of the `cpp` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/cpp/rules/cpp-numbers-and-casts.md)

Always do:
- Name a number that means something, with its unit, as a `constexpr`. A formula's own coefficients may stay, with their source.
- Use `std::numbers` for mathematical constants.
- Check a computed float is finite, clamp it, then cast it.
- Count loops with integers, and compute the value from the count.

Never do:
- Cast a float to an integer before its range is known.
- Write through a `const_cast`.

## Check
`cpp-clamp-before-cast`, `cpp-numbers-pi`, `cpp-no-const-cast`, `cpp-no-float-loop-counter`.
