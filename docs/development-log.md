# Zixnote development log

## M0.6 foundation and M0.6-R1 completion

**Actual prompt extracts.** M0.6 asked to “Establish a correct, maintainable, reproducible and lightweight project foundation.” M0.6-R1 asked to “Preserve working code” and “Correct only demonstrable defects or missing M0.6 requirements.”

**AI-generated changes.** M0.6 created the npm workspaces, the Vue development-stage page, the shared Unicode limits and counting helper, and the conventional server around the Express app factory. R1 added the governing specification, repository instructions, README and this log. The app factory reserves the injection interface for future database work and keeps API routing independent of production static serving.

**Owner verification and correction.** The owner reported that Git listed `.npm-cache/` as untracked. The agent independently reproduced the status and added only the missing cache ignore pattern. `git check-ignore -v --non-matching --no-index -- .npm-cache/ node_modules/ frontend/dist/ .env .env.test .env.example package-lock.json` confirmed the five intended exclusions and the trackable example and lockfile. The ignored cache and installed dependencies were retained.

**Dependencies and build evidence.**

- `npm.cmd install --no-audit --no-fund --fetch-retries=0` failed on npm registry access inside the sandbox. `npm.cmd install --no-audit --no-fund --fetch-retries=0 --cache .npm-cache` then installed 127 packages and generated the lockfile. npm flagged the `esbuild@0.28.2` postinstall script `node install.js` as uncovered by `allowScripts`.
- `node --version` reported v24.24.0. `npm.cmd ls --all --depth=0` reported concurrently 9.2.5, Express 5.3.0, Vue 3.5.47, Vite 7.3.8 and the Vue Vite plugin 6.1.1 with the expected workspace ownership.
- `npm.cmd ci --dry-run --offline --ignore-scripts --no-audit --no-fund --cache .npm-cache` exited 0 and reported “up to date.” R1 reused the installed dependencies.
- `npm.cmd run build` could start esbuild inside the sandbox, where access to a parent directory was denied while loading `vite.config.js`. The approved retry built 11 modules and generated `frontend/dist/index.html`, `assets/index-CzCQ13Uw.css` and `assets/index-uxgupRcf.js`. No lifecycle-script approvals or npm settings changes were needed.
- An inline `node --input-type=module -` assertion verified the shared limits and code-point counts for an astral character and a combining sequence. The Vue page imports the same shared module and compiled in the production build.

**Runtime smoke evidence.** The inline Node harness ran `npm.cmd run dev` and `npm.cmd start` with bounded HTTP readiness checks. The first startup probe timed out. The retry reached Vite on port 5173 and Express on port 3000. Direct and proxied health requests returned JSON 503 `SERVICE_UNAVAILABLE`, and both unknown API paths returned JSON 404 `NOT_FOUND`. The API responses included `Cache-Control: no-store` and omitted `X-Powered-By`. Express served the built HTML and both assets through `npm start`, with the same API behaviour. The harness used `taskkill.exe /pid <spawned-pid> /t /f` for its own running npm process trees.

**Port conflicts.** A wildcard listener did not reproduce a Vite `localhost` conflict on Windows. With listeners on the actual addresses, `npm.cmd run dev` exited 1 for each occupied port. Vite reported “Port 5173 is already in use” and Express reported `EADDRINUSE` on port 3000. Concurrently stopped the other development process in each case.

**Final repository evidence.** `git --no-optional-locks status --short --branch --untracked-files=all` showed only the foundation files on `main` with no commits. The environment-file listing contained only the unchanged example. The specification contains all 23 acceptance IDs.

**Scope remaining at the M0.6 handover.** Database connectivity, CRUD, application test suites, deployment and final README AI-use examples were still to come.

## Overnight local release candidate

**Sequence decision.** The overnight brief authorised “completing the local application before the previously planned deployed vertical slice”. The specification now places the local release candidate ahead of real database and hosted feasibility checks. The agent observed the owner's baseline commit `a6588ed` and reused the owner-installed pg, Supertest and serverless-http packages.

**Actual AI output and review.** The brief required “Unicode code-point counting rather than UTF-16 code-unit counting” and exact validation at the shared boundary. The shared counter uses `return [...value].length`, and the validator checks NUL and unmatched surrogates with a Unicode-mode pattern. `npm test` verified exact Unicode boundaries, normalisation and preservation of content. A temporary in-memory copy with the title limit raised to 121 triggered the boundary test's failure. This tests the rule that would prevent accidental disagreement between Vue and Express.

