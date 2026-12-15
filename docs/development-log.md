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

**Remaining scope.** Database connectivity, CRUD, application test suites, deployment and final README AI-use examples remain pending.

## Overnight local release candidate

**Sequence decision.** The overnight brief authorised “completing the local application before the previously planned deployed vertical slice”. The specification now places the local release candidate ahead of real database and hosted feasibility checks. The agent observed the owner's baseline commit `a6588ed` and reused the owner-installed pg, Supertest and serverless-http packages.

**Actual AI output and review.** The brief required “Unicode code-point counting rather than UTF-16 code-unit counting” and exact validation at the shared boundary. The shared counter uses `return [...value].length`, and the validator checks NUL and unmatched surrogates with a Unicode-mode pattern. `npm test` verified exact Unicode boundaries, normalisation and preservation of content. A temporary in-memory copy with the title limit raised to 121 triggered the boundary test's failure. This tests the rule that would prevent accidental disagreement between Vue and Express.

**Corrections during verification.** The first API check for malformed UTF-8 received a validation error because the HTTP client's JSON serializer transformed the supplied buffer. The test now explicitly serialises the raw invalid bytes and verifies the expected `INVALID_JSON` response. Review added a metadata test to catch incompatible identity or unvalidated constraints, accepted catalogue number values in either wire representation, and tightened the prepared real-update assertion to require an advancing timestamp.

**Executed checks.** `npm.cmd ls --all --depth=0` confirmed ownership and versions. `npm test` passed 23 offline cases. `npm run build` initially hit sandbox parent-directory permissions and the approved retry succeeded. An inline Node harness executed `npm run db:init` with credentials cleared, `npm run dev`, `npm start` and both development port conflicts. It verified the missing-direct-URL guard, API and proxy responses, generated assets and occupied-port behaviour, then verified the listening addresses were released. `git diff --check` and `git check-ignore` confirmed the tracked diff and exclusion rules. Windows Git reported line-ending normalisation notices. The browser access host was unavailable, and the local browser fixture shut down with zero writes.

**Gates at handover.** The overnight agent handed off live database checks, browser and accessibility acceptance, deployment, publication and submission.

## Owner verification and independent release candidate audit

On 15 December 2026 the owner verified schema initialisation and metadata in the development Neon project, observed Vue CRUD and independently read back its database effects, and confirmed the deletion dialog in desktop and mobile screenshots. The isolated test project passed its PostgreSQL suite on a direct connection, and independent SQL confirmed zero test records after cleanup. The [verification handover](verification.md) records the owner evidence, precise test result and remaining browser checks.

The audit reviewed the source and actual test assertions separately from earlier reported results. A controlled API response pairing HTTP 503 with `NOTE_NOT_FOUND` exposed an error classification defect. A genuine item 404 followed by a failed collection refresh exposed a stale card. The frontend now requires the expected status and an item route for a definite missing-note response, removes only the confirmed missing ID, and preserves an uncertain write's recovery path and draft. On delete retry, a refreshed note supplies the dialog's current title. The editor displays general API errors and explains that saving a matching creation draft again creates another record.

The Vite config disables dotenv loading and the unused public-directory copy path. Production configuration remains server-side. `npm.cmd test` passed all 26 tests after the changes, including seven injected Express tests and three synthetic Netlify events. The audit did not run the configured local server, schema command or integration suite. Deployment, clean install, repository publication and portal submission remain open. [Commands and limitations](verification.md#independent-audit-evidence)
