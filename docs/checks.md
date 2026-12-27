# Lesson checks

Part of the [claude-packs README](../README.md). Written by `node scripts/counts.mts` from the packs: 365 lesson checks in 38 packs.

**ai**

- [`boundary-computes-its-own-hash`](catalog/checks/ai/boundary-computes-its-own-hash.md): wrapForPlanner(x, sha256Hex(x), from) at five call sites is the hash computed by the caller, which one day disagrees with the text
- [`model-call-needs-boundary`](catalog/checks/ai/model-call-needs-boundary.md): This file calls a model but never applies the SHA-256 boundary
- [`model-id-from-config`](catalog/checks/ai/model-id-from-config.md): A model id, max_tokens or beta flag as a literal at the call site is a setting nobody can change without a deploy
- [`model-output-validated`](catalog/checks/ai/model-output-validated.md): This file calls a model but never parses the result with a schema

**audio-core**

- [`container-hover-includes-children`](catalog/checks/audio-core/container-hover-includes-children.md): JUCE sends a component a mouseExit when the pointer moves onto one of its children, so a hover flag driven by the container's own mouseEnter/mouseExit clears whenever the pointer is over a slider, knob or button inside it, and whatever the hover governs (a preview, a highlight) vanishes
- [`denormals-not-in-prepare`](catalog/checks/audio-core/denormals-not-in-prepare.md): disableDenormalisedNumberSupport() only affects the calling thread
- [`dsp-without-apvts`](catalog/checks/audio-core/dsp-without-apvts.md): DSP blocks take a plain parameter struct so the same sources build into the plugin, the tests and the benchmark
- [`editor-repaint-on-change`](catalog/checks/audio-core/editor-repaint-on-change.md): This timer repaints whether or not anything changed
- [`editor-teardown-order`](catalog/checks/audio-core/editor-teardown-order.md): This editor's destructor takes away the timer or the look-and-feel while a parameter attachment is still connected, and resets the attachment after
- [`float-phase-or-rate`](catalog/checks/audio-core/float-phase-or-rate.md): Sample rate, phase and phase increment must be double (drift over long notes, tempo-synced clocks)
- [`juce-snap-to-zero-off`](catalog/checks/audio-core/juce-snap-to-zero-off.md): juce::dsp filters/oversampler only snap tiny values to zero on Intel builds (JUCE_SNAP_TO_ZERO is a no-op on Arm), so output depends on block size on x86 but not on Apple Silicon
- [`keep-werror`](catalog/checks/audio-core/keep-werror.md): Warnings stay errors on our own targets
- [`no-fast-math`](catalog/checks/audio-core/no-fast-math.md): Fast-math and FMA contraction let the compiler assume no NaN/Inf and reorder or fuse operations
- [`no-locale-change`](catalog/checks/audio-core/no-locale-change.md): A plugin must never change the process locale
- [`no-march-native`](catalog/checks/audio-core/no-march-native.md): -march=native/-mcpu=native tunes for the build machine
- [`no-state-change-in-paint`](catalog/checks/audio-core/no-state-change-in-paint.md): A paint draws and never changes state
- [`processor-ends-through-the-guard`](catalog/checks/audio-core/processor-ends-through-the-guard.md): This processor defines processBlock and names no output guard

**base**

