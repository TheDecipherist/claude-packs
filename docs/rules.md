# Rules

Part of the [claude-packs README](../README.md). Written by `node scripts/counts.mts` from the packs: 367 rules in 39 packs.

**ai**

- [`ai-input-sha-boundary`](catalog/rules/ai/ai-input-sha-boundary.md): Untrusted text reaches a model only inside a per-call SHA-256 boundary
- [`llm-pipeline-security`](catalog/rules/ai/llm-pipeline-security.md): Untrusted content in, nothing escapes: tiers, a closed capability allowlist, validated output

**audio-core**

- [`a-control-is-proved-through-its-input`](catalog/rules/audio-core/a-control-is-proved-through-its-input.md): A control is proved through its own input path
- [`a-control-that-does-nothing-is-dimmed`](catalog/rules/audio-core/a-control-that-does-nothing-is-dimmed.md): A control that does nothing in the current patch is dimmed, and follows the patch at once
- [`asset-format-and-reader`](catalog/rules/audio-core/asset-format-and-reader.md): Changing an asset format is two changes: the files and the reader
- [`audio-thread-realtime-safe`](catalog/rules/audio-core/audio-thread-realtime-safe.md): The audio thread never allocates, locks, waits or does I/O
- [`audio-ui-thread-handoff`](catalog/rules/audio-core/audio-ui-thread-handoff.md): Audio and UI threads talk only through atomics and lock-free FIFOs
- [`boundary-tests-cross-the-boundary`](catalog/rules/audio-core/boundary-tests-cross-the-boundary.md): A thread or process boundary is tested from both sides at once
- [`build-flags-safe`](catalog/rules/audio-core/build-flags-safe.md): Build flags: warnings are errors, no fast-math
- [`build-only-what-the-plugin-plays`](catalog/rules/audio-core/build-only-what-the-plugin-plays.md): Build only what the plug-in plays: every part of the machine gets its fate before the engine is written
- [`builds-are-signed-stably`](catalog/rules/audio-core/builds-are-signed-stably.md): A macOS build is signed with one stable local identity, never ad-hoc
- [`cached-parameter-pointers`](catalog/rules/audio-core/cached-parameter-pointers.md): Parameter pointers are looked up once, never per block
- [`census-before-the-prompt`](catalog/rules/audio-core/census-before-the-prompt.md): An edit-layer prompt prints only census text: sourced rows, every label a row, every row on one page
- [`clang-tidy-core-guidelines`](catalog/rules/audio-core/clang-tidy-core-guidelines.md): General C++ hygiene is checked by clang-tidy, not by memory
- [`colour-by-role`](catalog/rules/audio-core/colour-by-role.md): Colour says what a control does, dusty and never neon, and red is never a knob
- [`column-names`](catalog/rules/audio-core/column-names.md): Each functional block is a column, named at its foot
- [`control-reaches-every-surface`](catalog/rules/audio-core/control-reaches-every-surface.md): A new or changed control is proven at every surface it has
- [`cpu-worst-case-per-block`](catalog/rules/audio-core/cpu-worst-case-per-block.md): CPU is judged by the worst block, not the average
- [`crash-test-the-host-lifecycle`](catalog/rules/audio-core/crash-test-the-host-lifecycle.md): Before a release the plug-in is crash-tested on every path a host drives it through
- [`curve-screen-drags`](catalog/rules/audio-core/curve-screen-drags.md): A drag on a drawn curve uses one model and one time axis
- [`dc-block-after-asymmetry`](catalog/rules/audio-core/dc-block-after-asymmetry.md): Asymmetric stages are followed by a DC blocker
- [`discrete-params-snap`](catalog/rules/audio-core/discrete-params-snap.md): Stepped parameters store the step, never the raw host value
- [`display-echo`](catalog/rules/audio-core/display-echo.md): The primary display echoes every touched control
- [`display-expands-to-a-layer`](catalog/rules/audio-core/display-expands-to-a-layer.md): Every display can expand into a full-window layer for easy editing
- [`displays-carry-their-scale`](catalog/rules/audio-core/displays-carry-their-scale.md): Every display shows its scale, its handles and, where it fits, an assignable morph point
- [`double-where-precision-matters`](catalog/rules/audio-core/double-where-precision-matters.md): Phase, sample rate and coefficients are computed in `double`
- [`editor-destruction-order`](catalog/rules/audio-core/editor-destruction-order.md): An editor comes apart in order: attachments first, and the processor never holds it
- [`editor-gate-runs-in-a-fresh-process`](catalog/rules/audio-core/editor-gate-runs-in-a-fresh-process.md): The editor gate runs each case in a fresh process
- [`editor-paints-what-changed`](catalog/rules/audio-core/editor-paints-what-changed.md): An editor paints and updates only what changed, paced to the display, and its frame time is measured
- [`every-control-is-in-the-coupling-map`](catalog/rules/audio-core/every-control-is-in-the-coupling-map.md): Every stateful element has a coupling row: what a change reaches is read before it is made
- [`every-time-control-syncs`](catalog/rules/audio-core/every-time-control-syncs.md): One master clock, and every time-based control has its own sync
- [`filters-stable-under-modulation`](catalog/rules/audio-core/filters-stable-under-modulation.md): Modulated filters stay stable and accurate under audio-rate modulation
- [`host-parameter-names`](catalog/rules/audio-core/host-parameter-names.md): A parameter is named for the host as its design names it
- [`host-parameters-at-scale`](catalog/rules/audio-core/host-parameters-at-scale.md): Host parameters stay bounded, collision-free, and recorded as gestures
- [`house-control-behaviours`](catalog/rules/audio-core/house-control-behaviours.md): Every control behaves the house way
- [`instance-grid`](catalog/rules/audio-core/instance-grid.md): Instances of one thing sit in a selector grid, told apart by header or cell
- [`interfaces-refuse-mismatches`](catalog/rules/audio-core/interfaces-refuse-mismatches.md): A shared oscillator, filter or control interface refuses a mismatch
- [`keys-belong-to-the-keyboard`](catalog/rules/audio-core/keys-belong-to-the-keyboard.md): The computer keyboard plays notes, and nothing else takes it, outside a text field the user opened
- [`knob-anatomy`](catalog/rules/audio-core/knob-anatomy.md): A knob shows its name, its value and its range, and a hub carries its satellites
- [`knob-gestures`](catalog/rules/audio-core/knob-gestures.md): Every knob answers the same gestures
- [`main-volume-knob`](catalog/rules/audio-core/main-volume-knob.md): Every plugin has a main volume knob, and it is never hidden
- [`math-domain-guards`](catalog/rules/audio-core/math-domain-guards.md): Math functions are only ever given values inside their domain
- [`modulated-controls-show-it`](catalog/rules/audio-core/modulated-controls-show-it.md): A modulated or automated control shows the applied value on its own ring, and the knob stays put
- [`modulated-delay-interpolation`](catalog/rules/audio-core/modulated-delay-interpolation.md): Modulated delays read with a proper interpolator
- [`modulation-by-drag-and-drop`](catalog/rules/audio-core/modulation-by-drag-and-drop.md): Modulation is made by dragging a source onto a knob
- [`modulation-overview-page`](catalog/rules/audio-core/modulation-overview-page.md): Every synth has a modulation page in settings that shows every route
- [`module-kill-switch`](catalog/rules/audio-core/module-kill-switch.md): A module's ON lamp is a kill switch, every module ships off, and a bypass is the whole unit
- [`multiband-phase-coherent`](catalog/rules/audio-core/multiband-phase-coherent.md): Multiband splits sum back flat, and dynamics detect in the log domain
- [`no-maker-name-printed`](catalog/rules/audio-core/no-maker-name-printed.md): A product never prints the hardware maker's name, logo or trademark
- [`nonlinear-stages-antialiased`](catalog/rules/audio-core/nonlinear-stages-antialiased.md): Nonlinear stages are antialiased, except deliberate crushers
- [`note-ledger-and-pedals`](catalog/rules/audio-core/note-ledger-and-pedals.md): Every note-on owes a note-off: one ledger tracks them all
- [`one-formula-per-value`](catalog/rules/audio-core/one-formula-per-value.md): A value the user sees and the sound uses comes from one formula
- [`one-route-one-expression`](catalog/rules/audio-core/one-route-one-expression.md): A route two controls can express is stored once
- [`optimisations-are-null-tested`](catalog/rules/audio-core/optimisations-are-null-tested.md): Every optimisation and refactor of DSP is proven by a null test
- [`oscillators-bandlimited`](catalog/rules/audio-core/oscillators-bandlimited.md): Oscillator edges are band-limited
- [`output-guard-last-stage`](catalog/rules/audio-core/output-guard-last-stage.md): Every unit's last stage is an output guard that mutes a runaway, says so, and offers a way back
- [`output-limiter`](catalog/rules/audio-core/output-limiter.md): The output limiter never lets a sample past its ceiling and reports its latency
- [`pan-and-mix-equal-power`](catalog/rules/audio-core/pan-and-mix-equal-power.md): On an original, pan and dry/wet are equal power
- [`panel-colour-safe`](catalog/rules/audio-core/panel-colour-safe.md): On an original, no state shows by colour alone
- [`panel-icons`](catalog/rules/audio-core/panel-icons.md): The icons of a plugin panel use standard metaphors, one stroke weight, dim at rest
- [`panel-sizes-by-kind`](catalog/rules/audio-core/panel-sizes-by-kind.md): Sizes and type come from one table of tokens, by kind of control, measured from the house reference plugin
- [`panel-surfaces`](catalog/rules/audio-core/panel-surfaces.md): A panel is three surface levels, no more
- [`panel-tabs`](catalog/rules/audio-core/panel-tabs.md): Tabs sit in one row under the panel's title, the active one in orange
- [`parameter-ids-never-change`](catalog/rules/audio-core/parameter-ids-never-change.md): Parameter and control IDs never change once assigned
- [`params-and-state-thread-safe`](catalog/rules/audio-core/params-and-state-thread-safe.md): Parameters and state are safe to touch from any host thread
- [`params-snapshot-per-block`](catalog/rules/audio-core/params-snapshot-per-block.md): Each block reads its parameters once, into a plain snapshot
- [`patch-display-steps-and-opens`](catalog/rules/audio-core/patch-display-steps-and-opens.md): The edit layer's patch display has previous and next arrows, and a click on it opens the presets page
- [`patch-excludes-performance-controls`](catalog/rules/audio-core/patch-excludes-performance-controls.md): A patch stores every setting except the performance controls
- [`per-sample-code-inlinable`](catalog/rules/audio-core/per-sample-code-inlinable.md): Per-sample code can be inlined: no virtual calls per sample
- [`prepare-is-repeatable`](catalog/rules/audio-core/prepare-is-repeatable.md): `prepareToPlay` can run any number of times and always leaves a clean state
- [`presses-held-for-the-firmware`](catalog/rules/audio-core/presses-held-for-the-firmware.md): A press is held as long as the firmware needs to see it, and a two-button gesture has its latch
- [`recursive-state-nan-guard`](catalog/rules/audio-core/recursive-state-nan-guard.md): A NaN or Inf can never live in recursive state
- [`release-lock`](catalog/rules/audio-core/release-lock.md): At the first release, what a saved patch or a song depends on is locked, and only additions pass
- [`reverb-loop-gain-bounded`](catalog/rules/audio-core/reverb-loop-gain-bounded.md): Reverb feedback can never exceed unity gain
- [`sample-accurate-midi`](catalog/rules/audio-core/sample-accurate-midi.md): MIDI events land on their exact sample
- [`sample-rate-and-block-size-from-host`](catalog/rules/audio-core/sample-rate-and-block-size-from-host.md): Sample rate and block size always come from the host
- [`scoped-no-denormals`](catalog/rules/audio-core/scoped-no-denormals.md): Every `processBlock` starts with `ScopedNoDenormals`
- [`section-header-and-lamp`](catalog/rules/audio-core/section-header-and-lamp.md): A sub-section starts with a header bar, and its lamp is its kill switch
- [`settings-layer-owns-the-devices`](catalog/rules/audio-core/settings-layer-owns-the-devices.md): A plugin with its own settings owns the devices: one settings layer, no JUCE Options button
- [`signal-reads-left-to-right`](catalog/rules/audio-core/signal-reads-left-to-right.md): On an original, a panel's layout follows the signal
- [`smooth-continuous-parameters`](catalog/rules/audio-core/smooth-continuous-parameters.md): Every continuous parameter is smoothed per sample
- [`state-load-versioned-and-safe`](catalog/rules/audio-core/state-load-versioned-and-safe.md): Loading state is versioned and can never crash
- [`straight-on-and-aligned`](catalog/rules/audio-core/straight-on-and-aligned.md): A UI is drawn straight on, and everything aligns: basic UX comes before the picture
- [`the-header-is-the-same-on-every-page`](catalog/rules/audio-core/the-header-is-the-same-on-every-page.md): Every page and layer has the same header, with volume, octave, patch display, FAV, SAVE and EDIT
- [`ui-is-16-9-resizable`](catalog/rules/audio-core/ui-is-16-9-resizable.md): The editor is designed on a 16:9 canvas and resizes at that fixed aspect
- [`undo-one-gesture-one-step`](catalog/rules/audio-core/undo-one-gesture-one-step.md): One gesture is one undo step; host automation never enters undo
- [`values-shown-by-their-law`](catalog/rules/audio-core/values-shown-by-their-law.md): A control shows its value by its parameter's display law, and a centred control's ring starts at its zero
- [`voice-steal-fades`](catalog/rules/audio-core/voice-steal-fades.md): A stolen voice fades out; it is never cut
- [`voice-sum-headroom`](catalog/rules/audio-core/voice-sum-headroom.md): 96 voices summed can never clip the output stage
- [`voices-spread-over-cores`](catalog/rules/audio-core/voices-spread-over-cores.md): A machine one core cannot hold renders its voices on a worker pool, inside the block

