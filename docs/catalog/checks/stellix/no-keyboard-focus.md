<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-keyboard-focus

`no-keyboard-focus`, a lesson check of the `stellix` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/stellix/checks/no-keyboard-focus.json)

Stellix 3a: no dropdown, button or readout ever takes keyboard focus; QWERTY always plays.

The rule it holds: [stellix-deterministic-world](../../rules/stellix/stellix-deterministic-world.md).

## The pattern

Flags ``.

```
setWantsKeyboardFocus\s*\(\s*true|grabKeyboardFocus\s*\(|setMouseClickGrabsKeyboardFocus\s*\(\s*true
```

## Refused

```
presetBox.setWantsKeyboardFocus (true);
```

## Passes

```
presetBox.setWantsKeyboardFocus (false);
```
