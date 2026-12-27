# Rules

Part of the [claude-packs README](../README.md). Written by `node scripts/counts.mts` from the packs: 357 rules in 39 packs.

**ai**

- `ai-input-sha-boundary`: Untrusted text reaches a model only inside a per-call SHA-256 boundary
- `llm-pipeline-security`: Untrusted content in, nothing escapes: tiers, a closed capability allowlist, validated output

**audio-core**

- `a-control-is-proved-through-its-input`: A control is proved through its own input path
- `a-control-that-does-nothing-is-dimmed`: A control that does nothing in the current patch is dimmed, and follows the patch at once
- `asset-format-and-reader`: Changing an asset format is two changes: the files and the reader
- `audio-thread-realtime-safe`: The audio thread never allocates, locks, waits or does I/O
- `audio-ui-thread-handoff`: Audio and UI threads talk only through atomics and lock-free FIFOs
- `boundary-tests-cross-the-boundary`: A thread or process boundary is tested from both sides at once
- `build-flags-safe`: Build flags: warnings are errors, no fast-math
- `cached-parameter-pointers`: Parameter pointers are looked up once, never per block
- `census-before-the-prompt`: An edit-layer prompt prints only census text: sourced rows, every label a row, every row on one page
- `clang-tidy-core-guidelines`: General C++ hygiene is checked by clang-tidy, not by memory
- `colour-by-role`: Colour says what a control does, dusty and never neon, and red is never a knob
- `column-names`: Each functional block is a column, named at its foot
- `control-reaches-every-surface`: A new or changed control is proven at every surface it has
- `cpu-worst-case-per-block`: CPU is judged by the worst block, not the average
- `curve-screen-drags`: A drag on a drawn curve uses one model and one time axis
- `dc-block-after-asymmetry`: Asymmetric stages are followed by a DC blocker
- `discrete-params-snap`: Stepped parameters store the step, never the raw host value
- `display-echo`: The primary display echoes every touched control
- `display-expands-to-a-layer`: Every display can expand into a full-window layer for easy editing
- `displays-carry-their-scale`: Every display shows its scale, its handles and, where it fits, an assignable morph point
- `double-where-precision-matters`: Phase, sample rate and coefficients are computed in `double`
- `editor-destruction-order`: An editor comes apart in order: attachments first, and the processor never holds it
- `editor-gate-runs-in-a-fresh-process`: The editor gate runs each case in a fresh process
- `editor-paints-what-changed`: An editor paints and updates only what changed, paced to the display, and its frame time is measured
- `every-time-control-syncs`: One master clock, and every time-based control has its own sync
- `filters-stable-under-modulation`: Modulated filters stay stable and accurate under audio-rate modulation
- `host-parameter-names`: A parameter is named for the host as its design names it
- `host-parameters-at-scale`: Host parameters stay bounded, collision-free, and recorded as gestures
- `house-control-behaviours`: Every control behaves the house way
- `instance-grid`: Instances of one thing sit in a selector grid, told apart by header or cell
- `interfaces-refuse-mismatches`: A shared oscillator, filter or control interface refuses a mismatch
- `keys-belong-to-the-keyboard`: The computer keyboard plays notes, and nothing else takes it, outside a text field the user opened
- `knob-anatomy`: A knob shows its name, its value and its range, and a hub carries its satellites
- `knob-gestures`: Every knob answers the same gestures
- `main-volume-knob`: Every plugin has a main volume knob, and it is never hidden
- `math-domain-guards`: Math functions are only ever given values inside their domain
- `modulated-delay-interpolation`: Modulated delays read with a proper interpolator
- `modulation-by-drag-and-drop`: Modulation is made by dragging a source onto a knob
- `modulation-overview-page`: Every synth has a modulation page in settings that shows every route
- `module-kill-switch`: A module's ON lamp is a kill switch, every module ships off, and a bypass is the whole unit
- `multiband-phase-coherent`: Multiband splits sum back flat, and dynamics detect in the log domain
- `nonlinear-stages-antialiased`: Nonlinear stages are antialiased, except deliberate crushers
- `note-ledger-and-pedals`: Every note-on owes a note-off: one ledger tracks them all
- `one-formula-per-value`: A value the user sees and the sound uses comes from one formula
- `one-route-one-expression`: A route two controls can express is stored once
- `optimisations-are-null-tested`: Every optimisation and refactor of DSP is proven by a null test
- `oscillators-bandlimited`: Oscillator edges are band-limited
- `output-guard-last-stage`: Every unit's last stage is an output guard that mutes a runaway, says so, and offers a way back
- `output-limiter`: The output limiter never lets a sample past its ceiling and reports its latency
- `pan-and-mix-equal-power`: On an original, pan and dry/wet are equal power
- `panel-colour-safe`: On an original, no state shows by colour alone
- `panel-icons`: The icons of a plugin panel use standard metaphors, one stroke weight, dim at rest
- `panel-sizes-by-kind`: Sizes and type come from one table of tokens, by kind of control, measured from the house reference plugin
- `panel-surfaces`: A panel is three surface levels, no more
- `panel-tabs`: Tabs sit in one row under the panel's title, the active one in orange
- `parameter-ids-never-change`: Parameter and control IDs never change once assigned
- `params-and-state-thread-safe`: Parameters and state are safe to touch from any host thread
- `params-snapshot-per-block`: Each block reads its parameters once, into a plain snapshot
- `patch-display-steps-and-opens`: The edit layer's patch display has previous and next arrows, and a click on it opens the presets page
- `patch-excludes-performance-controls`: A patch stores every setting except the performance controls
- `per-sample-code-inlinable`: Per-sample code can be inlined: no virtual calls per sample
- `prepare-is-repeatable`: `prepareToPlay` can run any number of times and always leaves a clean state
- `presses-held-for-the-firmware`: A press is held as long as the firmware needs to see it, and a two-button gesture has its latch
- `recursive-state-nan-guard`: A NaN or Inf can never live in recursive state
- `release-lock`: At the first release, what a saved patch or a song depends on is locked, and only additions pass
- `reverb-loop-gain-bounded`: Reverb feedback can never exceed unity gain
- `sample-accurate-midi`: MIDI events land on their exact sample
- `sample-rate-and-block-size-from-host`: Sample rate and block size always come from the host
- `scoped-no-denormals`: Every `processBlock` starts with `ScopedNoDenormals`
- `section-header-and-lamp`: A sub-section starts with a header bar, and its lamp is its kill switch
- `settings-layer-owns-the-devices`: A plugin with its own settings owns the devices: one settings layer, no JUCE Options button
- `signal-reads-left-to-right`: On an original, a panel's layout follows the signal
- `smooth-continuous-parameters`: Every continuous parameter is smoothed per sample
- `state-load-versioned-and-safe`: Loading state is versioned and can never crash
- `straight-on-and-aligned`: A UI is drawn straight on, and everything aligns: basic UX comes before the picture
- `the-header-is-the-same-on-every-page`: Every page and layer has the same header, with volume, octave, patch display, FAV, SAVE and EDIT
- `ui-is-16-9-resizable`: The editor is designed on a 16:9 canvas and resizes at that fixed aspect
- `undo-one-gesture-one-step`: One gesture is one undo step; host automation never enters undo
- `voice-steal-fades`: A stolen voice fades out; it is never cut
- `voice-sum-headroom`: 96 voices summed can never clip the output stage
- `voices-spread-over-cores`: A machine one core cannot hold renders its voices on a worker pool, inside the block