**base**

- [`a-closed-bug-names-its-prevention`](catalog/rules/base/a-closed-bug-names-its-prevention.md): A closed bug names its prevention, or says why there is none
- [`a-command-that-never-ends-has-a-timer`](catalog/rules/base/a-command-that-never-ends-has-a-timer.md): A command that does not end by itself carries a timer
- [`a-control-is-seen-to-fire`](catalog/rules/base/a-control-is-seen-to-fire.md): A control is seen to fire, and a test can fail for the reason that matters
- [`a-gate-measures-the-real-thing`](catalog/rules/base/a-gate-measures-the-real-thing.md): A gate opens, names and counts what it measures, so it cannot pass on nothing
- [`a-step-cites-what-it-was-shown`](catalog/rules/base/a-step-cites-what-it-was-shown.md): A step or a brief cites the past bugs it was shown
- [`agent-model`](catalog/rules/base/agent-model.md): Every agent names its model, and Opus names its reason
- [`agents-held`](catalog/rules/base/agents-held.md): A lead with agents running keeps its turn open, or is woken
- [`ask-the-language-server`](catalog/rules/base/ask-the-language-server.md): A definition or a caller is asked of the language server, not searched for as text
- [`behaviour-lives-with-its-kind`](catalog/rules/base/behaviour-lives-with-its-kind.md): Behaviour lives with its kind: objects and tables, not branches
- [`bug-fix-starts-red`](catalog/rules/base/bug-fix-starts-red.md): A bug fix starts with a test that fails for that bug
- [`chips-are-filed-once`](catalog/rules/base/chips-are-filed-once.md): A chip is filed once, in the reference library; a later machine only records itself on its page
- [`comment-goes-after-the-code`](catalog/rules/base/comment-goes-after-the-code.md): A comment goes at the end of its line, after the code, never in the middle of it
- [`commit-says-why`](catalog/rules/base/commit-says-why.md): A commit says what changed, the evidence with numbers, and the failed attempt
- [`debt-gates-fail-on-rise`](catalog/rules/base/debt-gates-fail-on-rise.md): A count-of-debts gate keeps a floor, fails only on a rise, names its exemptions
- [`depth-is-designed`](catalog/rules/base/depth-is-designed.md): Depth is designed once: one light, a few levels as tokens, shadows and borders from the ground
- [`field-map-over-if-runs`](catalog/rules/base/field-map-over-if-runs.md): Three ifs in a row on one object's fields: a field table and one loop
- [`finished-work-lands`](catalog/rules/base/finished-work-lands.md): Finished work lands: a finished branch is merged into the trunk and pushed
- [`gates-never-move-the-cursor`](catalog/rules/base/gates-never-move-the-cursor.md): A gate never moves the user's cursor or posts input to the desktop
- [`git-right-first-time`](catalog/rules/base/git-right-first-time.md): Git in the form the guard takes, the first time
- [`independent-work-runs-at-once`](catalog/rules/base/independent-work-runs-at-once.md): Work that does not depend on what it waits for runs at once
- [`instances-by-index-identities-by-id`](catalog/rules/base/instances-by-index-identities-by-id.md): Identical containers by index, different things by ID; never a literal of either in logic
- [`lookup-over-if-chains`](catalog/rules/base/lookup-over-if-chains.md): Three branches on the same value: a lookup, not an if/else chain
- [`making-line-first`](catalog/rules/base/making-line-first.md): Write the making line before the first write
- [`no-elided-code`](catalog/rules/base/no-elided-code.md): Write every line of the code: never leave a placeholder for the rest
- [`open-items-tagged`](catalog/rules/base/open-items-tagged.md): Every open item says whether someone decided it
- [`page-matches-reference-look`](catalog/rules/base/page-matches-reference-look.md): A page drawn from a reference picture matches its look, measured, not only its layout
- [`plan-and-logs`](catalog/rules/base/plan-and-logs.md): The plan and the logs: true, dated, never rewritten
- [`read-why-before-paying`](catalog/rules/base/read-why-before-paying.md): Before filling a gap an audit finds, read why it is there
- [`references-use-anchors`](catalog/rules/base/references-use-anchors.md): Point at documents by anchor, never by line number
- [`refusals-are-judged`](catalog/rules/base/refusals-are-judged.md): Every refusal is judged: right or wrong, with why
- [`repeats-become-templates`](catalog/rules/base/repeats-become-templates.md): Anything repeated becomes a template: pick the form that fits the repeat
- [`reuse-before-writing`](catalog/rules/base/reuse-before-writing.md): Look for the code before writing it
- [`second-time-is-a-tool`](catalog/rules/base/second-time-is-a-tool.md): The second time a step is done by hand, make it a tool or a skill before going on
- [`secrets-never-committed`](catalog/rules/base/secrets-never-committed.md): A secret never lands in git: it lives in an ignored .env and is read by name
- [`skill-writing`](catalog/rules/base/skill-writing.md): Skills, rules and agents: one job, triggers in the description, short
- [`split-before-the-limit`](catalog/rules/base/split-before-the-limit.md): Split a file as it nears the line limit, not at it
- [`subagent-dispatch`](catalog/rules/base/subagent-dispatch.md): Dispatching subagents: name the model, pass files, demand a status
- [`test-only-what-changed`](catalog/rules/base/test-only-what-changed.md): Tests run for what changed; the whole suite runs only when the user asks for it
- [`test-the-template-once`](catalog/rules/base/test-the-template-once.md): Anything used more than once is one template: changed once, tested once
- [`tests-never-touch-user-files`](catalog/rules/base/tests-never-touch-user-files.md): A test never reads or writes a user's files: it gets copies in a fresh temporary folder
- [`unattended-runs`](catalog/rules/base/unattended-runs.md): An unattended run takes the recommended choice and records it
- [`untrusted-content-boundary`](catalog/rules/base/untrusted-content-boundary.md): Text from outside reaches a model only inside a per-call SHA-256 boundary
- [`work-inside-the-project`](catalog/rules/base/work-inside-the-project.md): Work for a project happens inside that project, always

