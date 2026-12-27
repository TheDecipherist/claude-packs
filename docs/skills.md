# Skills

Part of the [claude-packs README](../README.md). Written by `node scripts/counts.mts` from the packs: 161 skills in 26 packs.

**admiral**

- `drive-a-session-through-admiral`: Use when a Claude Code session on another machine must be driven, watched or kept in step through AdmiralMCP, when that machine's channel will not connect, or before sending it an instruction

**audio-core**

- `audit-the-panel`: Use when a panel is built or rebuilt and every control must be accounted for, or before a panel is called complete, or when a page looks finished but some controls may do nothing
- `copy-and-prove`: Use when code is taken from another house synth into this one, a fresh copy must be measured against its source, or a ported part sounds different from where it came from
- `design-the-edit-layer`: Use when designing a synth's edit layer (an editor that shows every parameter) or writing the AI image prompts for its pages, before the first prompt is written
- `editor-frame-bench`: Use when an editor feels slow, a load or a control lags, a change touches drawing, timers or what a write or a load updates, or before calling a drawn page finished
- `juce-realtime-audit`: Use when a realtime-safety audit is due, after a crackle, dropout, xrun or CPU spike, or before merging changes to anything reachable from processBlock
- `measure-tone`: Use when an oscillator, shaper, HEAT/BIT stage, filter or effect is new or changed, or a sound is harsh, buzzy, metallic, thin or has DC
- `mockup-studio`: Use when making a synth's edit-layer or web-page mock-ups with an image model, or when the user asks for the mock-up studio or for edit-page pictures through OpenArt
- `new-panel-control`: Use when adding a control to a panel or page, or changing what an existing control does
- `prove-control`: Use when a control is added, renamed, re-ranged or removed, or before calling a control's step or bug done
- `review-a-panel`: Use when a panel is finished and about to be called done, at the closing review of a rebuild or a plugin, or when a brief sends a run to the house's list for a panel
- `spread-voices-over-cores`: Use when one core cannot hold a synth's worst block (cpu-gate refuses, or the CPU benchmark is over budget on one thread), or when voices, chips or parts are to render on worker threads
- `synth-cost`: Use when asking whether a synth design is too heavy, how many voices a machine can run, what an oscillator, filter, unison or effect costs, or whether effects should be per oscillator or global
- `trace-parameter`: Use when a control sounds wrong, reads wrong, zips, jumps or does nothing

**base**

- `add-lesson-check`: Use when a bug was just fixed, when a mistake repeats, or when the user says to make sure something never happens again
- `analyse-reference-look`: Use when a page, a screen, an editor or a layer is to be built or rebuilt from a reference picture, a mock-up or an existing screenshot, before any of it is drawn
- `chip-search`: Use when a chip, a processor, a part number, a data sheet or a manual comes up, before reading or converting one, or when asked what a part does, where it is used, or which parts are like it
- `find-the-cause`: Use when something is broken, failing, flaky or slow and the cause is not yet known, or when a second fix for the same symptom is about to be tried
- `fix-from-scan`: Use when a scan has finished and its findings are to be fixed, or when asked to fix everything the kit found in a project
- `land-branch`: Use when a work branch is finished, when its gate went green, or when asked to merge, land or ship a branch
- `latest-versions`: Use when starting a new project, or adding, choosing, pinning or upgrading any library, tool, compiler, runtime, SDK, GitHub Action or container image
- `learn-as-you-go`: Use when a bug or fault was just logged and the hook says it looks like a repeat of an earlier entry, when a mistake repeats, or before closing a bug that needs a prevention
- `load`: Use when about to start a test run, a build, a fuzzer, an install or an agent, or a wave of agents, or when the machine is slow, the load is high, or a brief says to ask before a heavy command
- `make-it-a-template`: Use when template-law refuses a write, when scan lists repeated code, or when about to write something the project already has in another shape
- `new-project`: Use when starting a new project, when the kit has just been added to a repo, or when code needs a folder the layout does not have
- `pdf-to-md`: Use when a PDF has to be read or searched, when converting a PDF to Markdown, or when a manual, datasheet, schematic or spec arrives as a PDF
- `pick-tests`: Use when a change is ready to check, before running any test, or when a test run is about to take minutes
- `pressure-test-skill`: Use when a skill, rule or agent is new, was just rewritten, or keeps being ignored or misfiring
- `prove-instances-identical`: Use when a container type (slot, oscillator, layer, lane, band, worker) is added or changed, when a step touched one instance, or before calling such a step done
- `run-a-workorder`: Use when starting a work order, leaving one running, or changing one that is running
- `start-from-a-workorder`: Use when starting a new app, product or rebuild, when a work order or a design image is handed over to build from, or when asked to start building from a plan
- `test-quietly`: Use when running any test, gate or check, when a test opens a window, a browser or an app, or when a test run took focus or popped up on the user's screen
- `workflow-bugs`: Use when something in the way the work is done goes wrong (an agent, a brief, a hook, the build queue, a test run, a tool), before fixing it
- `write-a-workorder`: Use when a project or a large piece of work should be built with nobody there, when planning work across many sessions, or when writing or changing a work order
- `write-an-image-prompt`: Use when writing or revising a prompt for an AI image model
- `write-the-readme`: Use when a product's UI is finished, when a work order reaches its README step, or when asked to write or redo a README