**base**

- `a-closed-bug-names-its-prevention`: A closed bug names its prevention, or says why there is none
- `a-command-that-never-ends-has-a-timer`: A command that does not end by itself carries a timer
- `a-control-is-seen-to-fire`: A control is seen to fire, and a test can fail for the reason that matters
- `a-gate-measures-the-real-thing`: A gate opens, names and counts what it measures, so it cannot pass on nothing
- `a-step-cites-what-it-was-shown`: A step or a brief cites the past bugs it was shown
- `agent-model`: Every agent names its model, and Opus names its reason
- `agents-held`: A session with nobody there never ends its turn with an agent running
- `ask-the-language-server`: A definition or a caller is asked of the language server, not searched for as text
- `behaviour-lives-with-its-kind`: Behaviour lives with its kind: objects and tables, not branches
- `bug-fix-starts-red`: A bug fix starts with a test that fails for that bug
- `chips-are-filed-once`: A chip is filed once, in the reference library; a later machine only records itself on its page
- `comment-goes-after-the-code`: A comment goes at the end of its line, after the code, never in the middle of it
- `commit-says-why`: A commit says what changed, the evidence with numbers, and the failed attempt
- `debt-gates-fail-on-rise`: A count-of-debts gate keeps a floor, fails only on a rise, names its exemptions
- `depth-is-designed`: Depth is designed once: one light, a few levels as tokens, shadows and borders from the ground
- `field-map-over-if-runs`: Three ifs in a row on one object's fields: a field table and one loop
- `finished-work-lands`: Finished work lands: a finished branch is merged into the trunk and pushed
- `gates-never-move-the-cursor`: A gate never moves the user's cursor or posts input to the desktop
- `git-right-first-time`: Git in the form the guard takes, the first time
- `instances-by-index-identities-by-id`: Identical containers by index, different things by ID; never a literal of either in logic
- `lookup-over-if-chains`: Three branches on the same value: a lookup, not an if/else chain
- `making-line-first`: Write the making line before the first write
- `no-elided-code`: Write every line of the code: never leave a placeholder for the rest
- `open-items-tagged`: Every open item says whether someone decided it
- `page-matches-reference-look`: A page drawn from a reference picture matches its look, measured, not only its layout
- `plan-and-logs`: The plan and the logs: true, dated, never rewritten
- `read-why-before-paying`: Before filling a gap an audit finds, read why it is there
- `references-use-anchors`: Point at documents by anchor, never by line number
- `refusals-are-judged`: Every refusal is judged: right or wrong, with why
- `repeats-become-templates`: Anything repeated becomes a template: pick the form that fits the repeat
- `reuse-before-writing`: Look for the code before writing it
- `second-time-is-a-tool`: The second time a step is done by hand, make it a tool or a skill before going on
- `secrets-never-committed`: A secret never lands in git: it lives in an ignored .env and is read by name
- `skill-writing`: Skills, rules and agents: one job, triggers in the description, short
- `split-before-the-limit`: Split a file as it nears the line limit, not at it
- `subagent-dispatch`: Dispatching subagents: name the model, pass files, demand a status
- `test-only-what-changed`: Tests run for what changed; the whole suite runs only when the user asks for it
- `test-the-template-once`: Anything used more than once is one template: changed once, tested once
- `tests-never-touch-user-files`: A test never reads or writes a user's files: it gets copies in a fresh temporary folder
- `unattended-runs`: An unattended run takes the recommended choice and records it
- `untrusted-content-boundary`: Text from outside reaches a model only inside a per-call SHA-256 boundary
- `work-inside-the-project`: Work for a project happens inside that project, always