**ci**

- [`ci-covers-what-ships`](catalog/rules/ci/ci-covers-what-ships.md): CI builds and tests every language the repo ships, with pinned tools and stated permissions
- [`generated-files-have-no-diff`](catalog/rules/ci/generated-files-have-no-diff.md): Regenerating a generated file gives no diff

**content-site**

- [`content-has-one-source`](catalog/rules/content-site/content-has-one-source.md): A page has one source, and what is built from it is never edited
- [`media-is-sized`](catalog/rules/content-site/media-is-sized.md): Images are sized and light, and big files stay out of git
- [`page-head-is-complete`](catalog/rules/content-site/page-head-is-complete.md): Every public page has a complete head
- [`public-forms-are-defended`](catalog/rules/content-site/public-forms-are-defended.md): A public form expects abuse: rate limits, a real challenge, moderation

**cpp**

- [`cpp-a-plant-compiles-only-its-file`](catalog/rules/cpp/cpp-a-plant-compiles-only-its-file.md): A test plant compiles only the file its fault lives in
- [`cpp-absent-and-failed-are-types`](catalog/rules/cpp/cpp-absent-and-failed-are-types.md): "Maybe absent" and "may fail" are in the type
- [`cpp-builds-everywhere`](catalog/rules/cpp/cpp-builds-everywhere.md): A project builds on every platform it claims, from a fresh clone
- [`cpp-builds-share-one-compiler-cache`](catalog/rules/cpp/cpp-builds-share-one-compiler-cache.md): Compile once: every build uses one shared compiler cache and compiles only what its change reaches
- [`cpp-faults-only-in-the-test-build`](catalog/rules/cpp/cpp-faults-only-in-the-test-build.md): A planted fault and a test lever compile only in the test build
- [`cpp-find-with-the-library`](catalog/rules/cpp/cpp-find-with-the-library.md): Find with the library: a search loop is written once, if at all
- [`cpp-gates-share-one-reader`](catalog/rules/cpp/cpp-gates-share-one-reader.md): Gates, probes and tests share one reader: find, press, drag and read are written once
- [`cpp-generators-declare-their-inputs`](catalog/rules/cpp/cpp-generators-declare-their-inputs.md): A code generator runs when an input changed, and only then
- [`cpp-headers-declare`](catalog/rules/cpp/cpp-headers-declare.md): A header declares and stands alone; a class that outgrows a file gets fewer jobs
- [`cpp-names-are-unique-in-the-tree`](catalog/rules/cpp/cpp-names-are-unique-in-the-tree.md): A name that several units share is prefixed with its unit
- [`cpp-no-pointer-into-growing-container`](catalog/rules/cpp/cpp-no-pointer-into-growing-container.md): Never keep a pointer into a container that can grow
- [`cpp-numbers-and-casts`](catalog/rules/cpp/cpp-numbers-and-casts.md): Numbers have names, and casts come after the range check
- [`cpp-static-analysis-runs`](catalog/rules/cpp/cpp-static-analysis-runs.md): Static analysis runs in the path of landing work, over every header
- [`cpp-thread-contracts-are-code`](catalog/rules/cpp/cpp-thread-contracts-are-code.md): A thread rule is something the compiler or a debug run can reject, not a comment

