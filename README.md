<p align="center">
  <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/hero.webp" alt="Claude Packs: a glowing Viking smith forges a page of code on an anvil, between shields marked Rules, Hooks, Skills and Checks and a synthesizer built as a longship, with an opened circuit board on the bench" width="100%">
</p>

# @thedecipherist/claude-packs

[![npm version](https://img.shields.io/npm/v/@thedecipherist/claude-packs)](https://www.npmjs.com/package/@thedecipherist/claude-packs) [View on npm](https://www.npmjs.com/package/@thedecipherist/claude-packs) | [GitHub](https://github.com/TheDecipherist/claude-packs) | [Releases](https://github.com/TheDecipherist/claude-packs/releases)

**Jump to:** [Getting started](#getting-started) | [Start here](#start-here) | [The full guide](#the-full-guide) | [What's new](#whats-new-in-20) | [Changelog](#changelog) | [Synths built with it](#synths-built-with-claude-packs) | [The mock-up studio](#featured-the-mock-up-studio) | [What's inside](#whats-inside)

AI coding agents make the same small mistakes again and again, and every fix costs a turn and tokens. claude-packs installs guardrails into a project's `.claude/` folder: **rules** that tell Claude Code how this kind of project is done, and **hooks** that refuse a bad write before it reaches the disk.

You install once. From then on Claude Code reads the rules and meets the hooks in every session, with nothing to run or remember. The files live in the repo, so the whole team gets them.

It works on a project in any language, on macOS, on Linux, and on Windows inside WSL (tested on WSL2 with Ubuntu 26.04). The machine needs Node 22, because the hooks run on it, and the project itself can be Rust, Python, Go, C++ or anything else.

## What's new in 2.0

2.0 makes the hooks fast. In 1.8.2 every tool call started Node again, loaded the hooks, ran them and threw it all away, and Claude waited for that on each call. Now one process per project stays up with every hook loaded, and a small Go program called `hook-proxy` carries each event to it and brings the answer back.

The measurements, how the Go proxy works and everything added since 1.8.2: [What's new in claude-packs](https://github.com/TheDecipherist/claude-packs/blob/main/docs/whats-new.md).

## Changelog

The last five releases: what was added, changed, fixed and made faster.

<!-- generated:changelog:start -->
**2.1.47** (2026-12-30)

- Added: base, git-guard: credential.helper store, and an echo, printf, cat or tee of a token into git's config or a credentials file, are refused (KWB-627)
- Fixed: base, git-guard: a push of a branch whose name holds a word such as config is no longer refused as a token stored in a config file (KWB-627)
- Fixed: base, git-guard: the end-of-session check asks only for a push the guard itself takes; one it would refuse is told to the user instead (KWB-627)

**2.1.46** (2026-12-30)

- Added: audio-core: `design/time.json`, the time destinations manifest every audio project keeps (each timed parameter and block: rhythm or timbre, host then internal then MIDI, divisions, default, probe); `init` writes it and its first probe into a new project and `doctor` fails an audio project without them (KWB-625).
- Added: audio-core: the tool `sync-probe`: the project renders a case, the kit judges it in audio at the clock's absolute beats (90, 120, 140 BPM, a tempo change with no click, a transport jump, internal, MIDI clock, a planted dead clock) (KWB-625).
- Fixed: audio-core: sync was rules without enforcement, and is now built in and gated: `time-law` refuses a timed part with no row or a rhythm block off the one clock, `time-gate` refuses a landing or a release without a passing probe for every rhythm row; both are on by default. An existing project: write `design/time.json` (a row for every timed parameter and block), name its renderer under "render", run `sync-probe.mjs --all`, commit the reports, and put each rhythm block on `core::CoreHost` (KWB-625).

**2.1.45** (2026-12-30)

- Added: cpp pack: the rule `cpp-generators-declare-their-inputs` and the tool `build-idle`, which judges a built Ninja folder: every generator has `restat` and declares its script and imports, a build with nothing changed does nothing, one touched file is one compile (KWB-616).
- Fixed: synth-creator pack, `buildq`: a build of a project with `CONFIGURE_DEPENDS` globs is sized (the glob check runs first), links are not counted, and a build with no work starts at once and takes no cores (KWB-615).
- Fixed: `inside-the-project`, `clean`, `worktree add`: a process working in a worktree is seen on a machine whose process list is over 1 MB (KWB-622).
- Fixed: `clean`: each tracked content is read once, only worktrees with something to clear are judged, it says what it is reading, stops at 60 s with nothing deleted, and one run at a time (KWB-617).
- Fixed: global `version-pin-guard`: a copy of a dependency file into a git-ignored folder pins nothing (KWB-618).

**2.1.44** (2026-12-30)

- Fixed: A flaw in how packs were installed, now fixed (1 of 3): `update` held back every hook added to a pack after a project was set up and said so in one quiet line, so projects ran without gates the kit had while the gates' rules and libraries looked installed. Now `update` ends red and `doctor` fails until each held-back hook or check is switched on (`update --all`, or `enable`) or declined with a reason (`"declined"` in layout.json) [KWB-610]
- Fixed: A flaw in how packs were installed (2 of 3): a synth could be set up without the synth-creator pack, so its laws never ran. Now a project with `juce_add_plugin` for a synth or MIDI input, or `guards.instrument` in layout.json, always gets the synth-creator configuration with audio-core, instrument-shell, midi and sound-design (and reverse-engineering for a reproduction), and `doctor` fails a synth without them [KWB-613]
- Fixed: A flaw in how packs were installed (3 of 3): `check-before-doing` and `learn-as-you-go` took a fault as prevented when the kit's version held the fix, without checking that the fix ran in the project, so fixed faults came back and nothing said so. Now prevented means running: the lookup and `doctor` say which `kit:` prevention is not on, and how to switch it on [KWB-611]
- Fixed: `inventory`: every hook, check, rule and skill of the installed packs that the project does not run, and why [KWB-610]
- Fixed: After updating an existing project: run `update`, then `inventory`, and `update --all` to bring it level. The gates that now come in, and the report each asks for, are in the next line [KWB-610]
- Fixed: Gates now on by default, in existing projects too, with the report each asks for: `app-proof` (fresh reports of the launched app before a step is ticked or landed), `chart-first` (the module chart committed before source is written), `coupling-gate` (a coupling map, and `couplings: checked` before a finish or landing), `crash-gate` (a passing crash test before a landing or release), `cpu-gate` (a fresh CPU report within budget before audio code lands), `census-first` (docs/editor/census.md before an edit-layer image prompt), `speed-plan-first` (docs/speed-plan.md before engine source), `settings-layer` (the standard settings layer), `release-lock` (locked at the first release). See docs/decisions.md [KWB-612]
- Fixed: audio-core, `make-dev-signing.sh`: codesign uses the identity's key with no dialog (`set-key-partition-list`); it had asked for the login password at every build. A machine whose identity was made before this needs `security set-key-partition-list -S apple-tool:,apple:,codesign: -s -l "Local Dev Signing" ~/Library/Keychains/login.keychain-db` once [KWB-614]

**2.1.43** (2026-12-30)

- Added: base, lesson checks with an exact fix (`sh-rm-guarded`, `no-crlf-in-scripts`): a Write or Edit only they would refuse is corrected and let through, and the writer is told what changed; anything that needs judgement is still refused [KWB-603]
- Added: The project's CLAUDE.md block gains "Right the first time": the refusals met most often, each with its rule and a passing form, for the hooks and checks installed [KWB-604]
- Added: base, `refusal-watch` hook (on in every project): once a session, the mistakes refused 3 or more times in 7 days with the fix they call for, hooks judged wrong with no log entry, and the unjudged refusals with the command that marks them [KWB-607]
- Added: `logs mark` takes several ids at once [KWB-607]
- Changed: Rotated logs stay plain for 14 days, then move to `.claude/logs/archive/<month>/`, a gzip per file, checked byte for byte before the plain copy goes; every reader reads both; the kit deletes no log, and `clean` says how to delete archives by hand [KWB-606]
- Optimized: `logs` reads a rotated log once and keeps its totals: on 800 MB of logs, over two minutes became 4 s, then 1 s [KWB-605]

Every release: [CHANGELOG.md](https://github.com/TheDecipherist/claude-packs/blob/main/CHANGELOG.md).
<!-- generated:changelog:end -->

## Synths built with claude-packs

Seven of my own instruments and effects, each built by Claude Code inside a project the kit was installed in. Every picture is drawn by the plugin's own code, not a mock-up. Some are still in development, and their repos are private for now. Most open on the machine's own front panel, and an Edit layer on top of it shows every parameter on pages.

### AN1x

The Yamaha AN1x, from 1997. This one runs the synth's own OS 1.04 firmware. The H8/300H CPU and the two YSS236 tone chips run on cores I wrote for my reference library, and the effects chip is rebuilt from what the firmware sends it. None of Yamaha's ROM ships with it: the plugin loads the firmware image of an AN1x you own. My own AN1x is wired to the same Mac, so Claude Code records the real unit and the plugin playing the same notes and logs every difference, patch by patch. The Edit layer has eight pages, with the control matrix, the free EG, a 3D view of the scene morph and a 16-step sequencer.

<p align="center"><img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/an1x/panel.webp" alt="AN1x: the front panel drawn in code, with the knob bank, the display, the program buttons, the edit matrix and the keyboard" width="100%"></p>

| | |
|---|---|
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/an1x/edit-sound.webp" alt="AN1x Edit layer, SOUND: both VCOs, sync and FM, the filter and envelope graphs, the scene morph in 3D, the LFOs, mixer, VCF and VCA"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/an1x/edit-modulation.webp" alt="AN1x Edit layer, MODULATION: the sixteen routes of the control matrix per scene, the common matrix and the route in the display"> |
| <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/an1x/edit-effects.webp" alt="AN1x Edit layer, EFFECTS: the variation effect, the EQ, delay and reverb, the dry:wet per scene and the routing"> | <img src="https://raw.githubusercontent.com/TheDecipherist/claude-packs/main/docs/synths/an1x/edit-arp.webp" alt="AN1x Edit layer, ARP/SEQ: the arpeggiator, the play effect, the sequence settings and the sixteen steps of the step sequencer"> |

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

How to set it up, what you see, how a click reaches OpenArt and what is saved where: [The mock-up studio](https://github.com/TheDecipherist/claude-packs/blob/main/docs/mockup-studio.md).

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
40 packs hold 366 rules, 365 lesson checks, 80 hooks and 164 skills, with 8 configurations to start a project from.

- **366 rules**: how this kind of project is done, read by Claude in every session. [Every rule, each on its own page](https://github.com/TheDecipherist/claude-packs/blob/main/docs/rules.md)
- **365 lesson checks**: patterns that refuse an edit bringing back a bug the house already met. [Every check, each on its own page](https://github.com/TheDecipherist/claude-packs/blob/main/docs/checks.md)
- **80 hooks**: code that runs on Claude's tool calls and refuses a bad write before it reaches the disk. [Every hook, each on its own page](https://github.com/TheDecipherist/claude-packs/blob/main/docs/hooks.md#every-hook)
- **164 skills**: step-by-step procedures Claude loads for one job. [Every skill, each on its own page](https://github.com/TheDecipherist/claude-packs/blob/main/docs/skills.md)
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