**ci**

- `ci-covers-what-ships`: CI builds and tests every language the repo ships, with pinned tools and stated permissions
- `generated-files-have-no-diff`: Regenerating a generated file gives no diff

**content-site**

- `content-has-one-source`: A page has one source, and what is built from it is never edited
- `media-is-sized`: Images are sized and light, and big files stay out of git
- `page-head-is-complete`: Every public page has a complete head
- `public-forms-are-defended`: A public form expects abuse: rate limits, a real challenge, moderation

**cpp**

- `cpp-absent-and-failed-are-types`: "Maybe absent" and "may fail" are in the type
- `cpp-builds-everywhere`: A project builds on every platform it claims, from a fresh clone
- `cpp-builds-share-one-compiler-cache`: Compile once: every build uses one shared compiler cache and compiles only what its change reaches
- `cpp-faults-only-in-the-test-build`: A planted fault and a test lever compile only in the test build
- `cpp-find-with-the-library`: Find with the library: a search loop is written once, if at all
- `cpp-gates-share-one-reader`: Gates, probes and tests share one reader: find, press, drag and read are written once
- `cpp-headers-declare`: A header declares and stands alone; a class that outgrows a file gets fewer jobs
- `cpp-names-are-unique-in-the-tree`: A name that several units share is prefixed with its unit
- `cpp-no-pointer-into-growing-container`: Never keep a pointer into a container that can grow
- `cpp-numbers-and-casts`: Numbers have names, and casts come after the range check
- `cpp-static-analysis-runs`: Static analysis runs in the path of landing work, over every header
- `cpp-thread-contracts-are-code`: A thread rule is something the compiler or a debug run can reject, not a comment

