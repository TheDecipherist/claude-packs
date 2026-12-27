<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A gate never moves the user's cursor or posts input to the desktop

`gates-never-move-the-cursor`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/gates-never-move-the-cursor.md)

A press, a drag or a key a gate sends is a component event, given to the window's own peer. A gate that warps the system cursor (`Desktop::setMousePosition`) or posts an OS event takes the user's mouse while they work, quiet run or not (KWB-428: seven gates did, and the user's cursor jumped).

Always do:
- Deliver every gesture as a synthesized component event to the window's peer (JUCE `ComponentPeer::handleMouseEvent` and `handleKeyPress`, a browser's dispatched event, a framework's own test hooks), so the toolkit's hit test decides what it reaches.
- When a part reads the display's pointer (a button's "mouse is over"), bring the toolkit's own pointer there with a move event at the peer, and wait until the window has heard it: never warp the system cursor.
- Prove it in the run: read the system cursor's position before and after a whole gate run and say it is the same.

Never do:
- Call `Desktop::setMousePosition`, `MouseInputSource::setScreenPosition`, `CGWarpMouseCursorPosition`, `CGEventPost`, `CGDisplayMoveCursor`, `SetCursorPos`, `SendInput`, `mouse_event`, `XTestFakeMotionEvent` or `XWarpPointer` from a test; run `osascript`, `cliclick` or `xdotool` from one. `gate-never-moves-the-cursor` refuses a test source that does.

## Check
`gate-never-moves-the-cursor` (lesson check) refuses the calls above in a test source, with a planted example seen red.
