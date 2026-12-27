# The mock-up studio

Part of the [claude-packs README](../README.md).

An image model draws an editor page for a synth, and it gets small things wrong. A label is spelled another way, a row grows an extra knob, a control the machine really has is missing. The mock-up studio is a small web page that runs on your own machine and keeps that in check. It reads the synth project's own census (every control the machine has) and its page plan, writes the image prompt for each editor page from them, checks the prompt, and generates the picture through the OpenArt MCP.

It is the skill `mockup-studio` in the `audio-core` pack, so every synth project that has the pack has it (the `synth-creator` configuration includes it). It is for anyone building a synth or an effects unit with Claude Code who wants edit-page pictures that match the machine, and who has an OpenArt account, because every picture costs OpenArt credits.

I built it for two reasons:

- **The prompt and the picture are held against the real controls.** Every control on a page is a row with its label, range, start value and manual source, and the prompt checks refuse a printed word that is no census name, section, setting or tab.
- **A fix touches one section.** Once a picture is approved and made the base, a change is an edit of that picture for ONE section with everything else kept pixel for pixel, so you stop re-rolling the whole page to fix one knob.

### Set it up

1. **Have the pack.** A project made with the `synth-creator` configuration has `audio-core`. Any other project takes it with `add audio-core`.
2. **Add the OpenArt MCP to Claude Code** with `claude mcp add --transport http openart https://mcp.openart.ai/mcp`.
3. **Sign in.** Run `/mcp` in Claude Code, pick `openart`, and sign in. OpenArt asks for your account in the browser (OAuth). There is no key to copy and no environment variable, unless the server itself asks for one.
4. **Load the tools.** Restart the session, or reconnect the server in `/mcp`, so the `openart_*` tools show up.
5. **Open the studio.** In the synth project, run `/mockup-studio`.

At the start the skill looks for five tools: `openart_generate_image`, `openart_model_list`, `openart_model_form_get`, `openart_model_cost` and `openart_creation_wait`. If they are deferred it searches for them. If they are missing it says so in one line, with the `claude mcp add` command, the sign-in and the restart. The studio still runs without them: the census, the prompts and the checks work, and generation waits until the tools are there.

The studio needs the census first. It reads `docs/editor/census.md` and `docs/editor/pages.md` (steps 1 to 3 of `design-the-edit-layer`), `design/shape.json` for how many of each instance a page has, and `data/params.csv` for which controls are mapped. The census may carry the optional columns `label`, `start` and `param`. Each of these places can be moved under `"mockup"` in `.claude/layout.json`.

Then Claude runs `node .claude/tools/mockup.mjs start` and gives you the address it prints, with its token in it. Open that in a browser.

Before your first click, Claude posts OpenArt's own lists to the studio: `openart_model_list`, then `openart_model_form_get` for each Nano Banana model (and any model you name). That spends no credits. The studio offers only models, aspects, sizes and qualities that came from those lists, and it refuses a setting the model does not have.

### What you see

**The pages.** The left side lists every page from the page plan, plus any web page you add. Each shows how many controls it has, how many you have marked as seen in a picture, how many prompt checks fail, and how many pictures are approved or waiting for you.

**The control table.** Each page lists its controls by section, one row each:

