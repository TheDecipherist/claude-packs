<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Images are sized and light, and big files stay out of git

`media-is-sized`, a rule of the `content-site` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/content-site/rules/media-is-sized.md)

Always do:
- Give every image `width` and `height`, so the page does not jump.
- Lazy load what is below the fold, and serve modern formats.
- Keep large media in object storage or a release, out of the repo.

Never do:
- Commit a working screenshot or a debug dump (`repo-litter` refuses them).

## Check
`img-has-size`.