**content-site**

- `publish-a-page`: Use when adding or renaming an article, a blog post or a public page

**cpp**

- `build-preflight`: Use when a C or C++ project is about to have its first build, in a new worktree, when its CMake setup changes, when a build seems slow, or when compile-cache refused a build
- `cpp-extract-template`: Use when template-law refuses C++ code, when scan lists repeated C++, or when copying a C++ class, lambda or block to change it

**docker**

- `docker-diagnose`: Use when a container will not start, exits non-zero, is OOM-killed, cannot reach another service, a port conflicts, a build fails, an image is bloated, or Docker disk is full

**dynamic-data**

- `design-a-definition`: Use when designing an entity, a field, a screen or a generic admin in a definition-driven system, or when a CMS needs a new kind of thing

**gpu-painter**

- `gpu-capture`: Use when a planet, glow, traveller or text renders wrong, or GPU time is high and the frame bench alone doesn't show why
- `gpu-frame-bench`: Use when the space stutters or feels slow, after painter or shader changes, or before merging GPU work
- `gpu-golden-check`: Use when any painter, shader or look change is made, and before calling visual work done
- `gpu-golden-update`: Use when the user confirms a visual change is intended and asks to update the golden images
- `gpu-lifecycle-stress`: Use when how the view, surface, device or render thread start or stop is changed
- `painter-hover-state`: Use when a control, handle, tab, list row, key or button is added or changed in a drawn UI, when a user says something does not react under the mouse, or when a hover gate is written or fails

**hook-proof**

- `prove-a-hook`: Use when a hook is new or changed, when a hook seems not to fire, or when something a hook should refuse got through

**http-api**

- `change-an-api`: Use when changing what a route accepts or returns, when removing or renaming a field, or when a client needs something a published version does not give
- `secure-a-route`: Use when adding or changing an HTTP route, a webhook, or anything that reads a record by an id from a request

**instrument-shell**

- `gates-from-commit-one`: Use when starting a new instrument, or when asked what gates a unit needs
- `hit-the-painted-control`: Use when a control seems not to respond, or when proving a panel works
- `join-the-rack`: Use when a plugin's standalone is built and ready for the owner to open, when can-the-user-open-it passes, or when a unit's rack row is missing, out of date or opens the wrong app
- `prove-hidden-is-idle`: Use when a layer, a pop-up, a settings page or a full-panel page opens over a panel, when the panel's CPU use is high while it looks still, or when proving `hidden-under-a-layer-is-idle`

**midi**

- `clock-probe`: Use when adding sync to a unit, when a delay or LFO should follow tempo, or when a clock test passes and the unit may still be deaf
- `does-it-sync`: Use when deciding whether a machine or unit can be slaved, or how it should sync
- `find-the-division-table`: Use when a machine's note divisions (1/4, 1/8T, dotted) must be found in its firmware or read from its manual, and put in the right order
- `midi-from-firmware`: Use when a machine's MIDI manual or chart is missing or doubted and its firmware is open, to find which MIDI messages it honours from its receive handler
- `vendor-sysex`: Use when a machine's sysex dump, patch file or request message is read, written or sent, or a checksum, address or nibble-split value does not decode

**multi-tenant**

- `prove-tenant-isolation`: Use when a route, a query or a role in a multi-tenant system is added or changed, or when asked whether one customer can reach another's data

**nginx**

- `waf-rollout`: Use when a web app or API is about to be deployed or exposed publicly, or when asked whether to put a WAF in front of something

**postgres**

- `postgres-safe-migration`: Use when writing a migration for a table that holds data, when changing a column, adding a required column, an index or a constraint, or when a pg- check refuses a migration

**python**

- `python-extract-template`: Use when template-law refuses Python code, when scan lists repeated Python, or when copying a Python file, class or block to change it

**reverse-engineering**