**Corrections during verification.** The first API check for malformed UTF-8 received a validation error because the HTTP client's JSON serializer transformed the supplied buffer. The test now explicitly serialises the raw invalid bytes and verifies the expected `INVALID_JSON` response. Review added a metadata test to catch incompatible identity or unvalidated constraints, accepted catalogue number values in either wire representation, and tightened the prepared real-update assertion to require an advancing timestamp.

**Executed checks.** `npm.cmd ls --all --depth=0` confirmed ownership and versions. `npm test` passed 23 offline cases. `npm run build` initially hit sandbox parent-directory permissions and the approved retry succeeded. An inline Node harness executed `npm run db:init` with credentials cleared, `npm run dev`, `npm start` and both development port conflicts. It verified the missing-direct-URL guard, API and proxy responses, generated assets and occupied-port behaviour, then verified the listening addresses were released. `git diff --check` and `git check-ignore` confirmed the tracked diff and exclusion rules. Windows Git reported line-ending normalisation notices. The browser access host was unavailable, and the local browser fixture shut down with zero writes.

**Gates at handover.** The overnight agent handed off live database checks, browser and accessibility acceptance, deployment, publication and submission.

## Owner verification and independent release candidate audit

On 15 December 2026 the owner verified schema initialisation and metadata in the development Neon project, observed Vue CRUD and independently read back its database effects, and confirmed the deletion dialog in desktop and mobile screenshots. The isolated test project passed its PostgreSQL suite on a direct connection, and independent SQL confirmed zero test records after cleanup. The [verification handover](verification.md) records the owner evidence, precise test result and remaining browser checks.

The audit reviewed the source and actual test assertions separately from earlier reported results. A controlled API response pairing HTTP 503 with `NOTE_NOT_FOUND` exposed an error classification defect. A genuine item 404 followed by a failed collection refresh exposed a stale card. The frontend now requires the expected status and an item route for a definite missing-note response, removes only the confirmed missing ID, and preserves an uncertain write's recovery path and draft. On delete retry, a refreshed note supplies the dialog's current title. The editor displays general API errors and explains that saving a matching creation draft again creates another record.

