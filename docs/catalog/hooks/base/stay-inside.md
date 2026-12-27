<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# stay-inside

`stay-inside`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/stay-inside.mts)

Stops the session (`continue: false`, the call denied) when a call writes outside the project and outside every other git repository: /tmp and loose folders are work that left the kit's laws; another project (the kit, the reference library) is updating it and passes

stay-inside: a write outside the project is refused, with what to do instead (2026-11-25; it used to stop the session, which taught nothing and left the user to restart the work). The kit's laws judge only what is inside the project, so a write anywhere else is work that left them: supernova2's overnight run wrote 260 times under /tmp (scripts, lists, results), judged by nothing (KWB-next, 2026-11-14). The user: "a write outside the project means that claude decided it didnt want to follow our rules and somehow escaped". A write into another project (a folder inside another git repository: the kit, the reference library, the machine catalog) is updating that project and passes; inside-the-project judges another checkout of this same repository. Anything else, /tmp included, is refused (exit 2): the call never runs, and the reason names what to do instead (`insteadOf`). Writes are a write tool's path, and every file a shell command writes (lib/shell-writes.mts: redirects, heredocs, cp, mv, tee, rm, touch, sed -i ...). /dev/* is no file. One more place passes, only with the owner's yes written in the layout: the build's own plugin copy for a host gate (auval finds only an installed component), `guards.stayInside.pluginCopies` naming each bundle, and a write passes only into `~/Library/Audio/Plug-Ins/Components` or `VST3`, at or inside a bundle so named (KWB-next, WB-10). And a note in Claude Code's own memory folder for this project passes (`isOwnMemoryNote`). node stay-inside.mjs --selftest

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