- `absolute-scale-from-firmware`: Use when register words or table entries must become Hz, seconds or dB with no ear to judge, or when a firmware equate (A4 = 440), a printed range or a delay maximum is found
- `attribute-the-record`: Use when a stored patch's bytes are to be mapped to the running parameters, when a sysex spec, receive or bulk-dump handler or packer is found, or before a stored offset is named
- `bank-census`: Use when a law seems wrong, when presets sound alike or too dark, or before calling a filter or level law finished
- `boards-from-photos`: Use when a machine has no public service manual, schematic or parts list, when the search for one came back empty, or when its chips, crystals, converters or output stage have to be found without one
- `byte-reach`: Use when a patch decode needs a progress number, or when asking how much of a stored record is still unmapped
- `carve-a-bank`: Use when factory banks are to be cut out of a flash or ROM image whose record layout is known or guessed, before any bank count is stated
- `decode-a-tape`: Use when a factory bank or program exists only as cassette audio (a digitised tape, a WAV of a tape dump), before any byte of it is read
- `diff-the-revisions`: Use when more than one build, version or revision of one machine's firmware is in hand, before disassembly, or when a version label may be wrong
- `file-a-factory-bank`: Use when a factory bank, a sysex dump of presets, a patch library or a sound set arrives for a machine, or when a project needs a machine's factory sounds, before the file is read or copied anywhere
- `file-a-service-manual`: Use when a service manual, service notes, a schematic set or a parts list arrives for a machine, before its sheets or chips are read, or to ask which of its chips the library holds
- `file-into-the-catalog`: Use when a reverse-engineered oscillator, filter, envelope, LFO or effect is finished, before its step is ticked, and the project's layout.json names a synth catalog
- `find-a-sequence`: Use when stored music (a pattern, a demo song, a sequencer ROM) must be found in an image and proven
- `find-a-table`: Use when a table of values (a curve, a rate list, a pointer array, a tuning table) must be located in a firmware image and only its values, its shape or its size are known
- `find-the-base`: Use when the load address of an image, bank or blob is unknown, when jump targets and strings do not line up, or when a bank is relocated, mirrored or banked
- `find-the-checksum`: Use when a disk, tape or container carries a check value whose algorithm is unknown, before any record is called valid or any check is guessed
- `find-the-init-patch`: Use when a rebuild needs its INIT (initial, default, basic) patch, when the manual names a key combination that loads one, or before a new-patch default is written for a reproduction
- `find-the-reset`: Use when a rebuild's engine is to load patches, when a recalled patch carries state from the last one (an LFO phase, a glide), or before an engine's reset-before-apply is written
- `find-the-timer`: Use when a stored time, rate, delay or LFO speed must be given a unit, when a crystal, timer reload, counter chip or interrupt vector is found in firmware, or before any time law is fitted
- `gather-sources`: Use when starting work on a machine, or before disassembling anything
- `identify-the-cpu`: Use when an image's processor is not yet proved, when a vendor name or board photo is the only evidence for the CPU, when a listing looks plausible but wrong, or before a disassembler is chosen
- `manual-is-fully-covered`: Use when the firmware pass is done and the build is about to be called complete, to check that every parameter, page and message the manual names is accounted for
- `map-the-io`: Use when a firmware's writes to unknown addresses must be named, a chip select or port map is unclear, or a hardware register has no documentation
- `menu-map`: Use when mapping where each parameter is reached on the machine, when a control has no byte in the patch map, or before building effects or a panel from a decoded record
- `names-first`: Use when starting on a firmware image, an OS update or a sysex dump, before any disassembly, or when a table or a record has no name yet
- `place-a-bit-field`: Use when a field's byte or bit position in a record is not settled by the documents, when two readings of a layout both look plausible, or when a field's width seems to change
- `profile-the-bank`: Use when a carved bank of patch records is about to have its offsets attributed, when a record stride or count is unknown, or when an attribution needs checking against the corpus
- `prove-a-disassembler`: Use when a house disassembler has been written from a CPU manual, when a disassembler's opcode table changes, or before its listing is trusted for a naming or a law
- `re-deliverables`: Use when closing a machine, or when asked what a finished reverse-engineering leaves behind
- `re-toolchain`: Use when a work order or a reverse engineering of firmware starts, when its processors are named, or before a disassembler, an interpreter, an emulator or an oracle is written or chosen
- `read-a-circuit-diagram`: Use when a schematic, circuit diagram or service-manual sheet has to be read, when a sound or a behaviour has to be traced to parts, or when the chips on a board need their datasheets read
- `read-a-floppy-image`: Use when a synth OS or bank arrives as a floppy disk image, before its files are listed or any file is read
- `read-a-fuse-map`: Use when a PAL or GAL fuse map (a JEDEC file) is in hand and the logic it holds is to be read, before any equation is written
- `read-a-patch-book`: Use when a printed patch book (a chart of drawn knobs per program) is the only or the checking source for a bank, before its settings are turned into values
- `read-a-plugin-preset`: Use when another plugin's preset file or bank format is to be decoded as a source of patches, before any field is named
- `read-a-screen-image`: Use when a manual, a service manual or a photo shows the machine's own screen (a play or edit page, a menu, a test-mode page, an LCD), or before building a screen, a page or a menu of the rebuild from one
- `read-an-analog-host`: Use when the firmware belongs to an analog-voice synth whose CPU (Z80 class) only streams control voltages to a DAC, and the sound's laws are not in any DSP code
- `read-the-dsp-program`: Use when a DSP program must be found, carved or read, when a host-interface register block or program-download loop appears in the firmware, or when an effect structure is decided
- `read-the-formatter`: Use when a parameter's unit, range or curve must be chosen, a display routine is found, or a manual screenshot shows a value to match
- `sample-roms`: Use when a machine has sample or wave ROMs to assemble and decode
- `source-checklist`: Use when starting to rebuild a machine, when new source material arrives, before calling a step or the sound finished, or when asked whether everything has been read
- `trace-the-builders`: Use when a record's fields have to become engine coefficients, when a parameter's law, slot or scaling is unknown, or when the factory restore, builders or task table must be found
- `triage-the-dump`: Use when a .bin, EPROM dump, flash image, OS update or sample ROM is opened for the first time, before any name search or disassembly, or when an image repeats or is half blank
- `tripwire-the-law`: Use when a law, a coefficient or a formula that has a source is about to change