- the label as it will be printed, and the census name
- the kind, the range and where the control should start
- the source, the manual page or table the row came from
- mapped or not, from `data/params.csv` (by name, or by the census's `param` column)
- whether the approved picture shows it: you mark each control as shown, missing or wrong

**The prompt, in sections.** A page prompt is built from six parts: the main style (the medium, the colours as measured `#RRGGBB` values, the materials), the header, the tabs, the main part (the sections and their controls), the footer, and the hard rules. The style, header and hard rules are shared by every page, and one page can override them. The tabs, main and footer belong to the page. The first version of each is written from the census. Every save you make is a new version with a note, and none is lost. The assembled prompt sits next to its checks, and the studio also writes the prompt to `docs/editor/prompts/mockup/<page>.md` before it shows it.

**The checks.** Built in: `colours`, `invented-label`, `full-name`, `label-length`, `repeated-label`, `uncounted-row`, `value-box`, `gloss`, `arrows`, `negation`, `dash`, `missing-control`, `section-missing` and, for an edit, `edit-scope`. A project can use its own checker instead (`"mockup": { "check": "<command>" }`, given the prompt in `$MOCKUP_PROMPT_FILE` and the page in `$MOCKUP_PAGE`), or switch a built-in one off with `"off"`, with the reason written in its decisions. When a check fails you fix the prompt.

**Web pages.** "Add a web page" makes a page with its own parts, drawn as a tall 9:16 full-page capture.

### How a click reaches OpenArt

An MCP tool can only be called by Claude in the session, never by a web server. So the page does not call OpenArt. A click queues a job, and the Claude session works the queue:

1. Claude runs `node .claude/tools/mockup.mjs watch` as a background job. It ends the moment the page queues a job (or says `idle` when its timeout runs out, 3000 seconds by default), and prints the job.
2. Claude does what the job says with the OpenArt tools and posts the answer back with `mockup.mjs done`, or `mockup.mjs fail` with the reason, which the page then shows.
3. Claude starts `watch` again.

**Every generation shows its cost first.** A click asks for the cost: Claude calls `openart_model_cost` for that model, aspect, size and quality, and the page says "This spends about N OpenArt credits" and waits. Only a confirmation of that number queues the picture. The server refuses a generation whose cost it does not know, or whose confirmation names another number, so your credits are spent only on your click.

**The reference picture is attached for you.** A page prompt attaches the one approved picture you marked "Use as style picture", alone. Until there is one, the first picture is made from the words alone. An edit attaches the page's approved base. Claude sends the job's prompt exactly as written, with OpenArt's prompt enhancer off.

**Approve, decline, regenerate.** Each picture shows its model, aspect, size, quality and credits, and the exact prompt it was made from. Approve or decline it, or regenerate it with the same prompt and settings. An approved picture can be made the page's base ("Make base") or the style picture.

**Edits of one section.** With a base, the edit form takes a section and the change. It writes the edit prompt ("Change ONLY the section headed ..., everything else stays pixel for pixel"), checks it, and then goes through the same cost and confirmation.

**The defaults.** An edit page is 16:9 at 4K on the newest Nano Banana model OpenArt lists (the model's own id, from the list, never one written into the kit). A web page is 9:16 at 2K. If a model has no 4K, the studio takes the nearest size it does have. You can change the model, aspect, size and quality of any picture, from OpenArt's own lists.

### What is saved where

- **In git:** the state file `docs/editor/mockup.json` (every version of every part, and each picture's exact prompt, settings, references, credits and verdict) and the prompt documents in `docs/editor/prompts/mockup/`. Commit them by name after a session of work.
- **Out of git:** the pictures, in `design/reference/mockup/`. Keep that folder in `.gitignore`.

The studio listens on 127.0.0.1 only. Every call needs the token from the address that `start` printed, and a request whose Host is not this machine is refused, so no other page open in your browser can drive it.

### The commands

`node .claude/tools/mockup.mjs <command>`, with `--dir <project>` when you are not in the project:

| Command | What it does |
|---|---|
| `start [--port N]` | Starts the studio in the background and prints its address |
| `stop`, `status` | Stops it (the state is saved), or says whether it runs |
| `watch [--timeout S]` | Waits for the next job and prints it |
| `done <job> --credits N` | Answers a cost job |
| `done <job> --url U` | Answers a generation with each picture's address, or `--file F [--url U]` for files already on disk |
| `fail <job> "<why>"` | Marks a job failed, with the reason shown on the page |
| `models <file>` | Posts OpenArt's models, sizes and qualities |
| `style <picture> [--url U]` | Uses a picture on disk as the style picture |

You will mostly not type these. Claude runs them, and you work in the browser.
