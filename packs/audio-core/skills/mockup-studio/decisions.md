# The mock-up studio's decisions {#decisions}

Each decision with the user's own words, and the reason. KWB-525 in the kit's workflow-bugs.md is the feature's entry.

## d-1 The studio, as the user asked for it {#d-1}

The user, 2026-12-26: "Claude we need a proper mockup ui designer skill. What it could be: A skill that starts a small web server. The user connects. The user should be able to see prompts for each edit page they are making. The pages should show the real control mappings from the manual. What's on each tab/page. Is it mapped. What is the controls values. Where should the control start. And see what is done and accurate. [...] The user must be able to see all the prompts generated for each image and be able to change the prompt and regenerate and select when an image is approved or declined. And regenerate declined images if they want to. The mcp should be able to automatically attach the reference images needed for each prompt. The user should be able to modify the 'main prompt' that has things like colors and overall design. Prompt sections should be separated like header, main, tabs, footer, pages etc. It should be a fully interactive website to generate mockups for a synth."

So: a page list; per page the census's controls (label, census name, kind, range, start value, source, mapped by `data/params.csv` or a `param` column, and a verdict per control on whether the approved picture shows it); the parts `style` (the main prompt), `header`, `tabs`, `main`, `footer`, `rules`, each with every version and its note; the assembled prompt with its checks; the pictures with approve, decline, regenerate, "make base", "use as style picture"; the edit-a-picture form.

## d-2 Clicks reach the MCP through a job queue the session works {#d-2}

An MCP tool is called only by Claude in the session; a web server cannot call it. Considered: the server calling OpenArt's HTTP API itself (needs a key the user does not have: the server is signed in by OAuth inside Claude Code, and the user said "All we have to do is tell the user to install the mcp server and sign in and it works"); a hook driving Claude (hooks cannot start a turn). Chosen: the server queues each click as a job in its state; `mockup.mjs watch`, run by the session as a background job, ends as soon as a job is queued (a long poll on the server, with its own timeout), so the session is woken by the job ending, calls the OpenArt tools, and answers with `mockup.mjs done`. The server is the only writer of the state; the command reaches it over HTTP on 127.0.0.1 with the token.

## d-3 Generation spends the user's credits only on their click, after the cost is shown {#d-3}

Every generation is two steps: the click asks the cost (`openart_model_cost`, kept per model, aspect, size, quality and action), the page shows the credits, and only a confirmation of that very number queues the generation. The server refuses a generation whose cost is unknown or whose confirmation names another number (test `mockup-server.test.mts`).

## d-4 Defaults: 16:9, the newest Nano Banana, 4K for edit pages; 9:16 for web pages {#d-4}

The user: "The defaults should be 16:9, nano banana 3, 4K for edit pages. And for web pages it's the big 9:16 format 'check if that's the long form'", and "Nano banana 3 was just released and openart has it as a choice now so it is there." The model's id is taken from `openart_model_list`, never written here: the newest Nano Banana model the list holds (its number, Pro counted between 2 and 3 because the user's ui-mockup skill rates Pro above 2 for printed text). 9:16 is the long form: the user's ui-mockup skill draws a web page as "A FULL-LENGTH SCROLLING PAGE CAPTURE ... tall portrait canvas", 9:16, at 2K, its size for a design reference; the studio keeps 2K for web pages. Every setting is shown and changeable per picture from the server's own lists.

## d-5 One base picture, then edits of one section {#d-5}

The CS6x rounds of 2026-12-26: a picture regenerated whole re-rolls everything, so after one base picture is approved every fix is an edit-a-picture prompt scoped to one section, everything else pixel for pixel; colours named from the attached picture; one reference image per prompt; the approved style picture attached to every later page; every printed word in double quotes; a label repeated in a section makes the model add rows. The edit form writes the CS6x's edit template; the checks hold the rest.

## d-6 Where things live {#d-6}

The state `docs/editor/mockup.json` and the prompt documents `docs/editor/prompts/mockup/` are text and go in git (write-an-image-prompt rule 7: saved before shown, every version kept). The pictures go in `design/reference/mockup/`, git-ignored, as design-the-edit-layer step 7 keeps references. layout.json `"mockup"` moves any of them.

## d-7 The project's checker, or the kit's {#d-7}

When layout.json `"mockup": { "check" }` names a command, it judges each prompt (given `$MOCKUP_PROMPT_FILE`, `$MOCKUP_PAGE`; exit 0 passes, each output line a fault). Otherwise the kit's built-in checks run, made from the CS6x's `tools/check_edit_layer.py` and write-an-image-prompt's rules; `"off"` turns one off for a project whose layout the check does not fit (the CS6x groups envelope sections under one heading, so `section-missing` is off there).