**docker**

- `compose-pinned-and-closed`: Compose: images are pinned, and a database has auth
- `compose-swarm-safe`: Compose files are written for Swarm from day one
- `docker-exec-form`: Node is PID 1 in exec form, with init, or it never hears SIGTERM
- `dockerfile-multistage`: The image is built in stages: dependencies and build, then a small runtime with production modules only
- `dockerfile-production`: The image is small, pinned, non-root, and shuts down cleanly

**dynamic-data**

- `a-list-is-a-saved-query`: A list, a filter, a chart and a dashboard tile are one saved query
- `definitions-are-validated-data`: A definition is data, and it is validated on every save
- `every-dynamic-surface-has-a-boundary`: Configurable is never unbounded: every dynamic surface has a declared boundary
- `fields-have-owners`: Every field has an owner, and a human edit wins over an import
- `imports-drop-nothing`: An import drops nothing silently, and every run can be traced
- `one-definition-many-surfaces`: A field is declared once, and every surface comes from that definition
- `one-fact-one-place`: A fact is stored once, and what is derived is never stored beside it
- `rules-live-in-the-engine`: The engine enforces, and the UI only reflects
- `saves-are-patches`: A save is a patch of changed paths, with a base version
- `tenant-costs-one-document`: A new tenant costs one document: no files, no builds

**fastify**

- `credentials-and-input`: Passwords are slow-hashed, secrets compared constant-time, regexes never built from input
- `security-one-switch`: Security hardening is production machinery: one `isProd` switch, off in dev, proven by the prod gate
- `streams-and-hijacks`: A hijacked reply handles its own errors; a stream has an error listener and a stop
- `tests-use-inject`: API tests go through Fastify's inject(), never a bound port
- `three-layers`: Three layers, one direction: routes → handlers → adapters
- `trust-config-not-headers`: Origin, protocol and cookie flags come from config, never from request headers

**full-stack**

- `stack-is-fastify-and-nextjs`: The stack is Fastify and Next.js. Never Express, never Vite.

**go**

- `go-errors-are-handled`: Every error is handled or returned, wrapped with what was being done

**gpu-painter**

- `dawn-build-and-shaders`: Dawn is pinned and built by us; shaders are embedded and validated at build time
- `dawn-device-and-render-thread`: One Dawn device per process, one render thread, and every GPU call on it
- `gpu-antialiasing`: Thin lines are antialiased in the shader; MSAA only for silhouettes
- `gpu-blend-order`: Draw order: opaque, then additive glows, then sorted transparency, then overlay
- `gpu-bloom`: Bloom is a thresholdless mip pyramid with firefly suppression
- `gpu-frame-budget`: The space meets its frame budget on the minimum machine, with several copies open
- `gpu-frame-pacing-and-power`: Frames are drawn only when something changes, at the lowest rate that looks right
- `gpu-frame-work`: Everything is drawn on the graphics card; the CPU only hands over the snapshot
- `gpu-golden-images`: What the 3D space looks like is proven by golden images
- `gpu-hdr-and-tonemap`: Render in linear HDR, tonemap once with PBR Neutral, output sRGB
- `gpu-picking-on-cpu`: Hover and drag picking is a CPU ray test against the frame's own transforms
- `gpu-render-lifecycle`: The painter starts after the window exists, renders only while visible, and stops before anything is freed
- `gpu-text-atlas`: Text is drawn from a glyph atlas the app builds from the shipped fonts
- `gpu-travellers-from-snapshot`: Travellers are drawn from the world snapshot, never simulated on the GPU
- `hover-every-pressable`: Whatever the pointer can act on says so: a cursor for the interaction, a small effect on the hovered thing

