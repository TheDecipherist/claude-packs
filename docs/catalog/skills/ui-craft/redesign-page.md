<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# redesign-page

`redesign-page`, a skill of the `ui-craft` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/ui-craft/skills/redesign-page/SKILL.md)

> Use when asked to redesign, restyle or review an existing page or screen.

Always do:
1. Record the before: run the project, screenshot it at every width, and take its measurements (`prove-page`). Read the code: the framework, the styling method, the components, and what must survive: routes, forms, data, behaviour, the brand's own assets.
2. A review stops here: critique the screenshots (`page-critique`), list the findings with their measurements, and name the three changes that would move it most.
3. Keep the stack, the content and what works. No framework or styling migration; check the dependency file before adding anything.
4. Work in order of biggest effect for least risk: type, colour, the frame (margins, section rhythm, a title and headings), states (hover, focus, loading, empty, error), then the stock components.
5. Prove it: measure again, compare before and after at every width, click through every link, form and menu that worked before, and report both sets of measurements side by side.
6. Say first whether the work is to preserve or to overhaul. Keep routes (slugs), nav labels, form field names, analytics events, the logo and legal copy as they are, unless the user approves a change.

Never do:
- Change behaviour during a restyle.
- Report a redesign without the before.
