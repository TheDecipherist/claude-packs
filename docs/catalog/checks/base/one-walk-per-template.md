<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# one-walk-per-template

`one-walk-per-template`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/one-walk-per-template.json)

A test that presses, clicks or drags every instance of one template repeats the same behaviour hundreds of times and proves nothing more than one press does. Walk one instance of each template and every one-off; prove the rest with a read of the table that each is built from its template and wired. One every-instance pass that only proves each is hooked through its input path is allowed, and is not this: name it so, apart from the walks.

The rule it holds: [test-the-template-once](../../rules/base/test-the-template-once.md).

It reads `**/gates/**`, `**/probes/**`, `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/*_test.*`, `**/e2e/**`, leaving out `**/build/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
(?:for\s*\([^;\n]*?(?::|\bof\b|\bin\b)\s*(?:await\s+)?[^;\n]*?(?:\b(?:controls|ctls|kDefs|kPanel|widgets|knobs|sliders|buttons)\b(?:\(\))?|\.all\(\))\s*\)|for\s*\([^;\n]*;[^;\n]*<\s*[\w:.>-]*(?:kControls|kCount|(?:controls|ctls|kDefs|kPanel|widgets|knobs|sliders|buttons)\.size\(\)|(?:controls|ctls|kDefs|kPanel|widgets|knobs|sliders|buttons)\.length)[^;\n]*;[^)\n]*\)|\b(?:controls|ctls|kDefs|kPanel|widgets|knobs|sliders|buttons)\.forEach\()(?![^}\n]{0,300}?\.id\s*===?(?!=))(?:\s*\{[^}]{0,300}?|[^;}]{0,300}?)\b(?:press\w*(?:\.push_back|\.push)?|click\w*|drag\w*|hover\w*|tap)\s*\(
```

## Refused

```
for (const auto& c : L.controls) if (c.visible) pressIds.push_back(c.id);
for (const b of buttons) {
  await b.click();
}
for (int i = 0; i < ctl::kCount; i++) pressAt (centreOf (i));
buttons.forEach((b) => b.hover());
```

## Passes

```
for (const auto& c : L.controls) if (c.id == id) pressAt (c.box.getCentre());
for (const d : kDefs) assert (d.bind != nullptr);
await buttons[0].click();
for (const row of table) expect(row.template).toBe('knob');
```
