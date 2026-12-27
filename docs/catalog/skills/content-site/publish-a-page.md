<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# publish-a-page

`publish-a-page`, a skill of the `content-site` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/content-site/skills/publish-a-page/SKILL.md)

> Use when adding or renaming an article, a blog post or a public page.

Always do:
1. Write the source, and build the page from it. Never edit the built HTML.
2. Check the head: title, description, canonical, Open Graph image, structured data.
3. Size and compress every image.
4. Run the build, so the index, the sitemap and the feed include it.
5. For a rename, add the redirect in the same change.
6. Open the page at phone width, and read it once as a stranger.
7. Run the `humanize` skill on the text.

Never do:
- Publish with a placeholder image or description.
- Reuse a slug for different content.
