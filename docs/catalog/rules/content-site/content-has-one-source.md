<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A page has one source, and what is built from it is never edited

`content-has-one-source`, a rule of the `content-site` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/content-site/rules/content-has-one-source.md)

Always do:
- Keep one source for each page, and generate the rest: HTML, the index, the sitemap, the feed.
- Regenerate the sitemap in the build, so a new page cannot be left out.
- Keep URLs stable. A renamed page gets a redirect, in the same change.
- Keep tutorial files and sample code in a folder scans can tell from the project's own.

Never do:
- Edit generated HTML by hand, or keep two folders with the same article under different slugs.
- Change a published URL without a redirect.