- [`a-closed-bug-names-its-prevention`](catalog/checks/base/a-closed-bug-names-its-prevention.md): A bug closed with a cause and a fix and no word on what prevents it comes back in the next project, and the index of past bugs cannot say the kit already holds the fix (KWB-448)
- [`field-map-over-if-runs`](catalog/checks/base/field-map-over-if-runs.md): Three or more ifs in a row on fields of the same object (if (args.filter?.flag !== undefined) filter.flags = …) grow by one line per field forever
- [`gate-never-moves-the-cursor`](catalog/checks/base/gate-never-moves-the-cursor.md): A gate that warps the system cursor or posts an OS input event takes the user's mouse while they work
- [`lookup-over-if-chains`](catalog/checks/base/lookup-over-if-chains.md): Three or more branches on one value (if/else if, or ifs in a row that each return) are a lookup table (JS/TS) or an object per kind (C++
- [`lookup-over-ternary-chains`](catalog/checks/base/lookup-over-ternary-chains.md): A ternary chain is a lookup table written as control flow
- [`no-code-after-midline-comment`](catalog/checks/base/no-code-after-midline-comment.md): A // put in the middle of a line swallows every statement after it, and it still compiles (it happened five times in one step)
- [`no-elided-code`](catalog/checks/base/no-elided-code.md): Written source with an elided part (rest of code, existing code, implement here, a bare ..
- [`one-walk-per-template`](catalog/checks/base/one-walk-per-template.md): A test that presses, clicks or drags every instance of one template repeats the same behaviour hundreds of times and proves nothing more than one press does
- [`stub-reports-success`](catalog/checks/base/stub-reports-success.md): A control that reports success and does nothing is worse than none, because the team stops looking
- [`test-skip-on-failed-setup`](catalog/checks/base/test-skip-on-failed-setup.md): A skip that hides a failed setup reports green on a broken product
- [`tests-run-in-a-temp-folder`](catalog/checks/base/tests-run-in-a-temp-folder.md): A test target whose run environment names a path under the user's home reads and may write the user's own files, so it passes or fails by what this user has done in the app

**ci**

- [`ci-permissions-stated`](catalog/checks/ci/ci-permissions-stated.md): With no permissions block a workflow gets the repository default, which can write
- [`ci-tools-pinned`](catalog/checks/ci/ci-tools-pinned.md): A floating tool version changes the build under you, and the Dockerfile that pins it no longer matches

**content-site**

- [`captcha-is-not-constant`](catalog/checks/content-site/captcha-is-not-constant.md): A constant captcha answer is passed by any script that has seen it once
- [`img-has-size`](catalog/checks/content-site/img-has-size.md): An image with no size makes the page jump as it loads
- [`page-head-complete`](catalog/checks/content-site/page-head-complete.md): A page with no canonical, description or social image is found less, and shared badly

**cpp**

- [`cpp-clamp-before-cast`](catalog/checks/cpp/cpp-clamp-before-cast.md): Casting a NaN or an out-of-range float to an integer is undefined, so a clamp after the cast comes too late
- [`cpp-find-with-the-library`](catalog/checks/cpp/cpp-find-with-the-library.md): A search loop over a list, compared on one member, is short enough to be copied everywhere, and every copy treats a miss its own way
- [`cpp-hardened-test-build`](catalog/checks/cpp/cpp-hardened-test-build.md): Standard library hardening turns an out-of-range index into a stop instead of silent memory access
- [`cpp-m-pi-not-standard`](catalog/checks/cpp/cpp-m-pi-not-standard.md): M_PI is not standard C++
- [`cpp-no-atoi`](catalog/checks/cpp/cpp-no-atoi.md): atoi cannot report failure, and stoi reports it by throwing, so neither belongs on text the program did not write itself
- [`cpp-no-const-cast`](catalog/checks/cpp/cpp-no-const-cast.md): const is a promise to the caller, and the compiler keeps trusting it after the cast has broken it
- [`cpp-no-float-loop-counter`](catalog/checks/cpp/cpp-no-float-loop-counter.md): A float counter drifts, so the trip count depends on accumulated rounding
- [`cpp-no-getenv-in-product`](catalog/checks/cpp/cpp-no-getenv-in-product.md): A shipped binary must not read switches from the environment
- [`cpp-no-mutable-global`](catalog/checks/cpp/cpp-no-mutable-global.md): A mutable global can be written by anything, from any thread, in any order
- [`cpp-no-mutable-local-static`](catalog/checks/cpp/cpp-no-mutable-local-static.md): A mutable static is one value for the whole process, shared by every instance and every thread, with nothing to say so
- [`cpp-no-unchecked-fwrite`](catalog/checks/cpp/cpp-no-unchecked-fwrite.md): A truncated output file is read later as data, far from the failure
- [`cpp-no-using-namespace-in-header`](catalog/checks/cpp/cpp-no-using-namespace-in-header.md): A using directive in a header changes name lookup in every file that includes it
- [`cpp-no-zero-size-array`](catalog/checks/cpp/cpp-no-zero-size-array.md): GCC allows an empty array as an extension, and MSVC refuses it, so the build breaks on Windows only
- [`cpp-numbers-pi`](catalog/checks/cpp/cpp-numbers-pi.md): A constant typed by hand comes in several spellings and precisions

**docker**

- [`alpine-with-native-build`](catalog/checks/docker/alpine-with-native-build.md): Alpine (musl) plus native modules (bcrypt, sharp, canvas, better-sqlite3, node-gyp) means compiling in the image with build-base/python3 and prebuilt binaries that do not match
- [`compose-db-needs-auth`](catalog/checks/docker/compose-db-needs-auth.md): A database with no auth belongs to every container on its network
- [`compose-image-pinned`](catalog/checks/docker/compose-image-pinned.md): A floating tag changes under a restart
- [`compose-no-hardcoded-ip`](catalog/checks/docker/compose-no-hardcoded-ip.md): Container IPs change on every restart, scale and update
- [`compose-no-host-bind-for-data`](catalog/checks/docker/compose-no-host-bind-for-data.md): A host-path bind mount breaks the moment the container lands on another node
- [`compose-no-plaintext-secret`](catalog/checks/docker/compose-no-plaintext-secret.md): A password, token or key as a literal in compose `environment:` is readable in the file, in `docker inspect` and in the repo
- [`compose-no-swarm-ignored-keys`](catalog/checks/docker/compose-no-swarm-ignored-keys.md): docker stack deploy silently ignores restart, container_name, depends_on, links and network_mode
- [`compose-overlay-not-bridge`](catalog/checks/docker/compose-overlay-not-bridge.md): bridge networks are single-host
- [`compose-restart-has-a-limit`](catalog/checks/docker/compose-restart-has-a-limit.md): This restart_policy has no max_attempts, and Docker's default is unlimited retries
- [`compose-service-needs-healthcheck`](catalog/checks/docker/compose-service-needs-healthcheck.md): This service has no healthcheck
- [`compose-service-needs-init`](catalog/checks/docker/compose-service-needs-init.md): This service has no `init
- [`copy-needs-chown-with-user`](catalog/checks/docker/copy-needs-chown-with-user.md): Files copied as root are unwritable by the USER the app runs as
- [`copy-source-before-deps`](catalog/checks/docker/copy-source-before-deps.md): COPY
- [`docker-exec-form`](catalog/checks/docker/docker-exec-form.md): Shell-form CMD/ENTRYPOINT runs the app under sh -c
- [`dockerfile-needs-healthcheck`](catalog/checks/docker/dockerfile-needs-healthcheck.md): Without a HEALTHCHECK, rolling updates and rollback have nothing to decide on and a dead service stays in rotation
- [`dockerfile-needs-user`](catalog/checks/docker/dockerfile-needs-user.md): A container running as root is a root shell one escape away
- [`dockerignore-has-the-basics`](catalog/checks/docker/dockerignore-has-the-basics.md): Without node_modules, .git, .env and dist in .dockerignore the build context is huge and the host's node_modules, secrets and stale builds land in the image
- [`gitattributes-forces-lf`](catalog/checks/docker/gitattributes-forces-lf.md): Without `* text=auto eol=lf` a Windows checkout converts scripts and Dockerfiles to CRLF and the container cannot run them
- [`health-checks-nothing`](catalog/checks/docker/health-checks-nothing.md): A health check that always says ok keeps a broken service in rotation
- [`no-crlf-in-scripts`](catalog/checks/docker/no-crlf-in-scripts.md): A shell script with CRLF endings fails inside Linux containers with 'no such file or directory' on the shebang
- [`no-latest-base`](catalog/checks/docker/no-latest-base.md): An unpinned or :latest base image changes under you between builds
- [`no-secret-in-image`](catalog/checks/docker/no-secret-in-image.md): ENV/ARG values live in image layers and show in `docker history`
- [`no-sensitive-file-copy`](catalog/checks/docker/no-sensitive-file-copy.md): COPY of .env, .npmrc, keys or credentials bakes the secret into a layer
- [`node-env-before-install`](catalog/checks/docker/node-env-before-install.md): NODE_ENV=production set before npm ci skips devDependencies, so the TypeScript build in the same stage fails or ships untranspiled
- [`npm-ci-not-install`](catalog/checks/docker/npm-ci-not-install.md): npm install can rewrite the lockfile and resolve different versions per build

**dynamic-data**

- [`draft-on-the-server`](catalog/checks/dynamic-data/draft-on-the-server.md): A draft in localStorage is a second truth on one device
- [`guard-does-its-job`](catalog/checks/dynamic-data/guard-does-its-job.md): A guard whose first line returns true lets everything through, with the real check left dead below it
- [`key-is-not-a-display-name`](catalog/checks/dynamic-data/key-is-not-a-display-name.md): A display name as a tenant key orphans the data on a rename
- [`no-code-from-data`](catalog/checks/dynamic-data/no-code-from-data.md): Text run as code turns a stored value or a request into code execution
- [`no-collection-from-request`](catalog/checks/dynamic-data/no-collection-from-request.md): A collection named by the request reaches every collection
- [`no-pipeline-from-stored-text`](catalog/checks/dynamic-data/no-pipeline-from-stored-text.md): A pipeline parsed from stored text runs with no schema, no allowlist and no tenant filter
- [`no-regexp-from-stored-config`](catalog/checks/dynamic-data/no-regexp-from-stored-config.md): A pattern from stored config runs in the regex engine with no boundary, and a bad one hangs the process
- [`no-template-from-stored-text`](catalog/checks/dynamic-data/no-template-from-stored-text.md): A template engine fed from stored text makes template edit rights equal code execution
- [`save-takes-named-paths`](catalog/checks/dynamic-data/save-takes-named-paths.md): A save that takes the whole body is mass assignment

**fastify**

- [`api-routes-versioned`](catalog/checks/fastify/api-routes-versioned.md): An unversioned API route cannot change without breaking every client
- [`cookie-host-prefix`](catalog/checks/fastify/cookie-host-prefix.md): A session cookie without the __Host- prefix can be set by a subdomain or over plain HTTP
- [`hijack-needs-try`](catalog/checks/fastify/hijack-needs-try.md): After reply.hijack() Fastify's error handler cannot answer
- [`no-cast-at-route-boundary`](catalog/checks/fastify/no-cast-at-route-boundary.md): `req.body as {…}` and String(body.x) are not validation
- [`no-db-in-route-file`](catalog/checks/fastify/no-db-in-route-file.md): A route file is request-in, handler-call, response-out
- [`no-err-message-to-client`](catalog/checks/fastify/no-err-message-to-client.md): err.message in a response leaks hostnames, index names and connection detail
- [`no-regexp-from-input`](catalog/checks/fastify/no-regexp-from-input.md): new RegExp(input) is ReDoS and pattern injection
- [`no-trust-proxy-true`](catalog/checks/fastify/no-trust-proxy-true.md): trustProxy
- [`one-error-body`](catalog/checks/fastify/one-error-body.md): A route that builds its own 404/400 body diverges from the error handler's contract (here
- [`origin-from-config-not-host`](catalog/checks/fastify/origin-from-config-not-host.md): Host and x-forwarded-* headers are client-controlled unless the proxy sets them
- [`password-needs-slow-hash`](catalog/checks/fastify/password-needs-slow-hash.md): A fast digest (md5, sha1, sha256) of a password falls to offline brute force at billions of guesses per second
- [`sec-headers-present`](catalog/checks/fastify/sec-headers-present.md): An app file that creates the Fastify instance must register helmet (inside the single isProd switch)
- [`secrets-compared-constant-time`](catalog/checks/fastify/secrets-compared-constant-time.md): === on a token or secret leaks its length and prefix through timing
- [`sse-needs-error-listener`](catalog/checks/fastify/sse-needs-error-listener.md): A keepalive write on an errored socket emits 'error' on the ServerResponse
- [`user-bytes-need-disposition`](catalog/checks/fastify/user-bytes-need-disposition.md): Serving uploaded bytes inline with their stored mime on the app origin is stored XSS

**full-stack**

- [`no-express-no-vite`](catalog/checks/full-stack/no-express-no-vite.md): The stack is Fastify and Next.js

**go**

- [`go-exec-result-ignored`](catalog/checks/go/go-exec-result-ignored.md): A discarded error on a state change reports success for work that failed
- [`go-unmarshal-error-ignored`](catalog/checks/go/go-unmarshal-error-ignored.md): A discarded parse error turns bad input into empty data

**gpu-painter**

- [`dawn-backends-and-validation`](catalog/checks/gpu-painter/dawn-backends-and-validation.md): Only Metal (macOS) and D3D12 (Windows) ship
- [`dawn-no-spontaneous`](catalog/checks/gpu-painter/dawn-no-spontaneous.md): AllowSpontaneous callbacks fire on any thread and re-entering the API from them is undefined
- [`dawn-present-on-render-thread`](catalog/checks/gpu-painter/dawn-present-on-render-thread.md): Getting the surface texture and presenting must happen only on the render thread (Fifo present blocks
- [`gpu-no-frame-stalls`](catalog/checks/gpu-painter/gpu-no-frame-stalls.md): Blocking waits, sleeps, timer pacing, the message-thread lock or GPU readbacks on the frame path stall the render thread
- [`no-opengl`](catalog/checks/gpu-painter/no-opengl.md): OpenGL is not a drawing path in a Dawn-painted app
- [`no-opengl-link`](catalog/checks/gpu-painter/no-opengl-link.md): No target of a Dawn-painted app links JUCE's OpenGL module or the OpenGL framework (no-opengl.json holds the sources

**hook-proof**

- [`hook-catch-must-not-allow`](catalog/checks/hook-proof/hook-catch-must-not-allow.md): A catch that returns 0 turns a crashed guard into a passed call
- [`hook-command-no-pipe`](catalog/checks/hook-proof/hook-command-no-pipe.md): A piped command exits with the pipe's last command, so a hook's exit 2 is lost
- [`hook-exit-1-does-not-block`](catalog/checks/hook-proof/hook-exit-1-does-not-block.md): Exit 1 is a non-blocking error
- [`hook-no-or-true`](catalog/checks/hook-proof/hook-no-or-true.md): `|| true` turns any failure into a pass, a guard's included
- [`hook-refusal-on-stderr`](catalog/checks/hook-proof/hook-refusal-on-stderr.md): On exit 2 only stderr reaches Claude

**host-agent**

- [`file-path-from-param`](catalog/checks/host-agent/file-path-from-param.md): A path built from a parameter can leave the folder it was meant for
- [`integrity-check-optional`](catalog/checks/host-agent/integrity-check-optional.md): An optional check is no check, and this one guards root on customers' hosts
- [`quoted-value-into-config`](catalog/checks/host-agent/quoted-value-into-config.md): Every output format needs its own escaper, as HTML does
- [`secret-on-argv`](catalog/checks/host-agent/secret-on-argv.md): A command line is visible to everyone on the box
- [`ssh-verifies-host-key`](catalog/checks/host-agent/ssh-verifies-host-key.md): An SSH connection with no host key check trusts whoever answers
- [`system-file-written-in-place`](catalog/checks/host-agent/system-file-written-in-place.md): A crash between two steps must not leave things worse than before
- [`tmp-path-predictable`](catalog/checks/host-agent/tmp-path-predictable.md): A fixed path in /tmp can be planted or read by another user

**html-ui**

- [`email-html-escapes`](catalog/checks/html-ui/email-html-escapes.md): Mail clients render it, so one contact form submission can put a phishing link in staff mail under your own domain
- [`external-link-rel`](catalog/checks/html-ui/external-link-rel.md): rel="noreferrer" without noopener leaves window.opener to the target page
- [`no-duplicate-escape`](catalog/checks/html-ui/no-duplicate-escape.md): A second escapeHtml (in auth, oauth, email) is the one that misses a character
- [`no-inline-client-script`](catalog/checks/html-ui/no-inline-client-script.md): Browser JavaScript inside a .ts template string is untyped, unlinted and untested, and every edit risks the CSP nonce
- [`no-inline-style`](catalog/checks/html-ui/no-inline-style.md): style="…" in server HTML is dropped by a nonce-only production CSP, so prod renders differently from dev

**http-api**

- [`api-path-versioned`](catalog/checks/http-api/api-path-versioned.md): An unversioned API route cannot change without breaking every client
- [`authz-from-request-body`](catalog/checks/http-api/authz-from-request-body.md): What a caller may do comes from what the server stored, never from the request
- [`client-calls-a-version`](catalog/checks/http-api/client-calls-a-version.md): A client that calls an unversioned path breaks the day the API changes
- [`client-ip-not-leftmost-xff`](catalog/checks/http-api/client-ip-not-leftmost-xff.md): The left end of that header is written by the client unless the proxy says otherwise, and the code should not depend on a proxy setting nobody can see
- [`cors-needs-origin`](catalog/checks/http-api/cors-needs-origin.md): The default branch of a security decision must deny
- [`csp-not-switched-off`](catalog/checks/http-api/csp-not-switched-off.md): A Content Security Policy is what stops injected script from running
- [`debug-route-not-shipped`](catalog/checks/http-api/debug-route-not-shipped.md): Temporary access paths are never removed, and an AI writes the comment instead of the check because the comment passes every test
- [`encrypted-name-plaintext-value`](catalog/checks/http-api/encrypted-name-plaintext-value.md): A field named encrypted that holds plain text tells every reader it is safe
- [`err-text-stays-server-side`](catalog/checks/http-api/err-text-stays-server-side.md): Driver and stack text tells an attacker what is behind the API
- [`failure-is-not-empty`](catalog/checks/http-api/failure-is-not-empty.md): A route that answers an empty 200 when its database is down tells every client there is no data
- [`gate-is-not-a-todo`](catalog/checks/http-api/gate-is-not-a-todo.md): Temporary access paths are never removed, and an AI writes the comment instead of the check because the comment passes every test
- [`guard-fails-open`](catalog/checks/http-api/guard-fails-open.md): A guard that needs its input to exist before it refuses anything turns a missing value into full access
- [`hmac-over-reserialised-body`](catalog/checks/http-api/hmac-over-reserialised-body.md): A signature covers bytes, and JSON.stringify of the parsed body is not those bytes
- [`jwt-verify-pins-algorithm`](catalog/checks/http-api/jwt-verify-pins-algorithm.md): A token verified with no pinned algorithm lets the token choose how it is checked
- [`middleware-skips-without-user`](catalog/checks/http-api/middleware-skips-without-user.md): A middleware that passes when there is no user fails open, and a control nobody has seen fire is worse than none
- [`next-api-route-versioned`](catalog/checks/http-api/next-api-route-versioned.md): A route file outside a version folder is an unversioned API
- [`no-security-off-switch`](catalog/checks/http-api/no-security-off-switch.md): Temporary access paths are never removed, and an AI writes the comment instead of the check because the comment passes every test
- [`oauth-state-signed`](catalog/checks/http-api/oauth-state-signed.md): OAuth state exists to stop forged callbacks, and unsigned JSON is the forgery
- [`one-time-code-compared-raw`](catalog/checks/http-api/one-time-code-compared-raw.md): A one-time code is stored hashed and compared in constant time
- [`query-cast-is-not-validation`](catalog/checks/http-api/query-cast-is-not-validation.md): A TypeScript type on a request body is a wish
- [`queue-action-from-client`](catalog/checks/http-api/queue-action-from-client.md): The guard belongs on the action, not the route that reaches it
- [`rate-limit-one-module`](catalog/checks/http-api/rate-limit-one-module.md): Per-process limits multiply by replica count and vanish on restart, and six copies means six places to fix
- [`role-checked-in-one-guard`](catalog/checks/http-api/role-checked-in-one-guard.md): Copies of a security gate drift apart without any diff showing it, and the weakest copy decides what is exposed
- [`route-body-needs-schema`](catalog/checks/http-api/route-body-needs-schema.md): A TypeScript type on a request body is a wish
- [`route-scopes-to-the-caller`](catalog/checks/http-api/route-scopes-to-the-caller.md): Authentication says who is calling
- [`secret-compared-constant-time-any`](catalog/checks/http-api/secret-compared-constant-time-any.md): Timing leaks are the smaller half
- [`secret-in-job-record`](catalog/checks/http-api/secret-in-job-record.md): A job record is logged, listed and retained, so it carries a reference, never the secret
- [`server-fetches-tenant-url`](catalog/checks/http-api/server-fetches-tenant-url.md): The server has network reach its users do not
- [`short-code-needs-limit`](catalog/checks/http-api/short-code-needs-limit.md): A six-digit code with no per-account attempt limit is an open door
- [`user-url-through-safe-fetch`](catalog/checks/http-api/user-url-through-safe-fetch.md): Letting a customer choose where your server sends a request gives them a reach into your private network and metadata endpoints
- [`webhook-dedupes-event-id`](catalog/checks/http-api/webhook-dedupes-event-id.md): Every provider delivers at least once, so a handler with no dedupe key eventually bills or downgrades twice

**instrument-shell**

- [`no-raw-struct-blob`](catalog/checks/instrument-shell/no-raw-struct-blob.md): A raw struct in a blob ties a session to one layout

**js-ts**

- [`async-callback-unguarded`](catalog/checks/js-ts/async-callback-unguarded.md): An async function passed to a timer, an event handler or forEach is never awaited
- [`background-loop-needs-stop`](catalog/checks/js-ts/background-loop-needs-stop.md): A for(;;)/while(true) loop with no stop handle can never be shut down
- [`child-process-error-handler`](catalog/checks/js-ts/child-process-error-handler.md): A spawned child with a 'close' handler but no 'error' handler
- [`entry-registers-shutdown`](catalog/checks/js-ts/entry-registers-shutdown.md): An entry file that listens or connects must shut down on purpose
- [`fetch-needs-timeout`](catalog/checks/js-ts/fetch-needs-timeout.md): One hung customer endpoint then holds a worker slot forever, and the outage looks like your bug
- [`job-only-in-memory`](catalog/checks/js-ts/job-only-in-memory.md): The process restarts and replicates, and its memory does not
- [`json-only-through-helper`](catalog/checks/js-ts/json-only-through-helper.md): JSON.stringify throws on circular references, BigInt and throwing toJSON, and turns Error into {}
- [`line-under-200-chars`](catalog/checks/js-ts/line-under-200-chars.md): A 200+ character line hides awaits inside ternaries inside object literals, or holds a 1,100-character description string
- [`localhost-default-in-server`](catalog/checks/js-ts/localhost-default-in-server.md): A production default of localhost sends real traffic nowhere, silently
- [`no-any`](catalog/checks/js-ts/no-any.md): `any` switches the type checker off for everything it touches
- [`no-cast-escape-hatches`](catalog/checks/js-ts/no-cast-escape-hatches.md): `as never` and `as unknown as T` switch the type checker off at exactly the place that needed it (a Mongo filter, a tool argument)
- [`no-console-in-app`](catalog/checks/js-ts/no-console-in-app.md): console.* in application code is unstructured, unlevelled and unredacted
- [`no-dynamic-import-node-builtin`](catalog/checks/js-ts/no-dynamic-import-node-builtin.md): await import('node:…') in a handler re-resolves a built-in on every call
- [`no-inline-binary`](catalog/checks/js-ts/no-inline-binary.md): A base64 blob in a .ts file is a binary asset pretending to be source
- [`no-inline-zod-outside-schemas`](catalog/checks/js-ts/no-inline-zod-outside-schemas.md): A z.object() in a route, handler, adapter or service is the per-layer copy that drifts, one commit before the second copy appears
- [`no-local-sleep`](catalog/checks/js-ts/no-local-sleep.md): Five hand-rolled sleep() helpers in one package
- [`no-nested-ternary`](catalog/checks/js-ts/no-nested-ternary.md): A ternary inside a ternary is an if-chain in one line
- [`no-secret-in-log`](catalog/checks/js-ts/no-secret-in-log.md): Passwords in logs reach every log store, backup and support tool, and cannot be recalled
- [`no-shell-string-interpolation`](catalog/checks/js-ts/no-shell-string-interpolation.md): A path or argument interpolated into a shell string breaks on a space and injects on a $
- [`no-swallowed-errors`](catalog/checks/js-ts/no-swallowed-errors.md): An empty catch or a .catch that returns nothing hides the failure
- [`no-ts-enum`](catalog/checks/js-ts/no-ts-enum.md): A TypeScript enum emits runtime code and fights structural typing
- [`process-env-only-in-config`](catalog/checks/js-ts/process-env-only-in-config.md): process.env read outside the config module is a setting the Zod env schema never sees
- [`race-leaves-work-running`](catalog/checks/js-ts/race-leaves-work-running.md): Promise.race ends the wait, not the work, which goes on using its connection and may still write
- [`reject-as-catch-all-exists`](catalog/checks/js-ts/reject-as-catch-all-exists.md): "Already exists" as a catch-all also hides auth failures and a dead service
- [`secret-has-no-fallback`](catalog/checks/js-ts/secret-has-no-fallback.md): A default secret is public in the source, and a deployment with a missing variable then runs with it and looks healthy
- [`secret-needs-crypto-random`](catalog/checks/js-ts/secret-needs-crypto-random.md): `Math.random` output can be predicted from earlier output, so a key built from it is a guess, not a secret
- [`server-close-awaited`](catalog/checks/js-ts/server-close-awaited.md): A process that exits before server.close() finishes drops the requests in flight
- [`session-user-typed-once`](catalog/checks/js-ts/session-user-typed-once.md): A cast at each use means a renamed field compiles everywhere and fails at run time, in a security check
- [`switch-is-a-table`](catalog/checks/js-ts/switch-is-a-table.md): A switch with three or more cases on a kind is the if-chain in another costume
- [`test-imports-the-source`](catalog/checks/js-ts/test-imports-the-source.md): A green test that holds its own copy of the logic is worse than no test, because it says the code is proven
- [`test-name-says-behaviour`](catalog/checks/js-ts/test-name-says-behaviour.md): A test named `works` says nothing when it fails
- [`tsconfig-flags`](catalog/checks/js-ts/tsconfig-flags.md): strict, noUncheckedIndexedAccess and verbatimModuleSyntax are the three flags that cost hours when turned on late and nothing when turned on first
- [`typescript-only`](catalog/checks/js-ts/typescript-only.md): A project that holds typescript and the language server is read through types
- [`void-needs-catch`](catalog/checks/js-ts/void-needs-catch.md): `void start()` discards the promise
- [`zod-string-needs-max`](catalog/checks/js-ts/zod-string-needs-max.md): An unbounded z.string() accepts a 16 MB value into the document and the $jsonSchema derived from it has no maxLength either
- [`zod-v4-formats`](catalog/checks/js-ts/zod-v4-formats.md): z.string().email()/.uuid()/.url()/.datetime()/.ip() are the deprecated Zod 3 spellings

**midi**

- [`active-sensing-no-pulse`](catalog/checks/midi/active-sensing-no-pulse.md): Treating the whole real-time range as pulses reads active sensing as clock, and reports a nonsense tempo
- [`clock-not-at-sample-zero`](catalog/checks/midi/clock-not-at-sample-zero.md): A clock byte placed at sample zero jitters by a whole block
- [`midi-realtime-first`](catalog/checks/midi/midi-realtime-first.md): A receive path that masks the channel before testing for real-time bytes eats every clock byte
- [`no-tempo-writeback`](catalog/checks/midi/no-tempo-writeback.md): Writing the resolved tempo into the unit's own BPM field makes internal sync quietly follow the host, and every external test still passes
- [`position-not-integrated`](catalog/checks/midi/position-not-integrated.md): A position added up from tempo is wrong for ever after a locate
- [`stub-playhead-advances`](catalog/checks/midi/stub-playhead-advances.md): A frozen position pins the clock
- [`sysex-length-literal`](catalog/checks/midi/sysex-length-literal.md): A record's length belongs to its type
- [`sysex-not-on-audio`](catalog/checks/midi/sysex-not-on-audio.md): Decoding a dump on the audio thread blocks it
- [`sysex-survives-realtime`](catalog/checks/midi/sysex-survives-realtime.md): A clock byte can land inside a SysEx dump

**mongo**

- [`bulk-over-many`](catalog/checks/mongo/bulk-over-many.md): Multi-document writes go through one bulkWrite built from an ops array
- [`created-at-immutable`](catalog/checks/mongo/created-at-immutable.md): Rewriting created_at to re-sort a queue destroys the audit trail
- [`driver-outside-gateway`](catalog/checks/mongo/driver-outside-gateway.md): MongoClient, db.collection() and getDb() belong to the gateway
- [`key-lookup-is-hashed`](catalog/checks/mongo/key-lookup-is-hashed.md): One database read, backup or log then yields every customer's working credential
- [`mongoclient-cached-and-named`](catalog/checks/mongo/mongoclient-cached-and-named.md): A MongoClient created without the globalThis cache stacks a new pool on every hot reload, and without appName it is anonymous in the Atlas connection view
- [`mongoclient-outside-gateway`](catalog/checks/mongo/mongoclient-outside-gateway.md): A second MongoClient is a second connection pool
- [`no-count-plus-one-ids`](catalog/checks/mongo/no-count-plus-one-ids.md): countDocuments()+1 as an id races
- [`no-db-write-in-loop`](catalog/checks/mongo/no-db-write-in-loop.md): A write per iteration is a round trip per iteration
- [`no-drop-in-code`](catalog/checks/mongo/no-drop-in-code.md): dropDatabase()/drop() in application code is an ops runbook action with a human gate, not a script line
- [`no-empty-deletemany`](catalog/checks/mongo/no-empty-deletemany.md): deleteMany with an empty filter wipes the collection
- [`no-find-reads`](catalog/checks/mongo/no-find-reads.md): Reads are aggregation pipelines
- [`no-input-spread-into-write`](catalog/checks/mongo/no-input-spread-into-write.md): Whatever field the server trusts later can be set by the client today
- [`no-mongoose`](catalog/checks/mongo/no-mongoose.md): Mongoose is not used
- [`no-negation-delete`](catalog/checks/mongo/no-negation-delete.md): A delete filter on $ne/$nin/$not deletes everything EXCEPT one value
- [`no-non-null-after-findone`](catalog/checks/mongo/no-non-null-after-findone.md): (await findOne())! after a write turns a race (purge, archive) into a TypeError reported as INTERNAL
- [`objectid-equals`](catalog/checks/mongo/objectid-equals.md): Comparing ObjectIds by toHexString() is four calls and a string compare where ObjectId.equals exists and also accepts a string
- [`update-then-reread`](catalog/checks/mongo/update-then-reread.md): updateOne followed by findOne/findOrder to return the document is two round trips where findOneAndUpdate({ returnDocument
- [`watch-not-poll`](catalog/checks/mongo/watch-not-poll.md): A deadline loop that sleeps and re-queries is ~130 round trips per wait

**multi-tenant**

- [`role-sees-all-tenants`](catalog/checks/multi-tenant/role-sees-all-tenants.md): A role inside a tenant must never decide a query across tenants
- [`tenant-filter-from-url`](catalog/checks/multi-tenant/tenant-filter-from-url.md): A query that takes its key from the URL and carries no tenant key reads or writes any tenant

**nginx**

- [`modsec-no-blanket-off`](catalog/checks/nginx/modsec-no-blanket-off.md): ctl:ruleEngine=Off or SecRuleEngine Off for a path turns the WAF off exactly where it is needed
- [`nginx-csp-no-unsafe`](catalog/checks/nginx/nginx-csp-no-unsafe.md): 'unsafe-inline' / 'unsafe-eval' make the CSP decorative
- [`nginx-headers-always`](catalog/checks/nginx/nginx-headers-always.md): add_header without `always` is dropped on 4xx/5xx responses, so error pages ship without nosniff, frame protection or HSTS
- [`nginx-keepalive-http11`](catalog/checks/nginx/nginx-keepalive-http11.md): upstream keepalive only works with HTTP/1.1 and a cleared Connection header
- [`nginx-logs-to-stdout`](catalog/checks/nginx/nginx-logs-to-stdout.md): A log file inside the container is invisible to the Docker log driver and fills the writable layer
- [`nginx-no-crlf`](catalog/checks/nginx/nginx-no-crlf.md): A CRLF nginx.conf fails nginx -t inside a Linux container with a nonsensical error
- [`nginx-resolver-ttl`](catalog/checks/nginx/nginx-resolver-ttl.md): Without a resolver with a TTL, NGINX resolves the upstream once at startup and keeps sending traffic to a replaced container's dead IP

**postgres**

- [`pg-bind-values`](catalog/checks/postgres/pg-bind-values.md): A value in the SQL text is an injection
- [`pg-concurrently-in-txn`](catalog/checks/postgres/pg-concurrently-in-txn.md): CREATE INDEX CONCURRENTLY cannot run in a transaction
- [`pg-fk-not-valid`](catalog/checks/postgres/pg-fk-not-valid.md): A foreign key locks both tables while it scans
- [`pg-index-concurrently`](catalog/checks/postgres/pg-index-concurrently.md): A plain CREATE INDEX blocks every write to a live table until it finishes
- [`pg-no-float-money`](catalog/checks/postgres/pg-no-float-money.md): A float cannot hold 0.10 exactly, so amounts drift
- [`pg-no-money`](catalog/checks/postgres/pg-no-money.md): The money type rounds to one locale's fraction and holds no currency
- [`pg-no-required-column`](catalog/checks/postgres/pg-no-required-column.md): A NOT NULL column with no default fails on any table that has rows
- [`pg-no-volatile-default`](catalog/checks/postgres/pg-no-volatile-default.md): A volatile default rewrites the whole table under an exclusive lock
- [`pg-not-exists`](catalog/checks/postgres/pg-not-exists.md): NOT IN with a subquery returns no rows at all when the subquery holds one NULL, and plans badly
- [`pg-timestamptz`](catalog/checks/postgres/pg-timestamptz.md): timestamp keeps no time zone, so the same value means different moments on different servers

**python**

- [`py-no-bare-except`](catalog/checks/python/py-no-bare-except.md): A bare except also catches KeyboardInterrupt and SystemExit, and hides every bug in the block
- [`py-no-eval`](catalog/checks/python/py-no-eval.md): eval and exec run whatever text they are given
- [`py-no-mutable-default`](catalog/checks/python/py-no-mutable-default.md): A mutable default is made once and shared by every call, so one call changes the next
- [`py-no-shell-true`](catalog/checks/python/py-no-shell-true.md): shell=True hands a string to a shell, so any value in it can run a command
- [`py-no-star-import`](catalog/checks/python/py-no-star-import.md): A star import hides where a name came from, and any new name in that module can silently replace one of yours
- [`py-no-swallowed-exception`](catalog/checks/python/py-no-swallowed-exception.md): An exception caught and dropped is a failure nobody will ever see
- [`py-none-by-is`](catalog/checks/python/py-none-by-is.md): `== None` calls __eq__, which a class can change
- [`py-open-with-with`](catalog/checks/python/py-open-with-with.md): A file opened without `with` stays open when anything raises
- [`py-requests-timeout`](catalog/checks/python/py-requests-timeout.md): requests waits forever by default
- [`py-subprocess-output-checked`](catalog/checks/python/py-subprocess-output-checked.md): Reading .stdout straight off subprocess.run loses the return code, so a failed tool looks like an empty result and a gate goes green
- [`py-yaml-safe-load`](catalog/checks/python/py-yaml-safe-load.md): yaml.load can build arbitrary objects from the text it reads

**react**

- [`dialog-needs-role`](catalog/checks/react/dialog-needs-role.md): A modal with no role is a blank page to a screen reader
- [`effect-not-for-derived-state`](catalog/checks/react/effect-not-for-derived-state.md): The screen shows data for the filter the user left, with no sign that it is wrong
- [`icon-button-needs-name`](catalog/checks/react/icon-button-needs-name.md): A button with only an icon has no name for anyone who cannot see it
- [`label-needs-a-field`](catalog/checks/react/label-needs-a-field.md): A label tied to no field neither names it nor focuses it on a click
- [`ui-failed-fetch-says-so`](catalog/checks/react/ui-failed-fetch-says-so.md): An empty screen after a failure tells the customer their data is gone, and nobody hears about it
- [`ui-ok-branch-has-an-else`](catalog/checks/react/ui-ok-branch-has-an-else.md): An empty screen after a failure tells the customer their data is gone, and nobody hears about it

**reverse-engineering**

- [`disassembler-in-the-library`](catalog/checks/reverse-engineering/disassembler-in-the-library.md): A disassembler serves every machine with its processor
- [`ear-constant-tagged`](catalog/checks/reverse-engineering/ear-constant-tagged.md): A value tuned by ear with no tag leaves the ledger unaware of a debt
- [`no-default-on-distrust`](catalog/checks/reverse-engineering/no-default-on-distrust.md): Falling back to a default for a value you distrust loads the wrong sound with no error
- [`no-rom-table-literal`](catalog/checks/reverse-engineering/no-rom-table-literal.md): A long numeric table in source is usually bytes lifted from a ROM
- [`prose-never-decides`](catalog/checks/reverse-engineering/prose-never-decides.md): A substring of a description decides nothing

**rust**

- [`rust-allow-needs-reason`](catalog/checks/rust/rust-allow-needs-reason.md): A lint turned off with no reason stays off long after the reason is gone
- [`rust-blocking-in-async`](catalog/checks/rust/rust-blocking-in-async.md): A blocking call in an async fn stops every task on that thread
- [`rust-if-chain-is-a-match`](catalog/checks/rust/rust-if-chain-is-a-match.md): Three branches on one value are a match, which the compiler can hold to every case
- [`rust-static-mut`](catalog/checks/rust/rust-static-mut.md): A static mut is a data race the compiler stopped checking
- [`rust-string-as-error`](catalog/checks/rust/rust-string-as-error.md): An error the caller cannot match on can only be printed
- [`rust-stub-left-in`](catalog/checks/rust/rust-stub-left-in.md): A stub or a debug print compiles, so it ships
- [`rust-unsafe-needs-safety`](catalog/checks/rust/rust-unsafe-needs-safety.md): An unsafe block with no stated reason cannot be reviewed
- [`rust-unwrap-in-library`](catalog/checks/rust/rust-unwrap-in-library.md): A failure the caller could handle becomes a panic with no reason
- [`rust-wildcard-dependency`](catalog/checks/rust/rust-wildcard-dependency.md): A * version takes whatever is newest, and crates.io refuses it

**shell**

- [`sh-mktemp`](catalog/checks/shell/sh-mktemp.md): A fixed path in /tmp collides with another run, and another user can plant it
- [`sh-no-backticks`](catalog/checks/shell/sh-no-backticks.md): Backticks do not nest and hide in quoted text
- [`sh-no-eval`](catalog/checks/shell/sh-no-eval.md): eval runs whatever a variable holds, with the script's rights
- [`sh-no-parse-ls`](catalog/checks/shell/sh-no-parse-ls.md): ls output breaks on spaces and newlines
- [`sh-no-pipe-to-shell`](catalog/checks/shell/sh-no-pipe-to-shell.md): A download piped into a shell runs whatever the server sends, unread
- [`sh-no-program-in-heredoc`](catalog/checks/shell/sh-no-program-in-heredoc.md): A program in a heredoc cannot be linted, tested or reused
- [`sh-quote-arguments`](catalog/checks/shell/sh-quote-arguments.md): An unquoted variable splits on spaces and expands globs, so a path with a space becomes two arguments
- [`sh-rm-guarded`](catalog/checks/shell/sh-rm-guarded.md): An empty variable turns `rm -rf "$dir/"` into a delete from the root
- [`sh-strict-mode`](catalog/checks/shell/sh-strict-mode.md): Without strict mode a failed step is ignored and the script carries on with bad state

**shell-hooks**

- [`gnu-only-in-shell`](catalog/checks/shell-hooks/gnu-only-in-shell.md): GNU-only
- [`hook-command-anchored`](catalog/checks/shell-hooks/hook-command-anchored.md): A relative hook command resolves only when Claude Code starts in one directory
- [`hook-json-by-tool`](catalog/checks/shell-hooks/hook-json-by-tool.md): printf-built JSON breaks on the first quote or backslash in a value and the consumer drops the line silently
- [`no-bash-c-with-variable`](catalog/checks/shell-hooks/no-bash-c-with-variable.md): bash -c with a string the project can edit runs whatever that file says

**sound-design**

- [`audio-seed-fixed`](catalog/checks/sound-design/audio-seed-fixed.md): An unseeded source makes two renders differ, and every measurement then carries noise
- [`mix-is-a-crossfade`](catalog/checks/sound-design/mix-is-a-crossfade.md): A mix that scales only the wet path is silent at 0%
- [`no-hash-in-the-signal`](catalog/checks/sound-design/no-hash-in-the-signal.md): A hash in the signal path invents a difference the machine does not have, and hides a missing law
- [`no-literal-key-anchor`](catalog/checks/sound-design/no-literal-key-anchor.md): A hard-coded key anchor is zero exactly where everyone auditions, so a wrong law passes by ear
- [`preset-name-no-brand`](catalog/checks/sound-design/preset-name-no-brand.md): A preset name ships with the product
- [`preset-not-default-envelope`](catalog/checks/sound-design/preset-not-default-envelope.md): A preset that never sets its amp envelope plays the toolkit's default one, the 'default left in' finding of the patch research (34 % of plugin bells)
- [`reset-before-apply`](catalog/checks/sound-design/reset-before-apply.md): A patch applied over what the last one left carries state the machine would have cleared
- [`test-compares-a-function-with-itself`](catalog/checks/sound-design/test-compares-a-function-with-itself.md): A test that compares a function with itself passes by construction

**stellix**

- [`no-keyboard-focus`](catalog/checks/stellix/no-keyboard-focus.md): Stellix 3a
- [`one-seeded-random`](catalog/checks/stellix/one-seeded-random.md): Stellix rule 4
- [`world-never-includes-painter`](catalog/checks/stellix/world-never-includes-painter.md): Stellix 8
- [`world-no-libm`](catalog/checks/stellix/world-no-libm.md): libm sin/cos/exp/pow differ in the last bits between Apple, MSVC and glibc
- [`world-no-unordered`](catalog/checks/stellix/world-no-unordered.md): Hash-container iteration order differs between libc++ and the MSVC STL

**stored-text**

- [`no-raw-html-from-data`](catalog/checks/stored-text/no-raw-html-from-data.md): HTML put on a page by hand skips the sanitize step
- [`stored-text-libs-only-in-renderer`](catalog/checks/stored-text/stored-text-libs-only-in-renderer.md): A second place that parses markdown or highlights code is a second place that forgets to sanitize, and pages start to differ
- [`stored-text-renderer-complete`](catalog/checks/stored-text/stored-text-renderer-complete.md): The renderer is the one place stored text is made safe and readable, so it does all four jobs
- [`stored-text-through-renderer`](catalog/checks/stored-text/stored-text-through-renderer.md): A stored document put straight into markup shows its markdown as symbols, its code as one grey block and its \r as stray characters

**synth-creator**

- [`no-html-prototype`](catalog/checks/synth-creator/no-html-prototype.md): Tried on three house projects and dropped each time
- [`timing-from-synthcore`](catalog/checks/synth-creator/timing-from-synthcore.md): Tempo, MIDI clock and transport are written once, in synthcore
- [`ui-drawn-in-code`](catalog/checks/synth-creator/ui-drawn-in-code.md): Nothing is pre-rendered

**tui**

- [`tui-entry-restores-terminal`](catalog/checks/tui/tui-entry-restores-terminal.md): Entering the alternate screen or raw mode without an exit handler that restores them strands the user in a broken terminal after a crash
- [`tui-gates-on-tty`](catalog/checks/tui/tui-gates-on-tty.md): A TUI started on a non-TTY stdout (CI, a pipe, a log) writes escape codes into the log and reads stdin that never answers
- [`tui-no-ris-reset`](catalog/checks/tui/tui-no-ris-reset.md): \x1Bc (RIS) resets the whole terminal
- [`tui-resize-listener-removed`](catalog/checks/tui/tui-resize-listener-removed.md): A resize listener that is never removed keeps rendering into a terminal the TUI has left, over the shell prompt
- [`tui-width-is-state`](catalog/checks/tui/tui-width-is-state.md): A value computed from process.stdout.columns at render time keeps its old width after a resize until the next keypress

**ui-craft**

- [`ui-input-needs-autocomplete`](catalog/checks/ui-craft/ui-input-needs-autocomplete.md): An email, password or phone field with no autocomplete makes everyone type it by hand
- [`ui-intl-for-dates`](catalog/checks/ui-craft/ui-intl-for-dates.md): A date built from its parts is wrong for most of the world
- [`ui-no-ai-palette`](catalog/checks/ui-craft/ui-no-ai-palette.md): Purple and violet gradients are the most recognizable tell of generated UI
- [`ui-no-animate-layout`](catalog/checks/ui-craft/ui-no-animate-layout.md): Animating width, height, top, left, margin or padding forces layout on every frame
- [`ui-no-assistant-palette`](catalog/checks/ui-craft/ui-no-assistant-palette.md): Cream with terracotta is the most recognisable generated look
- [`ui-no-bounce-easing`](catalog/checks/ui-craft/ui-no-bounce-easing.md): Bounce and elastic easing read dated
- [`ui-no-custom-cursor`](catalog/checks/ui-craft/ui-no-custom-cursor.md): A custom cursor costs usability and reads as a gimmick
- [`ui-no-emoji-as-ui`](catalog/checks/ui-craft/ui-no-emoji-as-ui.md): Emoji as icons or bullets read as generated
- [`ui-no-empty-image`](catalog/checks/ui-craft/ui-no-empty-image.md): An image with no source ships as a broken box
- [`ui-no-eyebrow`](catalog/checks/ui-craft/ui-no-eyebrow.md): A tiny tracked uppercase label above a heading is the template's signature
- [`ui-no-furniture-text`](catalog/checks/ui-craft/ui-no-furniture-text.md): Furniture text decorates a page with facts nobody asked for
- [`ui-no-gradient-text`](catalog/checks/ui-craft/ui-no-gradient-text.md): Gradient text is decoration, not meaning, and fails contrast at its light end
- [`ui-no-index-numbering`](catalog/checks/ui-craft/ui-no-index-numbering.md): 01, 02, 03 beside headings is costume, not order
- [`ui-no-lorem`](catalog/checks/ui-craft/ui-no-lorem.md): Placeholder copy reached the source
- [`ui-no-marketing-buzzword`](catalog/checks/ui-craft/ui-no-marketing-buzzword.md): Filler that fits any product says nothing about this one
- [`ui-no-paste-block`](catalog/checks/ui-craft/ui-no-paste-block.md): Blocking paste breaks password managers and punishes careful people
- [`ui-no-placeholder-names`](catalog/checks/ui-craft/ui-no-placeholder-names.md): Placeholder people and companies say nobody looked at this
- [`ui-no-scroll-hijack`](catalog/checks/ui-craft/ui-no-scroll-hijack.md): Capturing the wheel takes scrolling away from the person
- [`ui-no-side-tab`](catalog/checks/ui-craft/ui-no-side-tab.md): A thick coloured border down one side of a card is the most recognizable generated-UI tell
- [`ui-no-stock-labels`](catalog/checks/ui-craft/ui-no-stock-labels.md): "Get started" and "Learn more" say nothing about what happens
- [`ui-no-transition-all`](catalog/checks/ui-craft/ui-no-transition-all.md): `transition
- [`ui-no-uppercase-table-header`](catalog/checks/ui-craft/ui-no-uppercase-table-header.md): An uppercase tracked table header is louder than the data
- [`ui-no-zebra-rows`](catalog/checks/ui-craft/ui-no-zebra-rows.md): Zebra rows add stripes where a 1px rule does the job
- [`ui-no-zoom-lock`](catalog/checks/ui-craft/ui-no-zoom-lock.md): Disabling zoom locks out people who need it (WCAG 1.4.4)

**web**

- [`a11y-img-needs-alt`](catalog/checks/web/a11y-img-needs-alt.md): An <img> with no alt attribute reads its filename to screen readers
- [`a11y-no-bare-outline-none`](catalog/checks/web/a11y-no-bare-outline-none.md): outline
- [`a11y-no-clickable-div`](catalog/checks/web/a11y-no-clickable-div.md): A div/span with onClick is not focusable, does not fire on Enter/Space and is announced as nothing
- [`a11y-no-positive-tabindex`](catalog/checks/web/a11y-no-positive-tabindex.md): tabindex above 0 hijacks the tab order for the whole page
- [`client-no-api-key`](catalog/checks/web/client-no-api-key.md): A key or connection string under app/, components/, client/ or public/ ships to every browser
- [`client-no-browser-global-at-module-scope`](catalog/checks/web/client-no-browser-global-at-module-scope.md): window/document/localStorage at module scope runs during the server render and throws
- [`client-no-server-import`](catalog/checks/web/client-no-server-import.md): A value import from a server module in a 'use client' file pulls the gateway, env and secrets into the browser bundle
- [`client-no-window-location-nav`](catalog/checks/web/client-no-window-location-nav.md): window.location for an internal route throws away SPA state and prefetching, and re-triggers the dev unstyled flash on every click
- [`css-no-inline-style`](catalog/checks/web/css-no-inline-style.md): style="…" cannot be responsive, hover or animated and starts a specificity war
- [`ds-pages-compose-primitives`](catalog/checks/web/ds-pages-compose-primitives.md): A raw <button>/<input>/<select>/<textarea> in a page is an unstyled control one wave away from an unstyled surface
- [`key-from-index`](catalog/checks/web/key-from-index.md): An index as a key moves state between rows when one is removed
- [`prodbuild-no-cdn-runtime-deps`](catalog/checks/web/prodbuild-no-cdn-runtime-deps.md): A CDN script bypasses the bundler (no tree shaking, no dedup) and adds an origin
- [`prodbuild-no-dev-flags`](catalog/checks/web/prodbuild-no-dev-flags.md): A shipped bundler config with minify off, development mode or browser source maps on un-optimises the production build
- [`prodbuild-no-remote-fonts`](catalog/checks/web/prodbuild-no-remote-fonts.md): A third-party font host is an extra DNS + TLS round trip on the critical path, a privacy leak and an availability dependency
- [`rcss-button-cursor`](catalog/checks/web/rcss-button-cursor.md): Buttons do not get cursor
- [`rcss-no-100vw`](catalog/checks/web/rcss-no-100vw.md): 100vw includes the scrollbar, so a 100vw box overflows sideways on every desktop browser
- [`rcss-no-fixed-wide-width`](catalog/checks/web/rcss-no-fixed-wide-width.md): A fixed width of 500px or more is wider than a phone
- [`rcss-viewport-meta`](catalog/checks/web/rcss-viewport-meta.md): Without the viewport meta the page renders at 980px and is zoomed out on every phone
- [`secret-not-in-web-storage`](catalog/checks/web/secret-not-in-web-storage.md): The key that makes the privacy claim true should not be readable by every third-party script on the page
- [`tw-no-raw-hex-in-markup`](catalog/checks/web/tw-no-raw-hex-in-markup.md): A hex colour in a page or component is a value outside the token system
- [`wp-hero-not-lazy`](catalog/checks/web/wp-hero-not-lazy.md): loading="lazy" or fetchpriority="low" on the hero delays the very element LCP measures
- [`wp-img-needs-dimensions`](catalog/checks/web/wp-img-needs-dimensions.md): An <img> without width and height reserves no box, so the layout shifts when it arrives (CLS)

**websocket**

- [`no-token-in-query`](catalog/checks/websocket/no-token-in-query.md): A token in a URL lands in logs, history and proxies
- [`stale-socket-deletes-new-entry`](catalog/checks/websocket/stale-socket-deletes-new-entry.md): A dead socket's late close must not delete its reconnected successor's entry
- [`ws-identity-from-message`](catalog/checks/websocket/ws-identity-from-message.md): Identity comes from the authenticated connection, and a message can only name what that connection owns

**writing**

- [`ascii-no-em-dash`](catalog/checks/writing/ascii-no-em-dash.md): The cleanest AI tell there is
- [`no-copula-dodging`](catalog/checks/writing/no-copula-dodging.md): "serves as", "stands as", "functions as" and "boasts" are is and has in a costume
- [`no-dramatic-colon`](catalog/checks/writing/no-dramatic-colon.md): Dramatic colon setups are measured at literal zero in human text
- [`no-not-x-but-y`](catalog/checks/writing/no-not-x-but-y.md): Mirrored constructions read generated
- [`no-participial-opener`](catalog/checks/writing/no-participial-opener.md): Instruction-tuned models open sentences this way at 2-5x the human rate (PNAS 2025)
- [`no-pseudo-wisdom`](catalog/checks/writing/no-pseudo-wisdom.md): Unfalsifiable, safe, empty
- [`no-slop-words`](catalog/checks/writing/no-slop-words.md): The short slop list
- [`no-stock-connectors`](catalog/checks/writing/no-stock-connectors.md): Stock connectors measured at zero in human text
- [`no-time-or-date`](catalog/checks/writing/no-time-or-date.md): No time or date references at all
- [`no-trailing-ing`](catalog/checks/writing/no-trailing-ing.md): Fact, comma, then a participle that fake-analyzes
- [`no-vague-attribution`](catalog/checks/writing/no-vague-attribution.md): Name the source or drop the claim