**rust**

- `rust-extract-template`: Use when template-law refuses Rust code, when scan lists repeated Rust, or when copying a Rust function, impl or module to change it
- `rust-port`: Use when porting code to Rust from another language, or rewriting a module in Rust
- `rust-review`: Use when reviewing Rust code, a Rust diff or a crate before it lands, or when asked whether Rust code is sound or idiomatic

**shell**

- `shell-extract-template`: Use when template-law refuses shell code, when scan lists repeated shell, or when copying a script to start another

**sound-design**

- `bank-coverage`: Use when a bank is generated or finished, or when a control may never be varied across the bank's programs
- `bounce-a-plugin`: Use when audio is to be rendered from a VST3 with no DAW, when an engine is compared with a plugin or emulator, when a law is fitted against a plugin, or when a plugin will not load or plays silence
- `categorise-a-factory-bank`: Use when a decoded factory bank has no categories of its own, when its programs must be filed as Pad, Bass, Lead and so on, or when a bank's Other share is large
- `choose-observable`: Use when writing a probe, when a measurement is noisy, or when deciding what audio can prove a behaviour
- `compare-a-bank-on-the-unit`: Use when the user owns the real instrument and it is connected to this machine, and every voice of a bank has to be played on it and in the plug-in the same way, logged per voice and fixed by cause
- `compare-to-the-machine`: Use when an engine's sound has to be checked against the real instrument, when a recording or video of the machine exists, or when asked whether a build sounds like the original
- `derive-preset-values`: Use when a bank's values are to be filled and the firmware may not hold them, when a decode shows 0 percent wet across a bank, or when values come from a manual's names and keywords
- `design-a-preset`: Use when designing, tuning, naming, reviewing or shipping a preset, patch, program, bank or INIT, asking how to make a kind of sound, or asking what a synth needs to make one
- `generate-a-recipe`: Use when a new patch recipe for a kind of sound is to be generated from statistics of real patches, or when a generated bank sounds alike, repeats itself or drifts from what real patches do
- `identify-a-parameter`: Use when a stored byte or a parameter's meaning is unknown and its audible effect is to be found by rendering, before it is named in a table
- `measure-a-filter`: Use when a filter's corner, slope or resonance is to be fitted or checked from renders of an emulator, a recording or the rebuild
- `measure-a-law`: Use when fitting or checking a law against a machine or a reference recording
- `measure-a-modulation-effect`: Use when the delay, the modulation or the width of a chorus, flanger, phaser or ensemble is to be read from its audio, or when such an effect is compared with a recording
- `measure-an-envelope`: Use when an envelope's stages, a filter sweep's timing or a note's onset are to be read from renders, or when an arp's onsets are counted
- `measure-reverb`: Use when measuring or calibrating a reverb or a decay time
- `measure-unison-detune`: Use when the detune of a unison or super saw stack is to be read from a render or a recording, or when a fitted detune comes out as zero
- `prove-choices-differ`: Use when a choice control (a waveform, a mode, an algorithm or a curve selector) is added or its options change
- `read-the-bank-for-a-missing-term`: Use when a rebuilt bank sounds dark, bright or alike though each probe passes, or when a stored byte that is zero at rest may hide a term the engine lacks
- `set-the-level-for-a-unit-run`: Use when a unit is about to be recorded in a run, or the gain, volume or chain has changed
- `set-up-a-unit-for-measuring`: Use when the user asks for a real hardware unit to be measured or recorded, or a run needs one, before the first take and again when the cables, ports, rate or interface settings change
- `spread-probe`: Use when presets sound alike, when a bank is finished, or when an algorithm list is built