**hook-proof**

- `a-refusal-is-exit-2`: A refusal is exit 2: everything else lets the call through

**host-agent**

- `root-on-other-machines`: Root on someone else's machine: verify, keep secrets off the command line, replace atomically

**html-ui**

- `email-html-escapes`: HTML email escapes every value, as a page does
- `server-html-escapes-everything`: Every value in server-rendered HTML is escaped; styling and script are never inline

**http-api**

- `adapters-one-db-gateway`: One database gateway: every query goes through it, chain keys first
- `apis-are-versioned`: Every API is versioned from its first route, and a version never breaks
- `credentials-handled-safely`: Credentials are short-lived, hashed at rest and never in a record
- `handlers-own-the-work`: A handler does the work through adapters and answers in the one error contract
- `health-and-correlation`: Health, a correlation id and the remote ip on every log line; security on behind one switch
- `one-error-contract`: One error contract for every failure the API returns
- `routes-are-thin`: A route is thin: it names the path, its schemas and its handler, nothing else
- `routes-scope-to-the-caller`: Every route ties a record to its caller, and every guard fails closed
- `routes-validate-and-answer`: Input is validated at the edge, and what goes back gives nothing away

**instrument-shell**

- `a-scope-is-honest`: A scope shows the signal at a fixed scale, triggered by the engine
- `build-stamp-on-the-panel`: Every plugin shows which build it is, on its panel
- `caps-are-one-limit`: A pool's cap, its grid and its counter type are one number, and overflow is refused aloud
- `effects-have-an-audition-source`: An effects unit can be heard with no DAW: it carries its own audition source
- `fold-keeps-every-route`: A collapse never hides a route
- `hidden-under-a-layer-is-idle`: What a layer hides does no work: covered parts are not drawn, moved or animated
- `maker-mark-after-the-name`: Every synth's panel and full-window layers carry the maker's mark on one line after the synth's name
- `menu-is-one-route-table`: A menu is one route table: the code and the tests read it, and the diagram is drawn from it
- `one-owner-of-the-notes`: One owner holds the notes: exclusion between note sources lives in the state
- `patch-inspector`: A patch inspector shows the stored, live and previous value of every parameter
- `quiet-announces-itself`: Deliberate silence says why
- `render-the-extremes`: Render the widest and narrowest machine, at opening size
- `selection-never-dangles`: A selection clears when what it points at is deleted or reshaped
- `session-blob-append-only`: A saved session is append-only: every old one still loads
- `window-opens-from-the-display`: The editor opens at a size computed from the display, by one function

**js-ts**