**docker**

- [`compose-pinned-and-closed`](catalog/rules/docker/compose-pinned-and-closed.md): Compose: images are pinned, and a database has auth
- [`compose-swarm-safe`](catalog/rules/docker/compose-swarm-safe.md): Compose files are written for Swarm from day one
- [`docker-exec-form`](catalog/rules/docker/docker-exec-form.md): Node is PID 1 in exec form, with init, or it never hears SIGTERM
- [`dockerfile-multistage`](catalog/rules/docker/dockerfile-multistage.md): The image is built in stages: dependencies and build, then a small runtime with production modules only
- [`dockerfile-production`](catalog/rules/docker/dockerfile-production.md): The image is small, pinned, non-root, and shuts down cleanly

**dynamic-data**

- [`a-list-is-a-saved-query`](catalog/rules/dynamic-data/a-list-is-a-saved-query.md): A list, a filter, a chart and a dashboard tile are one saved query
- [`definitions-are-validated-data`](catalog/rules/dynamic-data/definitions-are-validated-data.md): A definition is data, and it is validated on every save
- [`every-dynamic-surface-has-a-boundary`](catalog/rules/dynamic-data/every-dynamic-surface-has-a-boundary.md): Configurable is never unbounded: every dynamic surface has a declared boundary
- [`fields-have-owners`](catalog/rules/dynamic-data/fields-have-owners.md): Every field has an owner, and a human edit wins over an import
- [`imports-drop-nothing`](catalog/rules/dynamic-data/imports-drop-nothing.md): An import drops nothing silently, and every run can be traced
- [`one-definition-many-surfaces`](catalog/rules/dynamic-data/one-definition-many-surfaces.md): A field is declared once, and every surface comes from that definition
- [`one-fact-one-place`](catalog/rules/dynamic-data/one-fact-one-place.md): A fact is stored once, and what is derived is never stored beside it
- [`rules-live-in-the-engine`](catalog/rules/dynamic-data/rules-live-in-the-engine.md): The engine enforces, and the UI only reflects
- [`saves-are-patches`](catalog/rules/dynamic-data/saves-are-patches.md): A save is a patch of changed paths, with a base version
- [`tenant-costs-one-document`](catalog/rules/dynamic-data/tenant-costs-one-document.md): A new tenant costs one document: no files, no builds

**fastify**

- [`credentials-and-input`](catalog/rules/fastify/credentials-and-input.md): Passwords are slow-hashed, secrets compared constant-time, regexes never built from input
- [`security-one-switch`](catalog/rules/fastify/security-one-switch.md): Security hardening is production machinery: one `isProd` switch, off in dev, proven by the prod gate
- [`streams-and-hijacks`](catalog/rules/fastify/streams-and-hijacks.md): A hijacked reply handles its own errors; a stream has an error listener and a stop
- [`tests-use-inject`](catalog/rules/fastify/tests-use-inject.md): API tests go through Fastify's inject(), never a bound port
- [`three-layers`](catalog/rules/fastify/three-layers.md): Three layers, one direction: routes → handlers → adapters
- [`trust-config-not-headers`](catalog/rules/fastify/trust-config-not-headers.md): Origin, protocol and cookie flags come from config, never from request headers

**full-stack**

- [`stack-is-fastify-and-nextjs`](catalog/rules/full-stack/stack-is-fastify-and-nextjs.md): The stack is Fastify and Next.js. Never Express, never Vite.

**go**

- [`go-errors-are-handled`](catalog/rules/go/go-errors-are-handled.md): Every error is handled or returned, wrapped with what was being done

**gpu-painter**

