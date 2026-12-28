<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# mockup-studio

`mockup-studio`, a skill of the `audio-core` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/audio-core/skills/mockup-studio/SKILL.md)

> Use when making a synth's edit-layer or web-page mock-ups with an image model, or when the user asks for the mock-up studio or for edit-page pictures through OpenArt. Also /mockup-studio.

The studio is a small web server on this machine (`node .claude/tools/mockup.mjs`). The user sees each page's controls from the census (mapped or not, range, start value, source, whether the approved picture shows it), edits the main style prompt and each section's prompt (header, tabs, main, footer, rules) with every version kept and the checks shown, and approves, declines or regenerates the pictures. An MCP tool can only be called by Claude in the session, so the page never calls OpenArt: a click queues a job, and this session works the queue with the OpenArt tools. The decisions behind it are in `decisions.md` beside this file.

Always do:
1. **Check the OpenArt tools first.** Look for `openart_generate_image`, `openart_model_list`, `openart_model_form_get`, `openart_model_cost`, `openart_creation_wait` (ToolSearch "openart" when they are deferred). When they are missing, tell the user in one line: add the server with `claude mcp add --transport http openart https://mcp.openart.ai/mcp`, sign in with `/mcp` (OpenArt asks for the account in the browser; no key or env var unless the server asks for one), then restart the session or reconnect in `/mcp`. The studio still runs without them: prompts, checks and the census work, and generation waits for the tools.
2. **Have the census first.** The studio reads `docs/editor/census.md` and `docs/editor/pages.md` (design-the-edit-layer steps 1 to 3; optional census columns `label`, `start`, `param`), `design/shape.json` for instance counts and `data/params.csv` for what is mapped. Places and options in layout.json `"mockup"`: `census`, `pages`, `state`, `images`, `synth`, `maker`, `check` (the project's own prompt checker, given `$MOCKUP_PROMPT_FILE` and `$MOCKUP_PAGE`), `exempt`, `maxLabel`, `off` (built-in checks a project turns off, with the reason in its decisions).
3. **Start it with one command** and give the user the address it prints (with its token): `node .claude/tools/mockup.mjs start`. It binds 127.0.0.1 only. `stop` ends it; `status` says whether it runs.
4. **Post OpenArt's own lists before the first click** (no credits are spent): `openart_model_list`, then `openart_model_form_get` for each Nano Banana model and any model the user names; write `[{ "id", "name", "aspects", "resolutions", "qualities" }]` from the forms into a file under the project's git-ignored scratch folder and run `mockup.mjs models <file>`. Never write a model, size or quality the server did not list.
5. **Work the queue while the user is in the page.** Run `node .claude/tools/mockup.mjs watch` as a background job: it ends when the page queues a job (or says `idle` at its timeout) and prints the job. Do what the job says, answer it, and start `watch` again. Each job:
   - `cost`: `openart_model_cost` for the job's `settings` (model, aspect, size, quality, one image) and `action`; answer `mockup.mjs done <job> --credits <n>`. The page shows the number and generates only when the user confirms it.
   - `generate`: `openart_generate_image` with the job's `prompt` exactly as given, the job's settings, one image, `autoEnhancePrompt` false; `action` `text2image`, or `image2image` with each of the job's `references` attached by its `url` (the address OpenArt gave that picture). Wait with `openart_creation_wait` (or poll `openart_creation_get`), then `mockup.mjs done <job> --url <each result url>`. A reference with no `url` (a picture from disk): use OpenArt's upload tool when the server lists one, else `fail` the job saying so.
   - `models`: step 4, then `mockup.mjs done <job>` is not needed: posting the models closes it.
   - Anything that goes wrong: `mockup.mjs fail <job> "<why>"`; the page shows the reason.
6. **Keep the defaults the user set**: an edit page 16:9 at 4K on the newest Nano Banana model OpenArt lists (Nano Banana 3 where the list has it, its id from the list); a web page the tall 9:16 full-page capture. The page shows the model, aspect, size and quality for each picture, changeable from OpenArt's own lists.
7. **Work the house's way of making pictures.** One base picture per page; once it is approved and made the base, every fix is an edit-a-picture prompt scoped to ONE section, everything else pixel for pixel (the page writes it and checks it). The first approved picture the user marks "Use as style picture" is attached, alone, to every later page prompt. Colours are measured hex values from the attached picture. Every printed word is in double quotes; a label repeated in one section makes the model add a row. The checks (`colours`, `invented-label`, `full-name`, `label-length`, `repeated-label`, `uncounted-row`, `value-box`, `gloss`, `arrows`, `negation`, `dash`, `missing-control`, `section-missing`, `edit-scope`) show beside the prompt; fix the prompt, not the check.
   **Name no hardware maker.** A prompt the studio sends names no maker of the hardware and asks for no logo (`no-maker-name-printed`); the studio refuses such a prompt itself, whatever the project's checker says, and a census row that only records the photo's logo is never put on a page.
8. **Keep the record.** The state (`docs/editor/mockup.json`: every version of every part, each picture's exact prompt, settings, references, credits and verdict) and the prompt documents (`docs/editor/prompts/mockup/<page>.md`, `<!-- audience: outside -->`) belong in git; the pictures stay in `design/reference/mockup/`, git-ignored. Commit the state by name after a session of work.

Never do:
- Call `openart_generate_image` for a picture the user did not click and confirm in the page: their credits are spent only on their click, after its cost is shown.
- Change, shorten or "improve" a job's prompt, or let OpenArt's prompt enhancer rewrite it.
- Attach more than the job's references, or chain a declined picture as a reference.
- Leave the server running at the end of the work without saying so: say it runs, or stop it.

## Output
The address of the running studio, whether the OpenArt tools are there (with the one-line fix when not), and after each job: what it was, the credits it cost, the picture's id.

## Files beside it

- [decisions.md](../../../../packs/audio-core/skills/mockup-studio/decisions.md)