- `await-handled-at-a-boundary`: Every await is handled somewhere on purpose: at a boundary, for cleanup, or to recover
- `env-through-config`: Environment variables only through one validated config
- `errors-never-swallowed`: Errors are typed, thrown as Error, and never swallowed
- `files-under-300-lines`: No source file over 300 lines
- `guard-clauses-over-nesting`: Guard clauses over nesting
- `json-only-through-one-helper`: JSON goes in and out through one helper; a logger never throws
- `named-constants-not-magic-numbers`: Named constants, not magic numbers
- `no-any`: No `any`
- `no-console`: No `console.*` in application code
- `no-floating-promises`: Every promise is awaited, returned or explicitly voided
- `no-param-mutation`: Never mutate a function's inputs
- `no-unsafe-assertions`: No non-null `!` and no casting object literals
- `one-logger`: One logger, configured once, with a request id on every line
- `outbound-calls-have-a-limit`: Every outbound call has a deadline, and a server stops cleanly
- `parallel-independent-awaits`: Independent async work runs in parallel
- `process-lifecycle`: The process shuts down on purpose: server first, then the database, then exit
- `schema-single-source-of-truth`: One Zod schema per entity; everything else is derived from it
- `secrets-stay-secret`: A secret never reaches a log, a default or Math.random
- `small-functions`: Functions stay under 50 lines
- `test-names-describe-behavior`: Test names state the behavior; bodies are Arrange-Act-Assert
- `tests-can-fail`: A test imports the code it proves
- `ts-source-stays-plain`: TypeScript source stays plain: static imports, short lines, no embedded binaries, one sleep
- `tsconfig-strict`: tsconfig is strict and stays strict
- `typed-exports`: Explicit types on exports
- `types-once-at-the-edge`: A shared type is declared once, not cast at each use
- `typescript-only`: A TypeScript project gets no new .js, .mjs or .cjs source file
- `unions-over-enums`: String-literal unions over `enum`
- `zod-at-route-boundaries`: Every Fastify route declares a Zod schema

**midi**

- `arp-follows-the-machine`: An arpeggiator's semantics are read from the machine, never assumed
- `clock-is-a-pulse-stream`: MIDI clock is a pulse stream with no channel and no tempo message
- `imports-count-every-loss`: An import counts every loss, and the wire is not the storage
- `measure-the-clock-in-audio`: A clock is proved in the audio, by changing the tempo
- `nrpn-and-packed-values`: An NRPN number or a packed value is decoded and written back exactly
- `sync-is-a-mode`: Sync is a mode, and OFF is a sound
- `sysex-is-a-record`: A program is records: keep them together, and round-trip every byte

**mongo**

- `deletes-name-what-dies`: A delete names what to delete, never what to keep
- `driver-only-in-gateway`: The driver is touched in one gateway; features import functions from it
- `keys-hashed-input-picked`: Keys are matched by hash, and a stored document is built from named fields
- `one-client-one-pool`: One MongoClient per process: it IS the pool
- `reads-aggregate-writes-bulk`: Reads shape and bound in the database; multi-document writes are one bulkWrite
- `writes-are-atomic`: A write is one atomic operation; what spans collections is a transaction

**multi-tenant**

- `no-role-crosses-a-tenant`: No role inside a tenant ever crosses one, and isolation is proved with a second tenant

**nginx**

- `modsecurity-tuning`: ModSecurity + CRS: detect first, tune to the stack, exclude narrowly
- `nginx-production`: NGINX in front of containers resolves by name with a TTL, logs to stdout, and sends headers always

**postgres**

- `postgres-migrations-never-stop-traffic`: A migration never stops traffic
- `postgres-one-pool-per-process`: One pool per process, in one place
- `postgres-queries-are-null-safe-and-bounded`: A query survives NULLs, and reads a bounded amount
- `postgres-types-say-what-they-hold`: A column's type says what it holds
- `postgres-values-are-bound`: A value is bound, never written into the SQL text

**python**

- `python-errors-and-resources`: Errors are handled where something can be done; every resource closes itself

**react**

- `react-accessible-controls`: Every control has a name, and every dialog says it is one
- `react-state-and-effects`: A failed request says so, and a slow response never overwrites a newer one

**reverse-engineering**

