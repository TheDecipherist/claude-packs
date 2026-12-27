<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-find

`no-find`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/no-find.mts)

Refuses `find`, `bfs`, `fd`, `locate` and `mdfind` unless the user's prompt asks for one: every location is named in the order and the layout

no-find (PreToolUse, Bash; 1.8.2): no searching the disk for a file. The user: "we need a hook that stops using find. there would never be a good reason for using find unless it is explicitely told to do so. Locations should always be defined in anything that is in workorders". A BANDWARP agent on the Mac ran `find / -name QwertyPlayer.h` for a file the order lists in ~/projects/synthcore: 1.8 TB, 435% CPU for a minute and a half, the fan loud, the load at 28 (KWB-154). Refused, as a command anywhere in the line (past wrappers: `timeout 60 find`, `xargs find`): find, gfind, bfs, fd, fdfind, locate, mlocate, plocate, mdfind. Allowed when the user's prompt that started the turn asks for one by name ("use find to ..."). The refusal says where to look instead: the order's sources and the project's own Glob and Grep. The worked example of the hook contract (typescript order W4, docs/workorders/typescript/briefs/W4-hook.md): `hook(event, ctx)` returns its Verdict, reads nothing of the process, and its worktree case is data beside its selftest.

## When it runs

- PreToolUse, on `Bash`