The Vite config disables dotenv loading and the unused public-directory copy path. Production configuration remains server-side. `npm.cmd test` passed all 26 tests after the changes, including seven injected Express tests and three synthetic Netlify events. The audit did not run the configured local server, schema command or integration suite. Deployment, clean install, repository publication and portal submission were open at that handover. [Commands and limitations](verification.md#independent-audit-evidence)

## Baseline release and final polish

The owner reproduced the clean installation, 26 offline tests and standard production build for `9e58899`, confirmed the baseline `main` reached GitHub, and deployed that commit to Netlify on 15 December 2026. The hosted API and document responses, the separate PostgreSQL integration execution and remaining delivery caveats are recorded in the verification guide. [Baseline release evidence](verification.md#baseline-release-evidence)

The final-polish brief asked to “Refine the existing editor rather than replacing its state-management logic.” The AI implemented the Azure Atelier workspace with a compact blue header, local folded-page mark, editorial heading, aligned cards, empty-state creation action and redesigned native dialogs. Field labels, counts and validation remain attached to the same Vue form state and shared Unicode rules. The design used the owner's written visual-reference descriptions and Notion's writing guidance for readable surfaces and straightforward interactions. No owner-supplied brand files were adapted. [Notion writing and editing](https://www.notion.com/help/writing-and-editing-basics)

The earlier optional container design used the root lockfile, a reviewed build-context allowlist and a backend-only dependency install for a proposed non-root Express runtime. Its planned database smoke used a dedicated non-production runtime setting. A manifests-only Windows npm install reproduced the backend dependency selection. The Docker CLI was unavailable.

The candidate passed all 26 credential-independent tests and a standard Vite production build. The palette review checked 20 contrast pairs, including the darker control boundary selected for tinted surfaces. Both isolated headless browser launches failed before navigation, leaving visual scoring, screenshots, browser accessibility and native focus acceptance pending. Nine compiled-UI scenarios against a loopback mock passed in jsdom, covering CRUD, cancellation, Unicode validation and recovery. The pending-state refinement keeps feedback readable on disabled controls. This milestone accessed public documentation and made no database, hosting or publication changes. [Earlier verification](verification.md#azure-atelier-v1-verification)

## Azure Atelier V2 and save-failure isolation

The owner independently confirmed the first redesign’s tests and build, then reported a local save that displayed the storage-unavailable message while retaining the draft. The integrated review verified that both an injected write privilege failure and an injected query timeout can reproduce the response while reads succeed. A valid multilingual fixture saved through the same route with healthy injected storage. The original legacy POST's exact cause and outcome remain unconfirmed. [Save diagnosis](verification.md#local-save-failure)

The layout now puts the public warning in a compact editorial introduction, gives one or two notes appropriate card widths and retains a measured reading width. CSS supplies the texture. The editor separates the action row from scrolling fields and groups recovery feedback while keeping the existing submission, discard and deletion handlers. The candidate passed the 26 offline tests, nine compiled-UI scenarios and standard build. Browser navigation remained blocked. [V2 execution and visual review](verification.md#v2-execution-and-visual-review)

At the V2 checkpoint, the reviewed Dockerfile was retained and an isolated context contained 25 byte-compared candidate inputs, including new V1 files. Docker was absent, so evidence covered the context, source, official tag and an isolated conventional Express smoke on Windows. No release operation was performed. [V2 Docker investigation history](verification.md#v2-docker-investigation-history) · [Release and fallback](verification.md#release-and-fallback)

## Guest workspace isolation

The owner authorised automatic guest sessions and server-side ownership so a guest can use Zixnote without access to the shared legacy collection. The candidate issues an opaque 90-day cookie, stores its hash, checks an exact `Origin` for writes and resolves every note operation from the verified cookie. Separate additive tables protect guest rows from legacy queries during a rollback. An additional nonsecret context check protects an open tab when the browser’s cookie changes. The Vue editor keeps the draft and requires explicit conversion and Save before moving its content to a new workspace.

The first Netlify simulation found that the adapter placed a single `Set-Cookie` in scalar headers for both event formats. The narrow adapter change now preserves the cookie as one value in v1 `multiValueHeaders` or v2 `cookies`. All 34 offline tests, three mock-backed compiled-UI checks and the Vite build passed in the agent run. At that checkpoint, the owner had yet to run the extended PostgreSQL suite, and the agent could not access Docker or a native browser. [Earlier guest evidence](verification.md#earlier-guest-milestone-evidence)

## Release candidate scope decision

Docker was evaluated as an optional assessment bonus and deliberately excluded. The project retains its conventional Node.js/Express server and existing Netlify deployment architecture. The root `Dockerfile` and `.dockerignore` and their active build and execution instructions were removed. This change preserves note functionality, guest workspace isolation and the PostgreSQL schema and migration. Image build and container execution are unverified. Earlier investigation results remain in the verification history. [Current release verification](verification.md#guest-workspace-release)

## PostgreSQL 18 integration assertion

The owner ran `npm run db:init` successfully in development. Independent SQL found all three expected tables, one row in `public.notes` and zero rows in each guest table before browser acceptance. The separate `npm run test:integration` run reached the workspace deletion assertion and failed because PostgreSQL 18 reported the `ON DELETE RESTRICT` violation as `23001` (`restrict_violation`). The assertion expected `23503` (`foreign_key_violation`). [PostgreSQL 18 release notes](https://www.postgresql.org/docs/18/release-18.html) · [SQLSTATE definitions](https://www.postgresql.org/docs/18/errcodes-appendix.html)

The integration test now requires `23001` from `workspace_notes_workspace_id_fkey` and checks that the original workspace can still read both notes. The corrected owner execution passed. [Isolated PostgreSQL integration](verification.md#isolated-postgresql-integration)

## Final local acceptance and release preparation

**Owner execution-verified.** The corrected real PostgreSQL suite passed its one test in 34140.3244 ms, with a runner duration of 35866.9112 ms. Independent SQL found zero rows in all three `zixnote-test` tables after the run. Before browser acceptance, independent SQL confirmed the `zixnote-dev` legacy count was still one and both guest tables were empty. `npm test` passed all 34 offline tests. The standard Vite 7.3.8 build transformed 17 modules in 3.44 seconds. [Commands and actual results](verification.md#final-local-owner-evidence)

**Owner-reported manual acceptance.** The owner completed the local browser procedure covering guest sessions, CRUD, persistence, independent browser profiles and interface interaction. The release preparation reconciled documentation and reviewed configuration, grants and publication scope. At that checkpoint, the guest candidate was still local. [Release and rollback procedure](verification.md#guest-release-and-rollback)

## Guest release and final submission documentation

The owner reports completing the production Neon migration, restricted runtime grants, GitHub merge, Netlify production deployment, production acceptance and public repository publication. Public GitHub records confirm PR #1 merged the guest implementation to `main` at `ca21c3d`. Independent retrieval confirmed the public repository, live guest homepage and healthy public API endpoint. The submission documentation was reconciled with that evidence. [Guest release evidence](verification.md#guest-workspace-release)
