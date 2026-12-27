# Lesson checks

Part of the [claude-packs README](../README.md). Written by `node scripts/counts.mts` from the packs: 365 lesson checks in 38 packs.

**ai**

- `boundary-computes-its-own-hash`: wrapForPlanner(x, sha256Hex(x), from) at five call sites is the hash computed by the caller, which one day disagrees with the text
- `model-call-needs-boundary`: This file calls a model but never applies the SHA-256 boundary
- `model-id-from-config`: A model id, max_tokens or beta flag as a literal at the call site is a setting nobody can change without a deploy
- `model-output-validated`: This file calls a model but never parses the result with a schema

**audio-core**

- `container-hover-includes-children`: JUCE sends a component a mouseExit when the pointer moves onto one of its children, so a hover flag driven by the container's own mouseEnter/mouseExit clears whenever the pointer is over a slider, knob or button inside it, and whatever the hover governs (a preview, a highlight) vanishes
- `denormals-not-in-prepare`: disableDenormalisedNumberSupport() only affects the calling thread
- `dsp-without-apvts`: DSP blocks take a plain parameter struct so the same sources build into the plugin, the tests and the benchmark
- `editor-repaint-on-change`: This timer repaints whether or not anything changed
- `editor-teardown-order`: This editor's destructor takes away the timer or the look-and-feel while a parameter attachment is still connected, and resets the attachment after
- `float-phase-or-rate`: Sample rate, phase and phase increment must be double (drift over long notes, tempo-synced clocks)
- `juce-snap-to-zero-off`: juce::dsp filters/oversampler only snap tiny values to zero on Intel builds (JUCE_SNAP_TO_ZERO is a no-op on Arm), so output depends on block size on x86 but not on Apple Silicon
- `keep-werror`: Warnings stay errors on our own targets
- `no-fast-math`: Fast-math and FMA contraction let the compiler assume no NaN/Inf and reorder or fuse operations
- `no-locale-change`: A plugin must never change the process locale
- `no-march-native`: -march=native/-mcpu=native tunes for the build machine
- `no-state-change-in-paint`: A paint draws and never changes state
- `processor-ends-through-the-guard`: This processor defines processBlock and names no output guard

**base**