- `a-field-may-be-an-index`: Before a field is read as a value, test whether it is an index, and from which base
- `a-negative-names-what-was-scanned`: A negative result names what was scanned, and a positive one its noise floor
- `account-every-term`: A computed value is a sum: account for every term
- `addresses-name-their-space`: Every address names its space, and a table its bounds
- `catalog-entry-exists`: A step naming a reverse-engineered module is not ticked until its catalog entry exists
- `circuits-through-the-skill`: A schematic, a service manual or a data sheet is read through read-a-circuit-diagram, never at a glance
- `decode-from-a-proven-boundary`: A listing counts only from an address a vector or a call target reached
- `every-law-has-a-source`: Every law carries its source, and a guess is a debt
- `factory-banks-are-records`: A factory bank lives in the archive, and the library keeps its record: never its bytes, never its names
- `findings-are-withdrawn-in-place`: A finding is withdrawn in place, with the same evidence a claim needs
- `firmware-stays-out`: Firmware stays out of git: ship facts, never bytes
- `house-tools-live-in-the-library`: A disassembler or an emulator is written once, in the reference library, never inside one project
- `layout-closes-on-itself`: A layout is proved by arithmetic that closes and was not used to fit it
- `names-before-code`: The machine's own names come first: the manual, then the strings, then the code
- `reproduction-or-original`: Say whether this is a reproduction or an original: the laws differ
- `two-sources-before-naming`: Two independent sources before anything is named

**rust**

- `rust-async-never-blocks`: An async function never blocks its thread
- `rust-borrow-before-you-clone`: Borrow first: a clone is a decision, never a way past the borrow checker
- `rust-errors-are-returned`: An error is returned; a panic states why it cannot happen
- `rust-lints-are-the-gate`: `cargo clippy -D warnings` and `cargo fmt --check` are the gate
- `rust-unsafe-is-proved`: Every unsafe block says why it is sound

**shell**

- `kill-only-your-own`: A script stops only the processes it started
- `shell-strict-and-quoted`: Shell fails loudly and quotes everything

**shell-hooks**

- `hooks-portable-anchored-quoted`: A hook is portable, anchored, quoted, and fails open on its own bugs only

**sound-design**

- `algorithms-are-data`: A machine's algorithm list is real only if each one is the right kind of effect
- `counter-oscillators-quantise`: A counter-clocked oscillator's pitch is an integer divisor, and the model rounds it
- `full-matrix-first`: The engine carries the machine's whole modulation matrix the day its offsets land
- `gate-both-faults`: A fix to a detector is gated against the opposite fault too
- `generator-owns-its-output`: A generator removes its own stale output
- `measure-the-placement`: A feature gets the control travel its measured audibility earns
- `measurements-are-cached-by-input`: A measuring tool does not repeat unchanged work
- `meter-before-engine`: Suspect the meter before the engine, and make the render repeat
- `model-the-mechanism`: Model the machine's own mechanism, not a generic stand-in
- `neutral-is-exact`: A control at its neutral computes exactly nothing
- `no-unit-session-while-the-user-is-at-it`: No hardware session runs while the user is at the device, unless the conversation asks for it
- `presets-are-named-and-neutral`: Presets carry the author's names, INIT stays neutral, a bank shows the engine, levels are measured
- `reference-presets-are-statistics-only`: Other makers' presets are read for aggregates only
- `reset-before-apply`: The engine resets as the machine does, before every patch and at startup
- `seeds-are-hashed`: A generator derives each item's seed by hashing the run seed with the item's index
- `test-off-the-easy-point`: Test where a wrong answer cannot pass
- `unreachable-is-said`: What cannot be reached is said, never clamped
- `waveforms-and-octaves`: A waveform can be data, an oscillator or a generator; an octave can be locked or free

**stellix**

- `stellix-deterministic-world`: Same playing from the same state gives the same sound and the same picture
- `stellix-reset-generated`: Reset is generated from the records, never written by hand
- `stellix-world-snapshot`: The painter sees the world only through one plain-data snapshot
- `world-continuous-collision`: Every hit inside a tick is found exactly once and placed at its sample
- `world-fp-determinism`: The world gives bit-identical results on Mac and Windows

**stored-text**

- `stored-text-renders-once`: Text from a database reaches the page through one renderer

**synth-creator**