**stored-text**

- `render-stored-text`: Use when a page shows text from a database, when markdown, code or line endings look wrong on a page, or when stored-text checks refuse a write

**synth-creator**

- `build-step`: Use when work begins on a step of a synth's build.md, when a step's "done when" may be met, when a session starts or ends in a repo with a build.md, or when asked where the build is
- `build-through-the-queue`: Use when about to compile, run ctest, or run a program from a build folder, or when build-guard refused a command
- `can-the-user-open-it`: Use when a visible change is about to be called done, when the user is to open or launch the plugin or app, or when a build did not seem to change what runs
- `generate-the-machine-docs`: Use when a synth's reference documents (parameters, modules, routes, diagrams) are to be written, or when one drifted from the engine

**tui**

- `build-tui`: Use when building or changing an interactive terminal UI (Ink + React, or raw-mode Node with @clack/prompts), or when a TUI shows ghost or repeated content, a blank screen after resize, a divider stuck at the old width, or a terminal left in a broken state after exit

**ui-craft**

- `app-screen`: Use when building or changing an application screen, a dashboard, an admin or analytics view, settings, an inbox or a list screen
- `build-from-reference`: Use when a screenshot, mockup or design image is the source for a page or component, or when asked to match or copy a look
- `chart-choice`: Use when a screen needs a chart or a figure, or a chart looks wrong, cluttered or unclear
- `hover-state`: Use when a button, link, tab, row, card or any clickable element is added or changed in the web app, when something does not react under the mouse, or when a hover gate is written or fails
- `page-critique`: Use when judging a rendered page, when a page feels generic or flat, or when design-review needs a deeper pass on a marketing or landing page
- `prove-page`: Use when a project has UI code and no page gate, when doctor asks for gates.a11y, or when a page needs proof before it ships
- `redesign-page`: Use when asked to redesign, restyle or review an existing page or screen
- `ui-code-review`: Use when asked to review UI code, audit a page's source for accessibility or UX, or before handing a screen to design-review
- `write-the-page`: Use when a page needs its words

**web**

- `design-direction`: Use when a feature, page or app gets a user-facing surface and no Design Direction exists yet for it, or when a restyle is asked for
- `design-review`: Use when a screen, component, mockup or stylesheet is ready for feedback, when a build reaches its verification phase with a browser surface, or when asked to critique layout, typography, colour, contrast or UX
- `pick-rendering-mode`: Use when starting or scaffolding a site or app, adding a page kind that may render differently, or deciding whether a page is static, server-rendered, client-rendered or an island
- `preflight-build`: Use when a web app's production build, deploy, image publish or release is about to run, or when asked if the build is production-ready
- `seo-audit`: Use when asked to audit a URL or page for SEO, indexing, structured data, LLM citability, or why a page does not rank

**writing**

- `argument-post`: Use when writing an opinion piece, a post that argues a claim, or a post meant to travel beyond people who know the author
- `humanize`: Use when text is about to go public or to someone else, a manual page, a README, an article, a post, a reply, an email, a bio, or when asked whether something sounds like AI or to make it sound human
- `launch-post`: Use when announcing a product, a project or a release in a post or on a manual page
- `pick-subreddit`: Use when choosing which subreddit to post in, or asked what culture or length a subreddit expects
- `post-voice`: Use when writing a post, a manual page or an article in the author's own voice
- `reddit-post`: Use when drafting a Reddit post, or asked whether a post will work on Reddit or is too self-promo
- `reddit-title`: Use when writing or judging a Reddit post title, or asked which title or flair to use
- `reply-moves`: Use when drafting the words of a reply, after the stance is settled
- `reply-stance`: Use when about to draft any reply to a comment, a review or a thread, or when asked whether to agree with what someone said
- `should-i-reply`: Use when deciding whether a comment deserves a reply at all, or when surfacing comments for the author