- `a-closed-bug-names-its-prevention`: A bug closed with a cause and a fix and no word on what prevents it comes back in the next project, and the index of past bugs cannot say the kit already holds the fix (KWB-448)
- `field-map-over-if-runs`: Three or more ifs in a row on fields of the same object (if (args.filter?.flag !== undefined) filter.flags = …) grow by one line per field forever
- `gate-never-moves-the-cursor`: A gate that warps the system cursor or posts an OS input event takes the user's mouse while they work
- `lookup-over-if-chains`: Three or more branches on one value (if/else if, or ifs in a row that each return) are a lookup table (JS/TS) or an object per kind (C++
- `lookup-over-ternary-chains`: A ternary chain is a lookup table written as control flow
- `no-code-after-midline-comment`: A // put in the middle of a line swallows every statement after it, and it still compiles (it happened five times in one step)
- `no-elided-code`: Written source with an elided part (rest of code, existing code, implement here, a bare ..
- `one-walk-per-template`: A test that presses, clicks or drags every instance of one template repeats the same behaviour hundreds of times and proves nothing more than one press does
- `stub-reports-success`: A control that reports success and does nothing is worse than none, because the team stops looking
- `test-skip-on-failed-setup`: A skip that hides a failed setup reports green on a broken product
- `tests-run-in-a-temp-folder`: A test target whose run environment names a path under the user's home reads and may write the user's own files, so it passes or fails by what this user has done in the app

**ci**

- `ci-permissions-stated`: With no permissions block a workflow gets the repository default, which can write
- `ci-tools-pinned`: A floating tool version changes the build under you, and the Dockerfile that pins it no longer matches

**content-site**

- `captcha-is-not-constant`: A constant captcha answer is passed by any script that has seen it once
- `img-has-size`: An image with no size makes the page jump as it loads
- `page-head-complete`: A page with no canonical, description or social image is found less, and shared badly

**cpp**

- `cpp-clamp-before-cast`: Casting a NaN or an out-of-range float to an integer is undefined, so a clamp after the cast comes too late
- `cpp-find-with-the-library`: A search loop over a list, compared on one member, is short enough to be copied everywhere, and every copy treats a miss its own way
- `cpp-hardened-test-build`: Standard library hardening turns an out-of-range index into a stop instead of silent memory access
- `cpp-m-pi-not-standard`: M_PI is not standard C++
- `cpp-no-atoi`: atoi cannot report failure, and stoi reports it by throwing, so neither belongs on text the program did not write itself
- `cpp-no-const-cast`: const is a promise to the caller, and the compiler keeps trusting it after the cast has broken it
- `cpp-no-float-loop-counter`: A float counter drifts, so the trip count depends on accumulated rounding
- `cpp-no-getenv-in-product`: A shipped binary must not read switches from the environment
- `cpp-no-mutable-global`: A mutable global can be written by anything, from any thread, in any order
- `cpp-no-mutable-local-static`: A mutable static is one value for the whole process, shared by every instance and every thread, with nothing to say so
- `cpp-no-unchecked-fwrite`: A truncated output file is read later as data, far from the failure
- `cpp-no-using-namespace-in-header`: A using directive in a header changes name lookup in every file that includes it
- `cpp-no-zero-size-array`: GCC allows an empty array as an extension, and MSVC refuses it, so the build breaks on Windows only
- `cpp-numbers-pi`: A constant typed by hand comes in several spellings and precisions

**docker**

- `alpine-with-native-build`: Alpine (musl) plus native modules (bcrypt, sharp, canvas, better-sqlite3, node-gyp) means compiling in the image with build-base/python3 and prebuilt binaries that do not match
- `compose-db-needs-auth`: A database with no auth belongs to every container on its network
- `compose-image-pinned`: A floating tag changes under a restart
- `compose-no-hardcoded-ip`: Container IPs change on every restart, scale and update
- `compose-no-host-bind-for-data`: A host-path bind mount breaks the moment the container lands on another node
- `compose-no-plaintext-secret`: A password, token or key as a literal in compose `environment:` is readable in the file, in `docker inspect` and in the repo
- `compose-no-swarm-ignored-keys`: docker stack deploy silently ignores restart, container_name, depends_on, links and network_mode
- `compose-overlay-not-bridge`: bridge networks are single-host
- `compose-restart-has-a-limit`: This restart_policy has no max_attempts, and Docker's default is unlimited retries
- `compose-service-needs-healthcheck`: This service has no healthcheck
- `compose-service-needs-init`: This service has no `init
- `copy-needs-chown-with-user`: Files copied as root are unwritable by the USER the app runs as
- `copy-source-before-deps`: COPY
- `docker-exec-form`: Shell-form CMD/ENTRYPOINT runs the app under sh -c
- `dockerfile-needs-healthcheck`: Without a HEALTHCHECK, rolling updates and rollback have nothing to decide on and a dead service stays in rotation
- `dockerfile-needs-user`: A container running as root is a root shell one escape away
- `dockerignore-has-the-basics`: Without node_modules, .git, .env and dist in .dockerignore the build context is huge and the host's node_modules, secrets and stale builds land in the image
- `gitattributes-forces-lf`: Without `* text=auto eol=lf` a Windows checkout converts scripts and Dockerfiles to CRLF and the container cannot run them
- `health-checks-nothing`: A health check that always says ok keeps a broken service in rotation
- `no-crlf-in-scripts`: A shell script with CRLF endings fails inside Linux containers with 'no such file or directory' on the shebang
- `no-latest-base`: An unpinned or :latest base image changes under you between builds
- `no-secret-in-image`: ENV/ARG values live in image layers and show in `docker history`
- `no-sensitive-file-copy`: COPY of .env, .npmrc, keys or credentials bakes the secret into a layer
- `node-env-before-install`: NODE_ENV=production set before npm ci skips devDependencies, so the TypeScript build in the same stage fails or ships untranspiled
- `npm-ci-not-install`: npm install can rewrite the lockfile and resolve different versions per build

**dynamic-data**

- `draft-on-the-server`: A draft in localStorage is a second truth on one device
- `guard-does-its-job`: A guard whose first line returns true lets everything through, with the real check left dead below it
- `key-is-not-a-display-name`: A display name as a tenant key orphans the data on a rename
- `no-code-from-data`: Text run as code turns a stored value or a request into code execution
- `no-collection-from-request`: A collection named by the request reaches every collection
- `no-pipeline-from-stored-text`: A pipeline parsed from stored text runs with no schema, no allowlist and no tenant filter
- `no-regexp-from-stored-config`: A pattern from stored config runs in the regex engine with no boundary, and a bad one hangs the process
- `no-template-from-stored-text`: A template engine fed from stored text makes template edit rights equal code execution
- `save-takes-named-paths`: A save that takes the whole body is mass assignment

**fastify**

- `api-routes-versioned`: An unversioned API route cannot change without breaking every client
- `cookie-host-prefix`: A session cookie without the __Host- prefix can be set by a subdomain or over plain HTTP
- `hijack-needs-try`: After reply.hijack() Fastify's error handler cannot answer
- `no-cast-at-route-boundary`: `req.body as {…}` and String(body.x) are not validation
- `no-db-in-route-file`: A route file is request-in, handler-call, response-out
- `no-err-message-to-client`: err.message in a response leaks hostnames, index names and connection detail
- `no-regexp-from-input`: new RegExp(input) is ReDoS and pattern injection
- `no-trust-proxy-true`: trustProxy
- `one-error-body`: A route that builds its own 404/400 body diverges from the error handler's contract (here
- `origin-from-config-not-host`: Host and x-forwarded-* headers are client-controlled unless the proxy sets them
- `password-needs-slow-hash`: A fast digest (md5, sha1, sha256) of a password falls to offline brute force at billions of guesses per second
- `sec-headers-present`: An app file that creates the Fastify instance must register helmet (inside the single isProd switch)
- `secrets-compared-constant-time`: === on a token or secret leaks its length and prefix through timing
- `sse-needs-error-listener`: A keepalive write on an errored socket emits 'error' on the ServerResponse
- `user-bytes-need-disposition`: Serving uploaded bytes inline with their stored mime on the app origin is stored XSS

**full-stack**

- `no-express-no-vite`: The stack is Fastify and Next.js

**go**

- `go-exec-result-ignored`: A discarded error on a state change reports success for work that failed
- `go-unmarshal-error-ignored`: A discarded parse error turns bad input into empty data

**gpu-painter**

- `dawn-backends-and-validation`: Only Metal (macOS) and D3D12 (Windows) ship
- `dawn-no-spontaneous`: AllowSpontaneous callbacks fire on any thread and re-entering the API from them is undefined
- `dawn-present-on-render-thread`: Getting the surface texture and presenting must happen only on the render thread (Fifo present blocks
- `gpu-no-frame-stalls`: Blocking waits, sleeps, timer pacing, the message-thread lock or GPU readbacks on the frame path stall the render thread
- `no-opengl`: OpenGL is not a drawing path in a Dawn-painted app
- `no-opengl-link`: No target of a Dawn-painted app links JUCE's OpenGL module or the OpenGL framework (no-opengl.json holds the sources

**hook-proof**

- `hook-catch-must-not-allow`: A catch that returns 0 turns a crashed guard into a passed call
- `hook-command-no-pipe`: A piped command exits with the pipe's last command, so a hook's exit 2 is lost
- `hook-exit-1-does-not-block`: Exit 1 is a non-blocking error
- `hook-no-or-true`: `|| true` turns any failure into a pass, a guard's included
- `hook-refusal-on-stderr`: On exit 2 only stderr reaches Claude

**host-agent**

- `file-path-from-param`: A path built from a parameter can leave the folder it was meant for
- `integrity-check-optional`: An optional check is no check, and this one guards root on customers' hosts
- `quoted-value-into-config`: Every output format needs its own escaper, as HTML does
- `secret-on-argv`: A command line is visible to everyone on the box
- `ssh-verifies-host-key`: An SSH connection with no host key check trusts whoever answers
- `system-file-written-in-place`: A crash between two steps must not leave things worse than before
- `tmp-path-predictable`: A fixed path in /tmp can be planted or read by another user

**html-ui**

- `email-html-escapes`: Mail clients render it, so one contact form submission can put a phishing link in staff mail under your own domain
- `external-link-rel`: rel="noreferrer" without noopener leaves window.opener to the target page
- `no-duplicate-escape`: A second escapeHtml (in auth, oauth, email) is the one that misses a character
- `no-inline-client-script`: Browser JavaScript inside a .ts template string is untyped, unlinted and untested, and every edit risks the CSP nonce
- `no-inline-style`: style="…" in server HTML is dropped by a nonce-only production CSP, so prod renders differently from dev

**http-api**

- `api-path-versioned`: An unversioned API route cannot change without breaking every client
- `authz-from-request-body`: What a caller may do comes from what the server stored, never from the request
- `client-calls-a-version`: A client that calls an unversioned path breaks the day the API changes
- `client-ip-not-leftmost-xff`: The left end of that header is written by the client unless the proxy says otherwise, and the code should not depend on a proxy setting nobody can see
- `cors-needs-origin`: The default branch of a security decision must deny
- `csp-not-switched-off`: A Content Security Policy is what stops injected script from running
- `debug-route-not-shipped`: Temporary access paths are never removed, and an AI writes the comment instead of the check because the comment passes every test
- `encrypted-name-plaintext-value`: A field named encrypted that holds plain text tells every reader it is safe
- `err-text-stays-server-side`: Driver and stack text tells an attacker what is behind the API
- `failure-is-not-empty`: A route that answers an empty 200 when its database is down tells every client there is no data
- `gate-is-not-a-todo`: Temporary access paths are never removed, and an AI writes the comment instead of the check because the comment passes every test
- `guard-fails-open`: A guard that needs its input to exist before it refuses anything turns a missing value into full access
- `hmac-over-reserialised-body`: A signature covers bytes, and JSON.stringify of the parsed body is not those bytes
- `jwt-verify-pins-algorithm`: A token verified with no pinned algorithm lets the token choose how it is checked
- `middleware-skips-without-user`: A middleware that passes when there is no user fails open, and a control nobody has seen fire is worse than none
- `next-api-route-versioned`: A route file outside a version folder is an unversioned API
- `no-security-off-switch`: Temporary access paths are never removed, and an AI writes the comment instead of the check because the comment passes every test
- `oauth-state-signed`: OAuth state exists to stop forged callbacks, and unsigned JSON is the forgery
- `one-time-code-compared-raw`: A one-time code is stored hashed and compared in constant time
- `query-cast-is-not-validation`: A TypeScript type on a request body is a wish
- `queue-action-from-client`: The guard belongs on the action, not the route that reaches it
- `rate-limit-one-module`: Per-process limits multiply by replica count and vanish on restart, and six copies means six places to fix
- `role-checked-in-one-guard`: Copies of a security gate drift apart without any diff showing it, and the weakest copy decides what is exposed
- `route-body-needs-schema`: A TypeScript type on a request body is a wish
- `route-scopes-to-the-caller`: Authentication says who is calling
- `secret-compared-constant-time-any`: Timing leaks are the smaller half
- `secret-in-job-record`: A job record is logged, listed and retained, so it carries a reference, never the secret
- `server-fetches-tenant-url`: The server has network reach its users do not
- `short-code-needs-limit`: A six-digit code with no per-account attempt limit is an open door
- `user-url-through-safe-fetch`: Letting a customer choose where your server sends a request gives them a reach into your private network and metadata endpoints
- `webhook-dedupes-event-id`: Every provider delivers at least once, so a handler with no dedupe key eventually bills or downgrades twice

**instrument-shell**

- `no-raw-struct-blob`: A raw struct in a blob ties a session to one layout

**js-ts**

- `async-callback-unguarded`: An async function passed to a timer, an event handler or forEach is never awaited
- `background-loop-needs-stop`: A for(;;)/while(true) loop with no stop handle can never be shut down
- `child-process-error-handler`: A spawned child with a 'close' handler but no 'error' handler
- `entry-registers-shutdown`: An entry file that listens or connects must shut down on purpose
- `fetch-needs-timeout`: One hung customer endpoint then holds a worker slot forever, and the outage looks like your bug
- `job-only-in-memory`: The process restarts and replicates, and its memory does not
- `json-only-through-helper`: JSON.stringify throws on circular references, BigInt and throwing toJSON, and turns Error into {}
- `line-under-200-chars`: A 200+ character line hides awaits inside ternaries inside object literals, or holds a 1,100-character description string
- `localhost-default-in-server`: A production default of localhost sends real traffic nowhere, silently
- `no-any`: `any` switches the type checker off for everything it touches
- `no-cast-escape-hatches`: `as never` and `as unknown as T` switch the type checker off at exactly the place that needed it (a Mongo filter, a tool argument)
- `no-console-in-app`: console.* in application code is unstructured, unlevelled and unredacted
- `no-dynamic-import-node-builtin`: await import('node:…') in a handler re-resolves a built-in on every call
- `no-inline-binary`: A base64 blob in a .ts file is a binary asset pretending to be source
- `no-inline-zod-outside-schemas`: A z.object() in a route, handler, adapter or service is the per-layer copy that drifts, one commit before the second copy appears
- `no-local-sleep`: Five hand-rolled sleep() helpers in one package
- `no-nested-ternary`: A ternary inside a ternary is an if-chain in one line
- `no-secret-in-log`: Passwords in logs reach every log store, backup and support tool, and cannot be recalled
- `no-shell-string-interpolation`: A path or argument interpolated into a shell string breaks on a space and injects on a $
- `no-swallowed-errors`: An empty catch or a .catch that returns nothing hides the failure
- `no-ts-enum`: A TypeScript enum emits runtime code and fights structural typing
- `process-env-only-in-config`: process.env read outside the config module is a setting the Zod env schema never sees
- `race-leaves-work-running`: Promise.race ends the wait, not the work, which goes on using its connection and may still write
- `reject-as-catch-all-exists`: "Already exists" as a catch-all also hides auth failures and a dead service
- `secret-has-no-fallback`: A default secret is public in the source, and a deployment with a missing variable then runs with it and looks healthy
- `secret-needs-crypto-random`: `Math.random` output can be predicted from earlier output, so a key built from it is a guess, not a secret
- `server-close-awaited`: A process that exits before server.close() finishes drops the requests in flight
- `session-user-typed-once`: A cast at each use means a renamed field compiles everywhere and fails at run time, in a security check
- `switch-is-a-table`: A switch with three or more cases on a kind is the if-chain in another costume
- `test-imports-the-source`: A green test that holds its own copy of the logic is worse than no test, because it says the code is proven
- `test-name-says-behaviour`: A test named `works` says nothing when it fails
- `tsconfig-flags`: strict, noUncheckedIndexedAccess and verbatimModuleSyntax are the three flags that cost hours when turned on late and nothing when turned on first
- `typescript-only`: A project that holds typescript and the language server is read through types
- `void-needs-catch`: `void start()` discards the promise
- `zod-string-needs-max`: An unbounded z.string() accepts a 16 MB value into the document and the $jsonSchema derived from it has no maxLength either
- `zod-v4-formats`: z.string().email()/.uuid()/.url()/.datetime()/.ip() are the deprecated Zod 3 spellings

**midi**

- `active-sensing-no-pulse`: Treating the whole real-time range as pulses reads active sensing as clock, and reports a nonsense tempo
- `clock-not-at-sample-zero`: A clock byte placed at sample zero jitters by a whole block
- `midi-realtime-first`: A receive path that masks the channel before testing for real-time bytes eats every clock byte
- `no-tempo-writeback`: Writing the resolved tempo into the unit's own BPM field makes internal sync quietly follow the host, and every external test still passes
- `position-not-integrated`: A position added up from tempo is wrong for ever after a locate
- `stub-playhead-advances`: A frozen position pins the clock
- `sysex-length-literal`: A record's length belongs to its type
- `sysex-not-on-audio`: Decoding a dump on the audio thread blocks it
- `sysex-survives-realtime`: A clock byte can land inside a SysEx dump

**mongo**

- `bulk-over-many`: Multi-document writes go through one bulkWrite built from an ops array
- `created-at-immutable`: Rewriting created_at to re-sort a queue destroys the audit trail
- `driver-outside-gateway`: MongoClient, db.collection() and getDb() belong to the gateway
- `key-lookup-is-hashed`: One database read, backup or log then yields every customer's working credential
- `mongoclient-cached-and-named`: A MongoClient created without the globalThis cache stacks a new pool on every hot reload, and without appName it is anonymous in the Atlas connection view
- `mongoclient-outside-gateway`: A second MongoClient is a second connection pool
- `no-count-plus-one-ids`: countDocuments()+1 as an id races
- `no-db-write-in-loop`: A write per iteration is a round trip per iteration
- `no-drop-in-code`: dropDatabase()/drop() in application code is an ops runbook action with a human gate, not a script line
- `no-empty-deletemany`: deleteMany with an empty filter wipes the collection
- `no-find-reads`: Reads are aggregation pipelines
- `no-input-spread-into-write`: Whatever field the server trusts later can be set by the client today
- `no-mongoose`: Mongoose is not used
- `no-negation-delete`: A delete filter on $ne/$nin/$not deletes everything EXCEPT one value
- `no-non-null-after-findone`: (await findOne())! after a write turns a race (purge, archive) into a TypeError reported as INTERNAL
- `objectid-equals`: Comparing ObjectIds by toHexString() is four calls and a string compare where ObjectId.equals exists and also accepts a string
- `update-then-reread`: updateOne followed by findOne/findOrder to return the document is two round trips where findOneAndUpdate({ returnDocument
- `watch-not-poll`: A deadline loop that sleeps and re-queries is ~130 round trips per wait

**multi-tenant**

- `role-sees-all-tenants`: A role inside a tenant must never decide a query across tenants
- `tenant-filter-from-url`: A query that takes its key from the URL and carries no tenant key reads or writes any tenant

**nginx**

- `modsec-no-blanket-off`: ctl:ruleEngine=Off or SecRuleEngine Off for a path turns the WAF off exactly where it is needed
- `nginx-csp-no-unsafe`: 'unsafe-inline' / 'unsafe-eval' make the CSP decorative
- `nginx-headers-always`: add_header without `always` is dropped on 4xx/5xx responses, so error pages ship without nosniff, frame protection or HSTS
- `nginx-keepalive-http11`: upstream keepalive only works with HTTP/1.1 and a cleared Connection header
- `nginx-logs-to-stdout`: A log file inside the container is invisible to the Docker log driver and fills the writable layer
- `nginx-no-crlf`: A CRLF nginx.conf fails nginx -t inside a Linux container with a nonsensical error
- `nginx-resolver-ttl`: Without a resolver with a TTL, NGINX resolves the upstream once at startup and keeps sending traffic to a replaced container's dead IP

**postgres**

- `pg-bind-values`: A value in the SQL text is an injection
- `pg-concurrently-in-txn`: CREATE INDEX CONCURRENTLY cannot run in a transaction
- `pg-fk-not-valid`: A foreign key locks both tables while it scans
- `pg-index-concurrently`: A plain CREATE INDEX blocks every write to a live table until it finishes
- `pg-no-float-money`: A float cannot hold 0.10 exactly, so amounts drift
- `pg-no-money`: The money type rounds to one locale's fraction and holds no currency
- `pg-no-required-column`: A NOT NULL column with no default fails on any table that has rows
- `pg-no-volatile-default`: A volatile default rewrites the whole table under an exclusive lock
- `pg-not-exists`: NOT IN with a subquery returns no rows at all when the subquery holds one NULL, and plans badly
- `pg-timestamptz`: timestamp keeps no time zone, so the same value means different moments on different servers

**python**

- `py-no-bare-except`: A bare except also catches KeyboardInterrupt and SystemExit, and hides every bug in the block
- `py-no-eval`: eval and exec run whatever text they are given
- `py-no-mutable-default`: A mutable default is made once and shared by every call, so one call changes the next
- `py-no-shell-true`: shell=True hands a string to a shell, so any value in it can run a command
- `py-no-star-import`: A star import hides where a name came from, and any new name in that module can silently replace one of yours
- `py-no-swallowed-exception`: An exception caught and dropped is a failure nobody will ever see
- `py-none-by-is`: `== None` calls __eq__, which a class can change
- `py-open-with-with`: A file opened without `with` stays open when anything raises
- `py-requests-timeout`: requests waits forever by default
- `py-subprocess-output-checked`: Reading .stdout straight off subprocess.run loses the return code, so a failed tool looks like an empty result and a gate goes green
- `py-yaml-safe-load`: yaml.load can build arbitrary objects from the text it reads

**react**

- `dialog-needs-role`: A modal with no role is a blank page to a screen reader
- `effect-not-for-derived-state`: The screen shows data for the filter the user left, with no sign that it is wrong
- `icon-button-needs-name`: A button with only an icon has no name for anyone who cannot see it
- `label-needs-a-field`: A label tied to no field neither names it nor focuses it on a click
- `ui-failed-fetch-says-so`: An empty screen after a failure tells the customer their data is gone, and nobody hears about it
- `ui-ok-branch-has-an-else`: An empty screen after a failure tells the customer their data is gone, and nobody hears about it

**reverse-engineering**

- `disassembler-in-the-library`: A disassembler serves every machine with its processor
- `ear-constant-tagged`: A value tuned by ear with no tag leaves the ledger unaware of a debt
- `no-default-on-distrust`: Falling back to a default for a value you distrust loads the wrong sound with no error
- `no-rom-table-literal`: A long numeric table in source is usually bytes lifted from a ROM
- `prose-never-decides`: A substring of a description decides nothing

**rust**

- `rust-allow-needs-reason`: A lint turned off with no reason stays off long after the reason is gone
- `rust-blocking-in-async`: A blocking call in an async fn stops every task on that thread
- `rust-if-chain-is-a-match`: Three branches on one value are a match, which the compiler can hold to every case
- `rust-static-mut`: A static mut is a data race the compiler stopped checking
- `rust-string-as-error`: An error the caller cannot match on can only be printed
- `rust-stub-left-in`: A stub or a debug print compiles, so it ships
- `rust-unsafe-needs-safety`: An unsafe block with no stated reason cannot be reviewed
- `rust-unwrap-in-library`: A failure the caller could handle becomes a panic with no reason
- `rust-wildcard-dependency`: A * version takes whatever is newest, and crates.io refuses it

**shell**

- `sh-mktemp`: A fixed path in /tmp collides with another run, and another user can plant it
- `sh-no-backticks`: Backticks do not nest and hide in quoted text
- `sh-no-eval`: eval runs whatever a variable holds, with the script's rights
- `sh-no-parse-ls`: ls output breaks on spaces and newlines
- `sh-no-pipe-to-shell`: A download piped into a shell runs whatever the server sends, unread
- `sh-no-program-in-heredoc`: A program in a heredoc cannot be linted, tested or reused
- `sh-quote-arguments`: An unquoted variable splits on spaces and expands globs, so a path with a space becomes two arguments
- `sh-rm-guarded`: An empty variable turns `rm -rf "$dir/"` into a delete from the root
- `sh-strict-mode`: Without strict mode a failed step is ignored and the script carries on with bad state

**shell-hooks**

- `gnu-only-in-shell`: GNU-only
- `hook-command-anchored`: A relative hook command resolves only when Claude Code starts in one directory
- `hook-json-by-tool`: printf-built JSON breaks on the first quote or backslash in a value and the consumer drops the line silently
- `no-bash-c-with-variable`: bash -c with a string the project can edit runs whatever that file says

**sound-design**

- `audio-seed-fixed`: An unseeded source makes two renders differ, and every measurement then carries noise
- `mix-is-a-crossfade`: A mix that scales only the wet path is silent at 0%
- `no-hash-in-the-signal`: A hash in the signal path invents a difference the machine does not have, and hides a missing law
- `no-literal-key-anchor`: A hard-coded key anchor is zero exactly where everyone auditions, so a wrong law passes by ear
- `preset-name-no-brand`: A preset name ships with the product
- `preset-not-default-envelope`: A preset that never sets its amp envelope plays the toolkit's default one, the 'default left in' finding of the patch research (34 % of plugin bells)
- `reset-before-apply`: A patch applied over what the last one left carries state the machine would have cleared
- `test-compares-a-function-with-itself`: A test that compares a function with itself passes by construction

**stellix**

- `no-keyboard-focus`: Stellix 3a
- `one-seeded-random`: Stellix rule 4
- `world-never-includes-painter`: Stellix 8
- `world-no-libm`: libm sin/cos/exp/pow differ in the last bits between Apple, MSVC and glibc
- `world-no-unordered`: Hash-container iteration order differs between libc++ and the MSVC STL

**stored-text**

- `no-raw-html-from-data`: HTML put on a page by hand skips the sanitize step
- `stored-text-libs-only-in-renderer`: A second place that parses markdown or highlights code is a second place that forgets to sanitize, and pages start to differ
- `stored-text-renderer-complete`: The renderer is the one place stored text is made safe and readable, so it does all four jobs
- `stored-text-through-renderer`: A stored document put straight into markup shows its markdown as symbols, its code as one grey block and its \r as stray characters

**synth-creator**

- `no-html-prototype`: Tried on three house projects and dropped each time
- `timing-from-synthcore`: Tempo, MIDI clock and transport are written once, in synthcore
- `ui-drawn-in-code`: Nothing is pre-rendered

**tui**

- `tui-entry-restores-terminal`: Entering the alternate screen or raw mode without an exit handler that restores them strands the user in a broken terminal after a crash
- `tui-gates-on-tty`: A TUI started on a non-TTY stdout (CI, a pipe, a log) writes escape codes into the log and reads stdin that never answers
- `tui-no-ris-reset`: \x1Bc (RIS) resets the whole terminal
- `tui-resize-listener-removed`: A resize listener that is never removed keeps rendering into a terminal the TUI has left, over the shell prompt
- `tui-width-is-state`: A value computed from process.stdout.columns at render time keeps its old width after a resize until the next keypress

**ui-craft**

- `ui-input-needs-autocomplete`: An email, password or phone field with no autocomplete makes everyone type it by hand
- `ui-intl-for-dates`: A date built from its parts is wrong for most of the world
- `ui-no-ai-palette`: Purple and violet gradients are the most recognizable tell of generated UI
- `ui-no-animate-layout`: Animating width, height, top, left, margin or padding forces layout on every frame
- `ui-no-assistant-palette`: Cream with terracotta is the most recognisable generated look
- `ui-no-bounce-easing`: Bounce and elastic easing read dated
- `ui-no-custom-cursor`: A custom cursor costs usability and reads as a gimmick
- `ui-no-emoji-as-ui`: Emoji as icons or bullets read as generated
- `ui-no-empty-image`: An image with no source ships as a broken box
- `ui-no-eyebrow`: A tiny tracked uppercase label above a heading is the template's signature
- `ui-no-furniture-text`: Furniture text decorates a page with facts nobody asked for
- `ui-no-gradient-text`: Gradient text is decoration, not meaning, and fails contrast at its light end
- `ui-no-index-numbering`: 01, 02, 03 beside headings is costume, not order
- `ui-no-lorem`: Placeholder copy reached the source
- `ui-no-marketing-buzzword`: Filler that fits any product says nothing about this one
- `ui-no-paste-block`: Blocking paste breaks password managers and punishes careful people
- `ui-no-placeholder-names`: Placeholder people and companies say nobody looked at this
- `ui-no-scroll-hijack`: Capturing the wheel takes scrolling away from the person
- `ui-no-side-tab`: A thick coloured border down one side of a card is the most recognizable generated-UI tell
- `ui-no-stock-labels`: "Get started" and "Learn more" say nothing about what happens
- `ui-no-transition-all`: `transition
- `ui-no-uppercase-table-header`: An uppercase tracked table header is louder than the data
- `ui-no-zebra-rows`: Zebra rows add stripes where a 1px rule does the job
- `ui-no-zoom-lock`: Disabling zoom locks out people who need it (WCAG 1.4.4)

**web**

- `a11y-img-needs-alt`: An <img> with no alt attribute reads its filename to screen readers
- `a11y-no-bare-outline-none`: outline
- `a11y-no-clickable-div`: A div/span with onClick is not focusable, does not fire on Enter/Space and is announced as nothing
- `a11y-no-positive-tabindex`: tabindex above 0 hijacks the tab order for the whole page
- `client-no-api-key`: A key or connection string under app/, components/, client/ or public/ ships to every browser
- `client-no-browser-global-at-module-scope`: window/document/localStorage at module scope runs during the server render and throws
- `client-no-server-import`: A value import from a server module in a 'use client' file pulls the gateway, env and secrets into the browser bundle
- `client-no-window-location-nav`: window.location for an internal route throws away SPA state and prefetching, and re-triggers the dev unstyled flash on every click
- `css-no-inline-style`: style="…" cannot be responsive, hover or animated and starts a specificity war
- `ds-pages-compose-primitives`: A raw <button>/<input>/<select>/<textarea> in a page is an unstyled control one wave away from an unstyled surface
- `key-from-index`: An index as a key moves state between rows when one is removed
- `prodbuild-no-cdn-runtime-deps`: A CDN script bypasses the bundler (no tree shaking, no dedup) and adds an origin
- `prodbuild-no-dev-flags`: A shipped bundler config with minify off, development mode or browser source maps on un-optimises the production build
- `prodbuild-no-remote-fonts`: A third-party font host is an extra DNS + TLS round trip on the critical path, a privacy leak and an availability dependency
- `rcss-button-cursor`: Buttons do not get cursor
- `rcss-no-100vw`: 100vw includes the scrollbar, so a 100vw box overflows sideways on every desktop browser
- `rcss-no-fixed-wide-width`: A fixed width of 500px or more is wider than a phone
- `rcss-viewport-meta`: Without the viewport meta the page renders at 980px and is zoomed out on every phone
- `secret-not-in-web-storage`: The key that makes the privacy claim true should not be readable by every third-party script on the page
- `tw-no-raw-hex-in-markup`: A hex colour in a page or component is a value outside the token system
- `wp-hero-not-lazy`: loading="lazy" or fetchpriority="low" on the hero delays the very element LCP measures
- `wp-img-needs-dimensions`: An <img> without width and height reserves no box, so the layout shifts when it arrives (CLS)

**websocket**

- `no-token-in-query`: A token in a URL lands in logs, history and proxies
- `stale-socket-deletes-new-entry`: A dead socket's late close must not delete its reconnected successor's entry
- `ws-identity-from-message`: Identity comes from the authenticated connection, and a message can only name what that connection owns

**writing**

- `ascii-no-em-dash`: The cleanest AI tell there is
- `no-copula-dodging`: "serves as", "stands as", "functions as" and "boasts" are is and has in a costume
- `no-dramatic-colon`: Dramatic colon setups are measured at literal zero in human text
- `no-not-x-but-y`: Mirrored constructions read generated
- `no-participial-opener`: Instruction-tuned models open sentences this way at 2-5x the human rate (PNAS 2025)
- `no-pseudo-wisdom`: Unfalsifiable, safe, empty
- `no-slop-words`: The short slop list
- `no-stock-connectors`: Stock connectors measured at zero in human text
- `no-time-or-date`: No time or date references at all
- `no-trailing-ing`: Fact, comma, then a participle that fake-analyzes
- `no-vague-attribution`: Name the source or drop the claim
