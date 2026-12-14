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