- [`dawn-build-and-shaders`](catalog/rules/gpu-painter/dawn-build-and-shaders.md): Dawn is pinned and built by us; shaders are embedded and validated at build time
- [`dawn-device-and-render-thread`](catalog/rules/gpu-painter/dawn-device-and-render-thread.md): One Dawn device per process, one render thread, and every GPU call on it
- [`gpu-antialiasing`](catalog/rules/gpu-painter/gpu-antialiasing.md): Thin lines are antialiased in the shader; MSAA only for silhouettes
- [`gpu-blend-order`](catalog/rules/gpu-painter/gpu-blend-order.md): Draw order: opaque, then additive glows, then sorted transparency, then overlay
- [`gpu-bloom`](catalog/rules/gpu-painter/gpu-bloom.md): Bloom is a thresholdless mip pyramid with firefly suppression
- [`gpu-frame-budget`](catalog/rules/gpu-painter/gpu-frame-budget.md): The space meets its frame budget on the minimum machine, with several copies open
- [`gpu-frame-pacing-and-power`](catalog/rules/gpu-painter/gpu-frame-pacing-and-power.md): Frames are drawn only when something changes, at the lowest rate that looks right
- [`gpu-frame-work`](catalog/rules/gpu-painter/gpu-frame-work.md): Everything is drawn on the graphics card; the CPU only hands over the snapshot
- [`gpu-golden-images`](catalog/rules/gpu-painter/gpu-golden-images.md): What the 3D space looks like is proven by golden images
- [`gpu-hdr-and-tonemap`](catalog/rules/gpu-painter/gpu-hdr-and-tonemap.md): Render in linear HDR, tonemap once with PBR Neutral, output sRGB
- [`gpu-picking-on-cpu`](catalog/rules/gpu-painter/gpu-picking-on-cpu.md): Hover and drag picking is a CPU ray test against the frame's own transforms
- [`gpu-render-lifecycle`](catalog/rules/gpu-painter/gpu-render-lifecycle.md): The painter starts after the window exists, renders only while visible, and stops before anything is freed
- [`gpu-text-atlas`](catalog/rules/gpu-painter/gpu-text-atlas.md): Text is drawn from a glyph atlas the app builds from the shipped fonts
- [`gpu-travellers-from-snapshot`](catalog/rules/gpu-painter/gpu-travellers-from-snapshot.md): Travellers are drawn from the world snapshot, never simulated on the GPU
- [`hover-every-pressable`](catalog/rules/gpu-painter/hover-every-pressable.md): Whatever the pointer can act on says so: a cursor for the interaction, a small effect on the hovered thing

**hook-proof**

- [`a-refusal-is-exit-2`](catalog/rules/hook-proof/a-refusal-is-exit-2.md): A refusal is exit 2: everything else lets the call through

**host-agent**

- [`root-on-other-machines`](catalog/rules/host-agent/root-on-other-machines.md): Root on someone else's machine: verify, keep secrets off the command line, replace atomically

**html-ui**

- [`email-html-escapes`](catalog/rules/html-ui/email-html-escapes.md): HTML email escapes every value, as a page does
- [`server-html-escapes-everything`](catalog/rules/html-ui/server-html-escapes-everything.md): Every value in server-rendered HTML is escaped; styling and script are never inline

**http-api**

- [`adapters-one-db-gateway`](catalog/rules/http-api/adapters-one-db-gateway.md): One database gateway: every query goes through it, chain keys first
- [`apis-are-versioned`](catalog/rules/http-api/apis-are-versioned.md): Every API is versioned from its first route, and a version never breaks
- [`credentials-handled-safely`](catalog/rules/http-api/credentials-handled-safely.md): Credentials are short-lived, hashed at rest and never in a record
- [`handlers-own-the-work`](catalog/rules/http-api/handlers-own-the-work.md): A handler does the work through adapters and answers in the one error contract
- [`health-and-correlation`](catalog/rules/http-api/health-and-correlation.md): Health, a correlation id and the remote ip on every log line; security on behind one switch
- [`one-error-contract`](catalog/rules/http-api/one-error-contract.md): One error contract for every failure the API returns
- [`routes-are-thin`](catalog/rules/http-api/routes-are-thin.md): A route is thin: it names the path, its schemas and its handler, nothing else
- [`routes-scope-to-the-caller`](catalog/rules/http-api/routes-scope-to-the-caller.md): Every route ties a record to its caller, and every guard fails closed
- [`routes-validate-and-answer`](catalog/rules/http-api/routes-validate-and-answer.md): Input is validated at the edge, and what goes back gives nothing away

**instrument-shell**

- [`a-scope-is-honest`](catalog/rules/instrument-shell/a-scope-is-honest.md): A scope shows the signal at a fixed scale, triggered by the engine
- [`build-stamp-on-the-panel`](catalog/rules/instrument-shell/build-stamp-on-the-panel.md): Every plugin shows which build it is, on its panel
- [`caps-are-one-limit`](catalog/rules/instrument-shell/caps-are-one-limit.md): A pool's cap, its grid and its counter type are one number, and overflow is refused aloud
- [`effects-have-an-audition-source`](catalog/rules/instrument-shell/effects-have-an-audition-source.md): An effects unit can be heard with no DAW: it carries its own audition source
- [`fold-keeps-every-route`](catalog/rules/instrument-shell/fold-keeps-every-route.md): A collapse never hides a route
- [`hidden-under-a-layer-is-idle`](catalog/rules/instrument-shell/hidden-under-a-layer-is-idle.md): What a layer hides does no work: covered parts are not drawn, moved or animated
- [`maker-mark-after-the-name`](catalog/rules/instrument-shell/maker-mark-after-the-name.md): Every synth's panel and full-window layers carry the maker's mark on one line after the synth's name
- [`menu-is-one-route-table`](catalog/rules/instrument-shell/menu-is-one-route-table.md): A menu is one route table: the code and the tests read it, and the diagram is drawn from it
- [`one-owner-of-the-notes`](catalog/rules/instrument-shell/one-owner-of-the-notes.md): One owner holds the notes: exclusion between note sources lives in the state
- [`patch-inspector`](catalog/rules/instrument-shell/patch-inspector.md): A patch inspector shows the stored, live and previous value of every parameter
- [`quiet-announces-itself`](catalog/rules/instrument-shell/quiet-announces-itself.md): Deliberate silence says why
- [`render-the-extremes`](catalog/rules/instrument-shell/render-the-extremes.md): Render the widest and narrowest machine, at opening size
- [`selection-never-dangles`](catalog/rules/instrument-shell/selection-never-dangles.md): A selection clears when what it points at is deleted or reshaped
- [`session-blob-append-only`](catalog/rules/instrument-shell/session-blob-append-only.md): A saved session is append-only: every old one still loads
- [`window-opens-from-the-display`](catalog/rules/instrument-shell/window-opens-from-the-display.md): The editor opens at a size computed from the display, by one function

**js-ts**

