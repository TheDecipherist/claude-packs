<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# preset-name-no-brand

`preset-name-no-brand`, a lesson check of the `sound-design` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/sound-design/checks/preset-name-no-brand.json)

A preset name ships with the product: a machine, brand or artist name in it is a claim the product cannot make, and the gate's rule 8 names the sound, never its source. Measured on the house banks: 1 hit in 2,086 Tabula presets (a recipe named for an electric piano brand), 0 in 167 Stellix presets.

The rule it holds: [presets-are-named-and-neutral](../../rules/sound-design/presets-are-named-and-neutral.md).

It reads `**/*.tabula`, `**/bank/**/*.json`, `**/banks/**/*.json`, `**/presets/**/*.json`, `data/bank/**/*.json`, leaving out `**/build/**`, `**/out/**`, `**/node_modules/**`, `**/_deps/**`.

## The pattern

Flags `im`.

```
^name=.*\b(?:Moog|Minimoog|Roland|Korg|Yamaha|Oberheim|OB-?X[a8]?|Juno|JP-?8000|DX-?7|TB-?303|TR-?[89]0[89]|Sylenth|Novation|Arturia|Elektron|Waldorf|PPG|CS-?80|Alesis|Ensoniq|Kawai|Casio|Rhodes|Wurlitzer|Wurli|Hammond|Mellotron|Solina|Steinway|Fender|Lexicon|Eventide|Vangelis|Kraftwerk)\b|"name"\s*:\s*"[^"\n]*\b(?:Moog|Minimoog|Roland|Korg|Yamaha|Oberheim|OB-?X[a8]?|Juno|JP-?8000|DX-?7|TB-?303|TR-?[89]0[89]|Sylenth|Novation|Arturia|Elektron|Waldorf|PPG|CS-?80|Alesis|Ensoniq|Kawai|Casio|Rhodes|Wurlitzer|Wurli|Hammond|Mellotron|Solina|Steinway|Fender|Lexicon|Eventide|Vangelis|Kraftwerk)\b
```

## Refused

```
name=R130  SLEEPER RHODES
```

## Passes

```
name=R130  SLEEPER TINES
```
