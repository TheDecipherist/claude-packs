<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# The URL holds the state, and a destructive action can be taken back

`url-holds-the-state`, a rule of the `ui-craft` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/ui-craft/rules/url-holds-the-state.md)

Always do:
- Keep filters, tabs, pagination and open panels in the URL, so a view can be shared, reloaded and reached with Back.
- Use real links for navigation, so Cmd-click and middle-click work.
- Give a destructive action a confirmation that names what dies, or an undo window.
- Send focus somewhere sensible on a route change, and keep a sticky header from covering what has focus.

Never do:
- Navigate from `onClick` on something that is not a link.
- Delete on one click with no way back.