- [`await-handled-at-a-boundary`](catalog/rules/js-ts/await-handled-at-a-boundary.md): Every await is handled somewhere on purpose: at a boundary, for cleanup, or to recover
- [`env-through-config`](catalog/rules/js-ts/env-through-config.md): Environment variables only through one validated config
- [`errors-never-swallowed`](catalog/rules/js-ts/errors-never-swallowed.md): Errors are typed, thrown as Error, and never swallowed
- [`files-under-300-lines`](catalog/rules/js-ts/files-under-300-lines.md): No source file over 300 lines
- [`guard-clauses-over-nesting`](catalog/rules/js-ts/guard-clauses-over-nesting.md): Guard clauses over nesting
- [`json-only-through-one-helper`](catalog/rules/js-ts/json-only-through-one-helper.md): JSON goes in and out through one helper; a logger never throws
- [`named-constants-not-magic-numbers`](catalog/rules/js-ts/named-constants-not-magic-numbers.md): Named constants, not magic numbers
- [`no-any`](catalog/rules/js-ts/no-any.md): No `any`
- [`no-console`](catalog/rules/js-ts/no-console.md): No `console.*` in application code
- [`no-floating-promises`](catalog/rules/js-ts/no-floating-promises.md): Every promise is awaited, returned or explicitly voided
- [`no-param-mutation`](catalog/rules/js-ts/no-param-mutation.md): Never mutate a function's inputs
- [`no-unsafe-assertions`](catalog/rules/js-ts/no-unsafe-assertions.md): No non-null `!` and no casting object literals
- [`one-logger`](catalog/rules/js-ts/one-logger.md): One logger, configured once, with a request id on every line
- [`outbound-calls-have-a-limit`](catalog/rules/js-ts/outbound-calls-have-a-limit.md): Every outbound call has a deadline, and a server stops cleanly
- [`process-lifecycle`](catalog/rules/js-ts/process-lifecycle.md): The process shuts down on purpose: server first, then the database, then exit
- [`schema-single-source-of-truth`](catalog/rules/js-ts/schema-single-source-of-truth.md): One Zod schema per entity; everything else is derived from it
- [`secrets-stay-secret`](catalog/rules/js-ts/secrets-stay-secret.md): A secret never reaches a log, a default or Math.random
- [`small-functions`](catalog/rules/js-ts/small-functions.md): Functions stay under 50 lines
- [`test-names-describe-behavior`](catalog/rules/js-ts/test-names-describe-behavior.md): Test names state the behavior; bodies are Arrange-Act-Assert
- [`tests-can-fail`](catalog/rules/js-ts/tests-can-fail.md): A test imports the code it proves
- [`ts-source-stays-plain`](catalog/rules/js-ts/ts-source-stays-plain.md): TypeScript source stays plain: static imports, short lines, no embedded binaries, one sleep
- [`tsconfig-strict`](catalog/rules/js-ts/tsconfig-strict.md): tsconfig is strict and stays strict
- [`typed-exports`](catalog/rules/js-ts/typed-exports.md): Explicit types on exports
- [`types-once-at-the-edge`](catalog/rules/js-ts/types-once-at-the-edge.md): A shared type is declared once, not cast at each use
- [`typescript-only`](catalog/rules/js-ts/typescript-only.md): A TypeScript project gets no new .js, .mjs or .cjs source file
- [`unions-over-enums`](catalog/rules/js-ts/unions-over-enums.md): String-literal unions over `enum`
- [`zod-at-route-boundaries`](catalog/rules/js-ts/zod-at-route-boundaries.md): Every Fastify route declares a Zod schema

**midi**

- [`arp-follows-the-machine`](catalog/rules/midi/arp-follows-the-machine.md): An arpeggiator's semantics are read from the machine, never assumed
- [`clock-is-a-pulse-stream`](catalog/rules/midi/clock-is-a-pulse-stream.md): MIDI clock is a pulse stream with no channel and no tempo message
- [`imports-count-every-loss`](catalog/rules/midi/imports-count-every-loss.md): An import counts every loss, and the wire is not the storage
- [`measure-the-clock-in-audio`](catalog/rules/midi/measure-the-clock-in-audio.md): A clock is proved in the audio, by changing the tempo
- [`nrpn-and-packed-values`](catalog/rules/midi/nrpn-and-packed-values.md): An NRPN number or a packed value is decoded and written back exactly
- [`sync-is-a-mode`](catalog/rules/midi/sync-is-a-mode.md): Sync is a mode, and OFF is a sound
- [`sysex-is-a-record`](catalog/rules/midi/sysex-is-a-record.md): A program is records: keep them together, and round-trip every byte

**mongo**

- [`deletes-name-what-dies`](catalog/rules/mongo/deletes-name-what-dies.md): A delete names what to delete, never what to keep
- [`driver-only-in-gateway`](catalog/rules/mongo/driver-only-in-gateway.md): The driver is touched in one gateway; features import functions from it
- [`keys-hashed-input-picked`](catalog/rules/mongo/keys-hashed-input-picked.md): Keys are matched by hash, and a stored document is built from named fields
- [`one-client-one-pool`](catalog/rules/mongo/one-client-one-pool.md): One MongoClient per process: it IS the pool
- [`reads-aggregate-writes-bulk`](catalog/rules/mongo/reads-aggregate-writes-bulk.md): Reads shape and bound in the database; multi-document writes are one bulkWrite
- [`writes-are-atomic`](catalog/rules/mongo/writes-are-atomic.md): A write is one atomic operation; what spans collections is a transaction

**multi-tenant**

- [`no-role-crosses-a-tenant`](catalog/rules/multi-tenant/no-role-crosses-a-tenant.md): No role inside a tenant ever crosses one, and isolation is proved with a second tenant

**nginx**

- [`modsecurity-tuning`](catalog/rules/nginx/modsecurity-tuning.md): ModSecurity + CRS: detect first, tune to the stack, exclude narrowly
- [`nginx-production`](catalog/rules/nginx/nginx-production.md): NGINX in front of containers resolves by name with a TTL, logs to stdout, and sends headers always

**postgres**

- [`postgres-migrations-never-stop-traffic`](catalog/rules/postgres/postgres-migrations-never-stop-traffic.md): A migration never stops traffic
- [`postgres-one-pool-per-process`](catalog/rules/postgres/postgres-one-pool-per-process.md): One pool per process, in one place
- [`postgres-queries-are-null-safe-and-bounded`](catalog/rules/postgres/postgres-queries-are-null-safe-and-bounded.md): A query survives NULLs, and reads a bounded amount
- [`postgres-types-say-what-they-hold`](catalog/rules/postgres/postgres-types-say-what-they-hold.md): A column's type says what it holds
- [`postgres-values-are-bound`](catalog/rules/postgres/postgres-values-are-bound.md): A value is bound, never written into the SQL text

**python**

- [`python-errors-and-resources`](catalog/rules/python/python-errors-and-resources.md): Errors are handled where something can be done; every resource closes itself

**react**

- [`react-accessible-controls`](catalog/rules/react/react-accessible-controls.md): Every control has a name, and every dialog says it is one
- [`react-state-and-effects`](catalog/rules/react/react-state-and-effects.md): A failed request says so, and a slow response never overwrites a newer one

**reverse-engineering**