- `chart-first`: The chart of every module and route is committed before the code
- `copy-trees-read-only`: Copy trees: copied, pinned, read-only
- `debug-by-measurement`: Debug by measuring, one hypothesis at a time
- `docs-are-current`: The generated machine documents are current, or the build fails
- `done-means-fresh-evidence`: "Done" means evidence from this turn
- `edits-paced-like-the-panel`: A unit that runs the machine's real firmware feeds it edits at its own panel's rate: newest only, in time
- `hooks-and-gates`: Hooks, gates and tools: each seen red, each fault logged
- `long-work-in-the-background`: Long work runs in the background, and a warning about time is acted on
- `the-launched-app-proves-the-step`: A step that touches sound or UI is proved on the app the user opens, by six gates every synth has
- `timing-from-synthcore`: Time and keys come from synthcore: one clock, written once
- `ui-drawn-in-code`: The UI is drawn in code, from the reference, and never prototyped in HTML

**tui**

- `tui-resize-and-screen`: A TUI owns the alternate screen, clears before the framework draws, and treats size as state

**ui-craft**

- `apps-are-not-pages`: App screens and pages are different things
- `data-tells-the-truth`: Numbers on a screen tell the truth, and add up
- `dates-and-numbers`: Dates and numbers are formatted for the reader, and line up
- `forms-never-fight`: A form never fights the person filling it in
- `interface-copy`: Interface copy says what happens, and proof is never invented
- `motion-is-rare`: Motion is rare, interruptible and optional
- `no-generated-look`: No generated look: every default is a choice or it goes
- `page-holds-its-frame`: A page holds its frame: a title, equal margins, no accidental holes
- `page-proved-rendered`: A page is proved rendered, not read
- `pictures-do-a-job`: Pictures: real things first, one strong image over six small ones
- `pointer-feedback`: Everything the pointer can act on says so
- `screen-answers-one-question`: A screen answers one question, and the biggest thing on it is the answer
- `survives-real-data`: Every screen survives real data: long, empty, loading and failed
- `touch-and-small-screens`: Touch, zoom and small screens are not an afterthought
- `type-space-colour`: Type, space and colour: a few strong choices, measured
- `url-holds-the-state`: The URL holds the state, and a destructive action can be taken back

**web**

- `accessibility`: Accessibility is built in with the right element, never bolted on
- `client-boundaries`: The client bundle holds no server code, no secrets, and navigates only through the router
- `production-build`: The production build serves from its own origin, hashed, minified, and runs once at the end
- `secrets-not-in-the-browser`: Long-lived secrets stay out of browser storage
- `styles-live-in-stylesheets`: Styles live in stylesheets, mobile-first, and every clickable thing shows a pointer
- `tailwind-v4`: Tailwind 4: borders default to currentColor, unlayered CSS beats utilities, tokens live in @theme
- `ui-primitives-one-module`: One UI primitives module; pages compose it and never hand-roll a control
- `web-performance`: Performance is decided up front: first paint first, everything else deferred

**websocket**

- `identity-comes-from-the-connection`: Identity comes from the connection, and every message is authorised

**writing**

- `ascii-no-em-dash`: ASCII only, and never an em dash
- `cut-the-padding`: Cut about half: say the thing, one concrete consequence, stop
- `direct-voice`: A direct voice: say it plainly, and sound like the author
- `no-cargo-cult`: No cargo cult: these rules are about cadence, not a word list
- `no-scaffolding`: Scaffolding is the slop shape; a real list is short and ragged
- `no-stock-language`: No stock language: say what is, name who said it
- `no-time-or-date`: No invented time or date
- `rhythm-like-talk`: Rhythm like talk: no mirrored, tripled or aphoristic shapes
- `write-from-your-own-corner`: Write from your own corner, end on the ask, hedge like a person

**zod**

- `env-shapes-only`: env.ts holds the shape of the environment, never a value; .env is never committed
- `zod-4-schemas`: Zod 4 schemas live only in the schemas folder, written once and imported everywhere
