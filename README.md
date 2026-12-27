<p align="center">
  <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/hero.webp" alt="Claude Packs: a glowing Viking smith forges a page of code on an anvil, between shields marked Rules, Hooks, Skills and Checks and a synthesizer built as a longship, with an opened circuit board on the bench" width="100%">
</p>

# @thedecipherist/claude-packs

[![npm version](https://img.shields.io/npm/v/@thedecipherist/claude-packs)](https://www.npmjs.com/package/@thedecipherist/claude-packs) [View on npm](https://www.npmjs.com/package/@thedecipherist/claude-packs) | [GitHub](https://github.com/TheDecipherist/claude-packs) | [Releases](https://github.com/TheDecipherist/claude-packs/releases)

**Jump to:** [Getting started](#getting-started) | [Start here](#start-here) | [The full guide](#the-full-guide) | [What's new](https://github.com/TheDecipherist/claude-packs/blob/main/docs/whats-new.md#whats-new-in-20) | [Synths built with it](#synths-built-with-claude-packs) | [The mock-up studio](#featured-the-mock-up-studio) | [What's inside](#whats-inside)

AI coding agents make the same small mistakes again and again, and every fix costs a turn and tokens. claude-packs installs guardrails into a project's `.claude/` folder: **rules** that tell Claude Code how this kind of project is done, and **hooks** that refuse a bad write before it reaches the disk.

You install once. From then on Claude Code reads the rules and meets the hooks in every session, with nothing to run or remember. The files live in the repo, so the whole team gets them.

It works on a project in any language, on macOS, on Linux, and on Windows inside WSL (tested on WSL2 with Ubuntu 26.04). The machine needs Node 22, because the hooks run on it, and the project itself can be Rust, Python, Go, C++ or anything else.

## What's new in 2.0

2.0 makes the hooks fast. In 1.8.2 every tool call started Node again, loaded the hooks, ran them and threw it all away, and Claude waited for that on each call. Now one process per project stays up with every hook loaded, and a small Go program called `hook-proxy` carries each event to it and brings the answer back.


Claude waits through these on every call, so they add up over a session. This is a Node project. A synth project runs many more hooks and gains more: a Write went from 678 ms to 92 ms there. These are four jobs that come up all the time when building a synth, each timed from the prompt to the end of the turn:


That is the time Claude waits for the hooks, and nothing else: compiling and Claude's own thinking come on top. How it was measured, and what did not get better, is in [docs/whats-new-in-2.0.md](https://github.com/TheDecipherist/claude-packs/blob/main/docs/whats-new-in-2.0.md).

The full page: [What's new in claude-packs](https://github.com/TheDecipherist/claude-packs/blob/main/docs/whats-new.md).

## Synths built with claude-packs

Six of my own instruments and effects, each built by Claude Code inside a project the kit was installed in. Every picture is drawn by the plugin's own code, not a mock-up. Some are still in development, and their repos are private for now. Most open on the machine's own front panel, and an Edit layer on top of it shows every parameter on pages.

### Matrix-12

The Oberheim Matrix-12. The firmware of the main CPU and of the voice board is ported to C++ and checked byte for byte against a 6809 emulator running the real ROMs. The analogue voice is modelled from the schematics and the chips' data sheets. The Edit layer has six tabs, a modulation matrix of twenty routes you can draw as wires, and a rack of 30 kinds of effect.

<p align="center"><img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/matrix12/panel.webp" alt="Matrix-12: the front panel drawn in code, with the two displays, the page select diagrams and the keyboard" width="100%"></p>

| | |
|---|---|
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/matrix12/edit-sound.webp" alt="Matrix-12 Edit layer, SOUND: two oscillators, the filter with its fifteen modes, envelopes, LFOs, tracking and ramps"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/matrix12/edit-matrix-flow.webp" alt="Matrix-12 Edit layer, MATRIX in flow view: modulation sources wired to oscillators, filter and amplifier"> |
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/matrix12/edit-effects.webp" alt="Matrix-12 Edit layer, EFFECTS: a rack with chorus, delay, EQ and reverb, and the list of effects to add"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/matrix12/edit-presets.webp" alt="Matrix-12 Edit layer, PRESETS: the bank browser with categories, tags and a preview of the patch"> |

### V-Synth GT

The Roland V-Synth GT, from its OS 2.00 firmware. The firmware was read twice, first with the project's own tools and then in Ghidra, and each pass checked the other. The touch screen on the panel is the machine's own, drawn from that firmware. The Edit layer has eight pages with 604 controls over the 6,630 parameters a patch stores.

Ten instances of it open and playing at the same time in Ableton Live use only 30% CPU: [watch the video](https://www.facebook.com/share/v/1CkbGste9d/).

<p align="center"><img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/vsynthgt/panel.webp" alt="V-Synth GT: the front panel with the touch screen showing patch 001, the D Beam, the pad and the keyboard" width="100%"></p>

| | |
|---|---|
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/vsynthgt/edit-sound.webp" alt="V-Synth GT Edit layer, SOUND: oscillator, modulator, COSM filter and amplifier of one tone"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/vsynthgt/edit-modulation.webp" alt="V-Synth GT Edit layer, MODULATION: the matrix control and the multi step modulator"> |
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/vsynthgt/edit-effects.webp" alt="V-Synth GT Edit layer, EFFECTS: the routing, tone effect, chorus and reverb"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/vsynthgt/edit-presets.webp" alt="V-Synth GT Edit layer, PRESETS: the patch list and the tone list with their categories"> |

### Supernova II

The Novation Supernova II Pro-X rack. The voice and effects code is ported from the Rack OS V2.0 firmware one instruction at a time, and checked against an oracle. The Edit layer has eight pages that place all 455 parameters on 637 controls.

A couple of its sounds playing in Ableton Live: [watch the video](https://www.facebook.com/share/v/1GoKtLVDE4/).

<p align="center"><img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/supernova2/panel.webp" alt="Supernova II: the rack's front panel with its display and the oscillator, filter, LFO, envelope and effects sections" width="100%"></p>

| | |
|---|---|
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/supernova2/edit-sound.webp" alt="Supernova II Edit layer, SOUND: oscillators, filter, envelopes and LFOs"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/supernova2/edit-matrix.webp" alt="Supernova II Edit layer, MATRIX: every modulation depth in one grid"> |
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/supernova2/edit-effects.webp" alt="Supernova II Edit layer, EFFECTS: distortion, EQ, comb filter, routing, chorus, delay, reverb and pan"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/supernova2/edit-arp.webp" alt="Supernova II Edit layer, ARP: play settings, the sixteen steps of a pattern and the note options"> |

### Collider

The Source Audio Collider delay and reverb pedal, with five delays and seven reverbs. A translator turns the firmware's own DSP programs into C++ when the plugin is built, and a test holds that C++ to an interpreter of the same programs: 144 of 144 traces match with 0 samples different.

| | |
|---|---|
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/collider/editor.webp" alt="Collider: the pedal's face with its six knobs, the engine selector and the two footswitches"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/collider/edit.webp" alt="Collider Edit layer, SOUND: slot A with a delay, slot B with a reverb, and the routing between them"> |
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/collider/edit-presets.webp" alt="Collider Edit layer, PRESETS: the bank of 128 presets, the selected preset and the slot presets"> | |

### Bandwarp

My own design, not a copy of any hardware: a stereo filter effect. The sound goes through a drive section into one of five filters with up to five resonant peaks, then into a rack of 30 kinds of effect. Six LFOs, six envelopes, an envelope follower and pitch tracking move it.

<p align="center"><img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/bandwarp/panel.webp" alt="Bandwarp: the main panel with the twelve LFOs on the left, the filter curve in the middle, and the body and output cards on the right" width="100%"></p>

| | |
|---|---|
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/bandwarp/effects.webp" alt="Bandwarp, EFFECTS: a rack with reverb, chorus and compressor, and the list of effects to add"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/bandwarp/routing.webp" alt="Bandwarp settings, ROUTING: the signal flow as blocks in lanes that can be dragged"> |
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/bandwarp/modulation.webp" alt="Bandwarp settings, MODULATION: every LFO and envelope in one table with its destinations"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/bandwarp/morph.webp" alt="Bandwarp settings, MORPH: a pad that moves four controls at once, each with its own range"> |

### Sub 37

The Moog Sub 37, built from its OS 1.1.0 firmware. Where the owner's manual and the MIDI charts say which way a control goes, the firmware settles the law behind it. I also worked from photographs of my own Sub 37 and from oscilloscope measurements of its sound. It has 88 parameters, and the panel is measured off Moog's front-panel artwork. It has no Edit layer: like the machine, everything is on the panel.

<p align="center"><img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/sub37/panel.webp" alt="Sub 37: the front panel with the arpeggiator, two modulation buses, oscillators, mixer, filter and envelopes" width="100%"></p>

The names of the machines belong to their makers. None of these projects is affiliated with or endorsed by Oberheim, Roland, Novation, Source Audio or Moog.

## Featured: the mock-up studio

An image model draws an editor page for a synth, and it gets small things wrong. A label is spelled another way, a row grows an extra knob, a control the machine really has is missing. The mock-up studio is a small web page that runs on your own machine and keeps that in check. It reads the synth project's own census (every control the machine has) and its page plan, writes the image prompt for each editor page from them, checks the prompt, and generates the picture through the OpenArt MCP.

It is the skill `mockup-studio` in the `audio-core` pack, so every synth project that has the pack has it (the `synth-creator` configuration includes it). It is for anyone building a synth or an effects unit with Claude Code who wants edit-page pictures that match the machine, and who has an OpenArt account, because every picture costs OpenArt credits.

I built it for two reasons:

- **The prompt and the picture are held against the real controls.** Every control on a page is a row with its label, range, start value and manual source, and the prompt checks refuse a printed word that is no census name, section, setting or tab.
- **A fix touches one section.** Once a picture is approved and made the base, a change is an edit of that picture for ONE section with everything else kept pixel for pixel, so you stop re-rolling the whole page to fix one knob.

### Set it up

1. **Have the pack.** A project made with the `synth-creator` configuration has `audio-core`. Any other project takes it with `add audio-core`.
2. **Add the OpenArt MCP to Claude Code:**

   ```
   claude mcp add --transport http openart https://mcp.openart.ai/mcp
   ```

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

## Getting started

Claude Code on its own is fast, and it forgets. Each session starts cold, the same mistakes come back, code gets written twice, and "done" means it says it's done. The kit gives a project what a good team has:

- **Mistakes stop at the write.** A hook refuses a bad write before it reaches the disk, and says why. You don't find it in review, because it never landed.
- **Nothing gets written twice.** Copies, near copies and functions made again are refused, with what differs between them, so repetition turns into one template.
- **The project remembers.** The plan, the bugs and the decisions live in plain files in the repo, so a new session picks up where the last one stopped.
- **Every bug makes it stronger.** A bug starts with a test that fails for it, and the fix can become a check that refuses that mistake from then on.
- **"Done" gets measured.** A step finishes on a test or a number. A gate is seen to fail on a planted fault before anyone trusts it.
- **You can see what works.** Every call and refusal is logged, so you can tell which hooks earn their place.
- **It can build on its own.** Give it a work order and it runs session after session with nobody there, deciding as it goes and writing down every choice. A whole plugin, firmware map to finished panel, was rebuilt this way overnight.

There are three ways in:

| You have | Do this |
|---|---|
| A brand new idea | `new <name>` sets up the folders, the plan, the bug logs, git and the kit |
| An existing repo | `suggest`, then `init --auto`, then `scan` and `fix` for what is already wrong |
| A big job to hand over | `workorder <name>`, write the steps, and [let it build on its own](https://github.com/TheDecipherist/claude-packs/blob/main/docs/using.md#let-it-build-on-its-own) |

The commands are in [Start here](#start-here).

### From an idea to a finished app

Write the plan first, then the design, then hand both to Claude Code.

1. **Add the planner to claude.ai, once.** `npx @thedecipherist/claude-packs planner-skills --zip dist/` writes one zip per skill: `workorder-writer` (the interview), `start-a-build` (the hand-over), `ui-mockup` (the design pictures), and `design-a-preset` and `synth-cost` from their packs, as the build has them. Upload each in claude.ai ([Installing the skills in claude.ai](https://github.com/TheDecipherist/claude-packs/blob/main/docs/using.md#installing-the-skills-in-claudeai)). The planning half lives in claude.ai; no project installs these three.
2. **Write the work order in claude.ai, with Fable on High.** Say "I want to build a synth". The interview goes in nine stages, shown at every step: what you are making, what it does, what you have, how it looks, how it is built, the steps, the pictures, the check, the set-up. Every question is one of two: what are you making, and what makes it done. It researches between questions, recommends with every choice, turns the sounds you want into what the synth needs (`design-a-preset`), keeps a running cost against the CPU budget (`synth-cost`), starts from the kit's template (`plugin`, `rebuild` or `generic`) and writes the order's install block. Plan in claude.ai, not Claude Code: claude.ai is great at research, and Claude Code is eager to start coding.
3. **Make the design once the order is complete.** `ui-mockup` writes the prompt for each screen in bands, renders it with the OpenArt connector when claude.ai has it (else you take the prompt to [openart.ai](https://openart.ai)), with Nano Banana Pro, every picture 16:9, iterated until you like it, and approves a render only when it passes six checks: counts, depth, alignment, readability, live parts, clutter. The panel is never prototyped in HTML: the picture is the design, and the build draws it in code.
4. **Hand it to Claude Code.** `start-a-build` prints every command filled in: `new <name> --from <order>` (the kit installed from the order's install block), `workorder <name> --template <t>` for the runner files, the order saved over `docs/workorders/<name>/workorder.md`, the pictures in `design/reference/`, and `workorder check <name>`, which refuses an order that cannot finish. Then type `Run docs/workorders/<name>/PROMPT.md` in Claude Code, or [let it run on its own](https://github.com/TheDecipherist/claude-packs/blob/main/docs/using.md#let-it-build-on-its-own).

## See it work

A new Rust crate, and one command (the install prints more; this is the line that counts):

```
$ npx @thedecipherist/claude-packs init --auto
Packs: base, rust. 367 files managed, 34 rule paths refreshed.

$ git status --short
?? .claude/
?? .gitignore
?? CLAUDE.md
?? bugs.md
?? build.md
?? clippy.toml
?? docs/
?? workflow-bugs.md
```

Then Claude tries to write this into `src/parser.rs`:

```rust
pub fn parse(text: &str) -> u32 {
    text.parse::<u32>().unwrap()
}
```

The hook refuses it, and the file is never written. Claude gets this back:

```
BLOCKED by lesson-checks in src/parser.rs: this edit brings back a known bug.
  [rust-unwrap-in-library] A failure the caller could handle becomes a panic with no reason. Return it with `?`, or say why it cannot happen with `.expect("...")`.
      text.parse::<u32>().unwrap()
      see .claude/rules/rust-errors-are-returned.md
```

Claude reads the reason, returns a `Result`, and the write goes through. Nobody had to catch it in review.

## How you use it

**1. Install, once.** One command writes the rules and hooks into `.claude/`. The npm package is only the installer and updater: what does the work is the files it leaves in your project.

**2. Work as usual.** Use Claude Code the way you already do. It reads `.claude/` at the start of every session, and the hooks run on every write.

When a new version comes out, `update` brings it in. A new law waits until you [switch it on](https://github.com/TheDecipherist/claude-packs/blob/main/docs/hooks.md#what-an-update-switches-on).

## Start here

In a Node project, add the kit as a dev dependency, so the team gets the same version:

```
npm i -D @thedecipherist/claude-packs
npx --no-install @thedecipherist/claude-packs suggest      # which packs this project needs, and why
npx --no-install @thedecipherist/claude-packs init --auto  # install exactly that
npx --no-install @thedecipherist/claude-packs scan         # everything already wrong, on a copy of the project
npx --no-install @thedecipherist/claude-packs fix          # the scan as a work order: .claude/fix-plan.md
```

In any other project there is no `package.json` to add it to, so leave out `--no-install` and npx fetches the kit:

```
npx @thedecipherist/claude-packs suggest
npx @thedecipherist/claude-packs init --auto
```

Then tell Claude to work through `.claude/fix-plan.md`. The `fix-from-scan` skill says how.

A brand new project starts with `new <name>`: the house files, a git repo and the kit in one step. On an existing repo, the install adds the top-level folders your source is in to the layout, so the rules reach your code wherever it lives, and `folder-law` keeps new code inside those folders from then on.

`scan` is safe to run before installing anything: it works on a copy in a temp folder and never writes to the project. `suggest` only reads: file names, dependency and config files, and the README and docs of a project with no code yet.

## Install one pack

You don't have to take what `suggest` finds. Name the pack yourself:

| You want | Command |
|---|---|
| One pack, in a project with nothing installed yet | `init mongo` |
| Several packs at once | `init rust docker ci` |
| One more pack, in a project that already has the kit | `add docker` |
| A pack out again | `remove docker` |
| A stack's whole set | `init rust-app` (see [Presets](https://github.com/TheDecipherist/claude-packs/blob/main/docs/packs.md#presets)) |
| To see what there is | `list` |

Each of these goes after `npx @thedecipherist/claude-packs`, or `npx --no-install @thedecipherist/claude-packs` where the kit is a dev dependency.

A few things are worth knowing:

- **`base` always comes too.** It holds the hooks that run every pack's checks, so no pack works alone. `writing` and `hook-proof` come with every configuration as well.
- **A pack has to fit the project's configuration.** `add` refuses one that doesn't, and lists what fits. `config <name>` switches.
- **In a folder with no code yet,** name the configuration, or the kit has to guess it from the pack: `init mongo --config node`. In a project with code, `init <pack>` uses the configuration `suggest` finds.

## What's inside

<!-- generated:inside:start -->
40 packs hold 356 rules, 365 lesson checks, 74 hooks and 161 skills, with 8 configurations to start a project from.

- **356 rules**: how this kind of project is done, read by Claude in every session. [Every rule](https://github.com/TheDecipherist/claude-packs/blob/main/docs/rules.md)
- **365 lesson checks**: patterns that refuse an edit bringing back a bug the house already met. [Every check](https://github.com/TheDecipherist/claude-packs/blob/main/docs/checks.md)
- **74 hooks**: code that runs on Claude's tool calls and refuses a bad write before it reaches the disk. [Every hook](https://github.com/TheDecipherist/claude-packs/blob/main/docs/hooks.md)
- **161 skills**: step-by-step procedures Claude loads for one job. [Every skill](https://github.com/TheDecipherist/claude-packs/blob/main/docs/skills.md)
- **40 packs**: the bundles that carry them. [Every pack, configuration and preset](https://github.com/TheDecipherist/claude-packs/blob/main/docs/packs.md)
<!-- generated:inside:end -->

## The full guide

- [What's new](https://github.com/TheDecipherist/claude-packs/blob/main/docs/whats-new.md): what changed in 2.0, its speed against 1.8.2, and every rule, hook and skill added since.
- [Packs, configurations and presets](https://github.com/TheDecipherist/claude-packs/blob/main/docs/packs.md): every pack, what each one adds, and how to share your own.
- [Commands](https://github.com/TheDecipherist/claude-packs/blob/main/docs/commands.md): every command, grouped by what it is for.
- [The hooks](https://github.com/TheDecipherist/claude-packs/blob/main/docs/hooks.md): what runs when Claude writes code, and what each hook refuses.
- [Using the kit](https://github.com/TheDecipherist/claude-packs/blob/main/docs/using.md): what a project keeps, the status line, letting it build on its own, claude.ai, questions.

## Credits

The kit learned from [superpowers](https://github.com/obra/superpowers) (MIT), mddkit and MDD, Vercel's Web Interface Guidelines (MIT), Anthropic's frontend-design (Apache 2.0), Impeccable (Apache 2.0), taste-skill and imagegen-skills (MIT), for Rust from [BeautifulRust](https://github.com/morganlinton/BeautifulRust) (MIT) and [rust-skills](https://github.com/leonardomso/rust-skills) (MIT), and for Postgres from [squawk](https://squawkhq.com/docs/rules) (MIT and Apache 2.0), [strong_migrations](https://github.com/ankane/strong_migrations) (MIT), [pg-aiguide](https://github.com/timescale/pg-aiguide) (Apache 2.0) and the PostgreSQL wiki's [Don't Do This](https://wiki.postgresql.org/wiki/Don't_Do_This). [packs/ui-craft/SOURCES.md](https://github.com/TheDecipherist/claude-packs/blob/main/packs/ui-craft/SOURCES.md) says what came from each UI source.

## Disclaimer

The kit is provided as is, with no warranty, and what you build with it is yours to answer for. It ships no firmware, manuals or recordings: you must have the right to use every source a project reads. Reverse engineering in the kit is for learning and interoperability; check the law and the licences that apply to you before you use anything you learn from someone else's code, and never copy it. Tools the kit points to, Ghidra among them, are other people's projects under their own licences, and their output is a claim to prove, not a fact. Product names belong to their owners. This is not legal advice. The full text is in [DISCLAIMER.md](https://github.com/TheDecipherist/claude-packs/blob/main/DISCLAIMER.md).

## License

MIT. See [LICENSE](https://github.com/TheDecipherist/claude-packs/blob/main/LICENSE).