- [`a-field-may-be-an-index`](catalog/rules/reverse-engineering/a-field-may-be-an-index.md): Before a field is read as a value, test whether it is an index, and from which base
- [`a-negative-names-what-was-scanned`](catalog/rules/reverse-engineering/a-negative-names-what-was-scanned.md): A negative result names what was scanned, and a positive one its noise floor
- [`account-every-term`](catalog/rules/reverse-engineering/account-every-term.md): A computed value is a sum: account for every term
- [`addresses-name-their-space`](catalog/rules/reverse-engineering/addresses-name-their-space.md): Every address names its space, and a table its bounds
- [`catalog-entry-exists`](catalog/rules/reverse-engineering/catalog-entry-exists.md): A step naming a reverse-engineered module is not ticked until its catalog entry exists
- [`circuits-through-the-skill`](catalog/rules/reverse-engineering/circuits-through-the-skill.md): A schematic, a service manual or a data sheet is read through read-a-circuit-diagram, never at a glance
- [`decode-from-a-proven-boundary`](catalog/rules/reverse-engineering/decode-from-a-proven-boundary.md): A listing counts only from an address a vector or a call target reached
- [`every-law-has-a-source`](catalog/rules/reverse-engineering/every-law-has-a-source.md): Every law carries its source, and a guess is a debt
- [`factory-banks-are-records`](catalog/rules/reverse-engineering/factory-banks-are-records.md): A factory bank lives in the archive, and the library keeps its record: never its bytes, never its names
- [`findings-are-withdrawn-in-place`](catalog/rules/reverse-engineering/findings-are-withdrawn-in-place.md): A finding is withdrawn in place, with the same evidence a claim needs
- [`firmware-stays-out`](catalog/rules/reverse-engineering/firmware-stays-out.md): Firmware stays out of git: ship facts, never bytes
- [`house-tools-live-in-the-library`](catalog/rules/reverse-engineering/house-tools-live-in-the-library.md): A disassembler or an emulator is written once, in the reference library, never inside one project
- [`layout-closes-on-itself`](catalog/rules/reverse-engineering/layout-closes-on-itself.md): A layout is proved by arithmetic that closes and was not used to fit it
- [`names-before-code`](catalog/rules/reverse-engineering/names-before-code.md): The machine's own names come first: the manual, then the strings, then the code
- [`recordings-in-one-folder`](catalog/rules/reverse-engineering/recordings-in-one-folder.md): Recordings live in one folder outside the repo, never in a build or a worktree
- [`reproduction-or-original`](catalog/rules/reverse-engineering/reproduction-or-original.md): Say whether this is a reproduction or an original: the laws differ
- [`two-sources-before-naming`](catalog/rules/reverse-engineering/two-sources-before-naming.md): Two independent sources before anything is named

**rust**

- [`rust-async-never-blocks`](catalog/rules/rust/rust-async-never-blocks.md): An async function never blocks its thread
- [`rust-borrow-before-you-clone`](catalog/rules/rust/rust-borrow-before-you-clone.md): Borrow first: a clone is a decision, never a way past the borrow checker
- [`rust-errors-are-returned`](catalog/rules/rust/rust-errors-are-returned.md): An error is returned; a panic states why it cannot happen
- [`rust-lints-are-the-gate`](catalog/rules/rust/rust-lints-are-the-gate.md): `cargo clippy -D warnings` and `cargo fmt --check` are the gate
- [`rust-unsafe-is-proved`](catalog/rules/rust/rust-unsafe-is-proved.md): Every unsafe block says why it is sound

**shell**

- [`kill-only-your-own`](catalog/rules/shell/kill-only-your-own.md): A script stops only the processes it started
- [`shell-strict-and-quoted`](catalog/rules/shell/shell-strict-and-quoted.md): Shell fails loudly and quotes everything

**shell-hooks**

- [`hooks-portable-anchored-quoted`](catalog/rules/shell-hooks/hooks-portable-anchored-quoted.md): A hook is portable, anchored, quoted, and fails open on its own bugs only

**sound-design**

- [`algorithms-are-data`](catalog/rules/sound-design/algorithms-are-data.md): A machine's algorithm list is real only if each one is the right kind of effect
- [`counter-oscillators-quantise`](catalog/rules/sound-design/counter-oscillators-quantise.md): A counter-clocked oscillator's pitch is an integer divisor, and the model rounds it
- [`full-matrix-first`](catalog/rules/sound-design/full-matrix-first.md): The engine carries the machine's whole modulation matrix the day its offsets land
- [`gate-both-faults`](catalog/rules/sound-design/gate-both-faults.md): A fix to a detector is gated against the opposite fault too
- [`generator-owns-its-output`](catalog/rules/sound-design/generator-owns-its-output.md): A generator removes its own stale output
- [`measure-the-placement`](catalog/rules/sound-design/measure-the-placement.md): A feature gets the control travel its measured audibility earns
- [`measurements-are-cached-by-input`](catalog/rules/sound-design/measurements-are-cached-by-input.md): A measuring tool does not repeat unchanged work
- [`meter-before-engine`](catalog/rules/sound-design/meter-before-engine.md): Suspect the meter before the engine, and make the render repeat
- [`model-the-mechanism`](catalog/rules/sound-design/model-the-mechanism.md): Model the machine's own mechanism, not a generic stand-in
- [`neutral-is-exact`](catalog/rules/sound-design/neutral-is-exact.md): A control at its neutral computes exactly nothing
- [`no-unit-session-while-the-user-is-at-it`](catalog/rules/sound-design/no-unit-session-while-the-user-is-at-it.md): No hardware session runs while the user is at the device, unless the conversation asks for it
- [`presets-are-named-and-neutral`](catalog/rules/sound-design/presets-are-named-and-neutral.md): Presets carry the author's names, INIT stays neutral, a bank shows the engine, levels are measured
- [`reference-presets-are-statistics-only`](catalog/rules/sound-design/reference-presets-are-statistics-only.md): Other makers' presets are read for aggregates only
- [`reset-before-apply`](catalog/rules/sound-design/reset-before-apply.md): The engine resets as the machine does, before every patch and at startup
- [`seeds-are-hashed`](catalog/rules/sound-design/seeds-are-hashed.md): A generator derives each item's seed by hashing the run seed with the item's index
- [`test-off-the-easy-point`](catalog/rules/sound-design/test-off-the-easy-point.md): Test where a wrong answer cannot pass
- [`unreachable-is-said`](catalog/rules/sound-design/unreachable-is-said.md): What cannot be reached is said, never clamped
- [`waveforms-and-octaves`](catalog/rules/sound-design/waveforms-and-octaves.md): A waveform can be data, an oscillator or a generator; an octave can be locked or free

**stellix**

- [`stellix-deterministic-world`](catalog/rules/stellix/stellix-deterministic-world.md): Same playing from the same state gives the same sound and the same picture
- [`stellix-reset-generated`](catalog/rules/stellix/stellix-reset-generated.md): Reset is generated from the records, never written by hand
- [`stellix-world-snapshot`](catalog/rules/stellix/stellix-world-snapshot.md): The painter sees the world only through one plain-data snapshot
- [`world-continuous-collision`](catalog/rules/stellix/world-continuous-collision.md): Every hit inside a tick is found exactly once and placed at its sample
- [`world-fp-determinism`](catalog/rules/stellix/world-fp-determinism.md): The world gives bit-identical results on Mac and Windows

**stored-text**

