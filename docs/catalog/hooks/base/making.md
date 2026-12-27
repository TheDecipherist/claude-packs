<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# making

`making`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/making.mts)

Asks what is being made and what it reuses

making: before anything is built, what is being made and the shape of every concept it touches (claude-packs 0.9.0 item 6; KWB-1). A UserPromptSubmit hook: the same short text goes in front of every prompt, under 80 words, exactly The user's content: what are you making; each concept you touch and its shape from design/shape.json; a new concept gets its row first; a brief naming an instance is wrong by definition; used more than once, one function, parameterized, and where it lives. The answer is a `making:` line in the step's In progress entry in build.md (making-check reads it). When the prompt itself names an instance of a many concept, one line more: "you named X: building for all <shape>, X is the reproduction". Nothing else is added. A judge on the hook contract (typescript order W4): it says its text and writes nothing. node making.mjs --cost       the text's size per turn (doctor prints it) node making.mjs --selftest

## When it runs

- UserPromptSubmit