- [`stored-text-renders-once`](catalog/rules/stored-text/stored-text-renders-once.md): Text from a database reaches the page through one renderer

**synth-creator**

- [`chart-first`](catalog/rules/synth-creator/chart-first.md): The chart of every module and route is committed before the code
- [`copy-trees-read-only`](catalog/rules/synth-creator/copy-trees-read-only.md): Copy trees: copied, pinned, read-only
- [`debug-by-measurement`](catalog/rules/synth-creator/debug-by-measurement.md): Debug by measuring, one hypothesis at a time
- [`docs-are-current`](catalog/rules/synth-creator/docs-are-current.md): The generated machine documents are current, or the build fails
- [`done-means-fresh-evidence`](catalog/rules/synth-creator/done-means-fresh-evidence.md): "Done" means evidence from this turn
- [`edits-paced-like-the-panel`](catalog/rules/synth-creator/edits-paced-like-the-panel.md): A unit that runs the machine's real firmware feeds it edits at its own panel's rate: newest only, in time
- [`hooks-and-gates`](catalog/rules/synth-creator/hooks-and-gates.md): Hooks, gates and tools: each seen red, each fault logged
- [`long-work-in-the-background`](catalog/rules/synth-creator/long-work-in-the-background.md): Long work runs in the background, and a warning about time is acted on
- [`the-launched-app-proves-the-step`](catalog/rules/synth-creator/the-launched-app-proves-the-step.md): A step that touches sound or UI is proved on the app the user opens, by six gates every synth has
- [`timing-from-synthcore`](catalog/rules/synth-creator/timing-from-synthcore.md): Time and keys come from synthcore: one clock, written once
- [`ui-drawn-in-code`](catalog/rules/synth-creator/ui-drawn-in-code.md): The UI is drawn in code, from the reference, and never prototyped in HTML

**tui**

- [`tui-resize-and-screen`](catalog/rules/tui/tui-resize-and-screen.md): A TUI owns the alternate screen, clears before the framework draws, and treats size as state

**ui-craft**

- [`apps-are-not-pages`](catalog/rules/ui-craft/apps-are-not-pages.md): App screens and pages are different things
- [`data-tells-the-truth`](catalog/rules/ui-craft/data-tells-the-truth.md): Numbers on a screen tell the truth, and add up
- [`dates-and-numbers`](catalog/rules/ui-craft/dates-and-numbers.md): Dates and numbers are formatted for the reader, and line up
- [`forms-never-fight`](catalog/rules/ui-craft/forms-never-fight.md): A form never fights the person filling it in
- [`interface-copy`](catalog/rules/ui-craft/interface-copy.md): Interface copy says what happens, and proof is never invented
- [`motion-is-rare`](catalog/rules/ui-craft/motion-is-rare.md): Motion is rare, interruptible and optional
- [`no-generated-look`](catalog/rules/ui-craft/no-generated-look.md): No generated look: every default is a choice or it goes
- [`page-holds-its-frame`](catalog/rules/ui-craft/page-holds-its-frame.md): A page holds its frame: a title, equal margins, no accidental holes
- [`page-proved-rendered`](catalog/rules/ui-craft/page-proved-rendered.md): A page is proved rendered, not read
- [`pictures-do-a-job`](catalog/rules/ui-craft/pictures-do-a-job.md): Pictures: real things first, one strong image over six small ones
- [`pointer-feedback`](catalog/rules/ui-craft/pointer-feedback.md): Everything the pointer can act on says so
- [`screen-answers-one-question`](catalog/rules/ui-craft/screen-answers-one-question.md): A screen answers one question, and the biggest thing on it is the answer
- [`survives-real-data`](catalog/rules/ui-craft/survives-real-data.md): Every screen survives real data: long, empty, loading and failed
- [`touch-and-small-screens`](catalog/rules/ui-craft/touch-and-small-screens.md): Touch, zoom and small screens are not an afterthought
- [`type-space-colour`](catalog/rules/ui-craft/type-space-colour.md): Type, space and colour: a few strong choices, measured
- [`url-holds-the-state`](catalog/rules/ui-craft/url-holds-the-state.md): The URL holds the state, and a destructive action can be taken back

**web**

- [`accessibility`](catalog/rules/web/accessibility.md): Accessibility is built in with the right element, never bolted on
- [`client-boundaries`](catalog/rules/web/client-boundaries.md): The client bundle holds no server code, no secrets, and navigates only through the router
- [`production-build`](catalog/rules/web/production-build.md): The production build serves from its own origin, hashed, minified, and runs once at the end
- [`secrets-not-in-the-browser`](catalog/rules/web/secrets-not-in-the-browser.md): Long-lived secrets stay out of browser storage
- [`styles-live-in-stylesheets`](catalog/rules/web/styles-live-in-stylesheets.md): Styles live in stylesheets, mobile-first, and every clickable thing shows a pointer
- [`tailwind-v4`](catalog/rules/web/tailwind-v4.md): Tailwind 4: borders default to currentColor, unlayered CSS beats utilities, tokens live in @theme
- [`ui-primitives-one-module`](catalog/rules/web/ui-primitives-one-module.md): One UI primitives module; pages compose it and never hand-roll a control
- [`web-performance`](catalog/rules/web/web-performance.md): Performance is decided up front: first paint first, everything else deferred

**websocket**

- [`identity-comes-from-the-connection`](catalog/rules/websocket/identity-comes-from-the-connection.md): Identity comes from the connection, and every message is authorised

**writing**

- [`ascii-no-em-dash`](catalog/rules/writing/ascii-no-em-dash.md): ASCII only, and never an em dash
- [`cut-the-padding`](catalog/rules/writing/cut-the-padding.md): Cut about half: say the thing, one concrete consequence, stop
- [`direct-voice`](catalog/rules/writing/direct-voice.md): A direct voice: say it plainly, and sound like the author
- [`no-cargo-cult`](catalog/rules/writing/no-cargo-cult.md): No cargo cult: these rules are about cadence, not a word list
- [`no-scaffolding`](catalog/rules/writing/no-scaffolding.md): Scaffolding is the slop shape; a real list is short and ragged
- [`no-stock-language`](catalog/rules/writing/no-stock-language.md): No stock language: say what is, name who said it
- [`no-time-or-date`](catalog/rules/writing/no-time-or-date.md): No invented time or date
- [`rhythm-like-talk`](catalog/rules/writing/rhythm-like-talk.md): Rhythm like talk: no mirrored, tripled or aphoristic shapes
- [`write-from-your-own-corner`](catalog/rules/writing/write-from-your-own-corner.md): Write from your own corner, end on the ask, hedge like a person

**zod**

- [`env-shapes-only`](catalog/rules/zod/env-shapes-only.md): env.ts holds the shape of the environment, never a value; .env is never committed
- [`zod-4-schemas`](catalog/rules/zod/zod-4-schemas.md): Zod 4 schemas live only in the schemas folder, written once and imported everywhere
