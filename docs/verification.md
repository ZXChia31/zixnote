# Zixnote verification and handover

## Owner evidence from 15 December 2026

The owner supplied terminal output, independent Neon SQL results and browser screenshots. The independent audit used that evidence for the following observations.

| Area | Owner result |
| --- | --- |
| Development database | `zixnote-dev`, AWS Ohio, PostgreSQL 18. The pooled runtime and direct initialisation endpoints matched. The owner used `sslmode=verify-full` and `channel_binding=prefer`. |
| Schema | `npm run db:init` exited 0. Independent SQL confirmed five expected columns, an `ALWAYS` identity primary key, `NOT NULL` constraints, the 120-character title maximum, timestamp precision 3 and `now()` defaults. It confirmed one primary key and the three approved check constraints. |
| Routing | Direct and proxied readiness returned HTTP 200. Collection retrieval returned HTTP 200. An unknown API route returned JSON HTTP 404 `ROUTE_NOT_FOUND`. |
| Creation and readback | Vue-created note ID 1 was independently observed in PostgreSQL with Chinese characters, emoji, line breaks and literal HTML-like text. A second note with the same title was created as ID 2. |
| Editing and deletion | Cancelling an edit preserved the original title and timestamps. Updating ID 1 preserved `created_at`, advanced `updated_at` and left ID 2 unchanged. Deleting ID 2 preserved ID 1. `GET /api/notes/2` returned HTTP 404 `NOTE_NOT_FOUND`. `GET /api/notes/1` returned HTTP 200 with the updated record. |
| Browser screenshots | Desktop and 360 × 800 screenshots showed the positioned delete dialog with the selected title and explicit Cancel and Delete actions. Cancel and Escape request suppression, focus handling, mobile editor layout and failure recovery still need direct browser checks. |
| Isolated PostgreSQL | The owner ran `npm run test:integration` on a separate `zixnote-test` direct endpoint. Target validation passed with verified TLS and preferred channel binding. One test passed with zero failures, cancellations or skips. Test duration was 13,664.8951 ms and runner duration was 17,165.3625 ms. Exit code was 0. Independent SQL found zero test records after cleanup. Development note ID 1 retained its observed title and timestamps. |

## Independent audit evidence

The audit read the repository instructions, specification, manifests, lockfile, frontend, backend, schema, offline and integration test source, and Netlify configuration and adapter. The audit used injected HTTP, fetch and function fixtures and reviewed the integration entry point without executing it. No database or hosting account was contacted. Git checks used filenames and ignore/index metadata for private environment files.

<details>
<summary>Reviewed repository files</summary>

- Root files `AGENTS.md`, `README.md`, `.env.example`, `.gitignore`, `.node-version`, `.vscode/settings.json`, `package.json`, `package-lock.json` and `netlify.toml`.
- Documentation `docs/specification.md`, `docs/development-log.md` and `docs/verification.md`.
- Backend `backend/package.json`, `backend/src/app.js`, `backend/src/server.js`, `backend/src/config.js`, `backend/src/db.js`, `backend/src/validation.js`, `backend/src/middleware/errors.js` and `backend/src/routes/notes.js`.
- Schema `backend/database/init.js`, `backend/database/schema.js` and `backend/database/schema.sql`.
- Backend tests `backend/tests/validation.test.js`, `backend/tests/api.test.js`, `backend/tests/netlify.test.js` and `backend/tests/notes.integration.test.js`.
- Frontend `frontend/package.json`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/src/main.js`, `frontend/src/App.vue`, `frontend/src/assets/styles.css`, `frontend/src/components/ConfirmDialog.vue`, `frontend/src/components/NoteCard.vue`, `frontend/src/components/NoteEditor.vue`, `frontend/src/composables/useNotes.js`, `frontend/src/services/notesApi.js` and `frontend/tests/notesApi.test.js`.
- Shared rules and hosting adapter `shared/noteRules.js` and `netlify/functions/api.js`.

</details>

The Express assertions inspect the SQL predicates and parameter arrays, reject malformed UTF-8 and oversized bodies before any write, and check sanitised error payloads and headers. Schema unit assertions check incompatible identity and unvalidated constraints using synthetic catalogue rows. The owner's isolated suite uses a real database, checks exact values through independent SQL, distinguishes duplicate titles by ID, verifies that writes affect only the intended note, asserts a database constraint and reruns schema initialisation. Client assertions cover exact statuses, IDs, timestamps, Location and no retry on timeout. Function assertions run the shared Express factory with original and rewritten event paths, body decoding, Location and an empty 204.

Two of three targeted frontend cases failed before the recovery fixes, with only the test injection seam in place. One exposed a conflicting status and error code being forwarded to the UI. The other exposed a stale row after a definite missing-note response and a failed refresh. The third verified that the last loaded list survived an uncertain delete and a failed refresh.

| Command or check | Audit result |
| --- | --- |
| `node --version` and `npm.cmd --version` | Node.js v24.24.0 and npm 11.21.3. |
| `npm.cmd test` | Exit 0. Sixteen unit, configuration, frontend client and state tests, seven isolated Express tests and three synthetic Netlify tests passed. Zero failures, cancellations or skips. |
| `npm.cmd run build` | Exit 1 in the sandbox. esbuild reported `Cannot read directory "../../..": Access is denied.` and could not resolve `frontend/vite.config.js` while bundling the configuration. |
| `npm.cmd run build --workspace zixnote-frontend -- --configLoader native` | Exit 0 in the sandbox. Vite 7.3.8 transformed 16 modules in 3.18 seconds and generated `index.html`, `assets/index-CXdOvXbe.css` and `assets/index-Bnsl0GAb.js`. This is Vite's production build with its native config loader. [Vite configuration loading](https://vite.dev/config/) |
| `npm.cmd ls --all --depth=0` and Node lockfile assertions | Exit 0. The three manifests, workspace links, lockfile and installed direct dependency versions agree. Vue, Vite and the Vue plugin are owned by the frontend workspace. Express, pg and Supertest are owned by the backend workspace. `serverless-http` is a root runtime dependency. The root lockfile includes Windows and Linux build binaries. |
| Git and targeted credential scan | `git diff --check` and per-file `git diff --no-index --check -- NUL <path>` found no whitespace diagnostics in tracked changes or 22 untracked files. `git check-ignore` verified real environment-file patterns and `git ls-files` listed only `.env.example` among `.env*` paths. An allowlisted pattern scan found no credential-like values in 41 reviewed files or three generated assets, after excluding two explicit synthetic PostgreSQL URL fixtures. The assets contained no server-only database setting names. |
| Isolated headless Chrome attempt | An inline Node fixture copied only the three built assets to a temporary directory, started a loopback mock API and launched headless Chrome with a fresh profile. DevTools timed out on `Runtime.enable` or `Page.enable` before navigation. Chrome reported GPU process failures. The GPU-disabled and in-process retries did not reach the app. The fixture and temporary profile were cleaned up. No new browser acceptance was recorded. |

Outside the restricted sandbox, run `npm.cmd run build` from the repository root for the standard build. The native-loader command above is the smallest reproduction for the sandbox restriction. Clean dependency installation and Netlify's actual packaging, runtime, rewrites and TLS remain pending.

| Severity | Finding and disposition |
| --- | --- |
| Blocking | No source defect blocked the local candidate after correction. Deployment, a working public URL, a public repository and portal submission still gate delivery. |
| Major | A mismatched HTTP status and `NOTE_NOT_FOUND` could close an uncertain delete as though absence had been confirmed. A definite item 404 could leave the stale card visible when the follow-up list refresh failed. Corrected the classification and the list update. Added targeted regressions. |
| Minor | A delete retry could display a stale title after a successful refresh. Non-editor-field errors could be hidden in the editor. Updated the dialog to identify the refreshed note, made general errors visible and clarified the duplicate-creation consequence after a matching refresh. |
| Minor | Vite's default dotenv lookup and public-directory copy were unnecessary in this workspace. Disabled both so the frontend build uses the reviewed client inputs. The checkpoint now stages an explicit project file set. |
| Optional | Docker, further visual enhancements and a demonstration video were outside the focused audit. |

## Earlier implementation-agent evidence

The implementation agent reported 13 unit/configuration/client tests, seven isolated Express contracts and three synthetic Netlify tests passing. The production build succeeded on an approved retry after esbuild hit a sandbox parent-directory read restriction. A temporary in-memory change of the title limit from 120 to 121 failed its boundary test. That session also reported credential-cleared startup and proxy smoke checks. Its browser fixture stopped with zero writes after browser access failed. The owner results above are the evidence for real PostgreSQL and browser observations.

## Owner verification before the deployment milestone

Use Windows Command Prompt at the repository root. Run the final clean installation in a fresh checkout or equivalent clean copy using Node.js 24. Follow the README for development setup in an owner-controlled workspace.

```cmd
node --version
npm ci
npm test
npm run build
```

Complete the remaining browser checks with sample notes and the browser Network panel. The audit changes affect frontend recovery and build inputs. They require no change to the development schema or isolated suite setup.

- Open the mobile editor near 360 × 800 and on desktop. Check scrolling, reachable actions, long unbroken text, plain-text rendering of HTML-like input, access to complete content and reduced motion.
- Use only the keyboard. Check initial focus in the editor and delete dialog, visible focus, Tab, Shift+Tab, Escape and focus restoration after cancel and successful delete. Cancel a delete by button and Escape and confirm that each sends zero DELETE requests. For an edited draft, check both staying in the editor and discarding it.
- Try a blank title, 121 Unicode code points in the title and 10,001 in content. Include emoji at the boundary. Confirm useful error text, correct field focus and draft preservation.
- Throttle a save and try to submit it twice. Check for one request. Simulate a connection failure during creation. Verify the draft, unconfirmed-write message and refresh gate. After a refresh, compare with the saved list before deciding whether to retry. An identical saved note may have existed before the attempt.
- Open the same sample note in two tabs. In one tab, delete it. In the other, attempt an edit or delete and confirm that the stale card disappears after the server's `NOTE_NOT_FOUND`, even if the ensuing list refresh fails. Keep an edit draft available for explicit conversion to a new note.
- Simulate an unconfirmed delete. A failed refresh should leave the existing list and retry gate intact. If refresh shows an updated title for the selected note, the dialog should show that title before accepting a second confirmation. If the note is absent, the dialog should close without another DELETE.
- For the conventional server check, stop development, run `npm run build` followed by `npm start`, and check the saved sample after a browser reload and application restart. For routing checks use `/api/health`, `/api/notes` and `/api/unknown` directly at `http://127.0.0.1:3000` and through Vite at `http://localhost:5173` during development. Expect 200, 200 and JSON 404 `ROUTE_NOT_FOUND` respectively on a healthy database.

## Isolated PostgreSQL suite

Use a separate test project with no development or production data. Apply [schema.sql](../backend/database/schema.sql) in that project's SQL editor. The role needs CRUD privileges and the ability to rerun the idempotent schema statement. Configure `TEST_DATABASE_URL` for the test endpoint and obtain `TEST_DATABASE_HOST` and `TEST_DATABASE_NAME` independently from the test project's configuration. Keep the development settings configured so the guard can compare endpoints. A known `PRODUCTION_DATABASE_URL` is also recognised by the guard. Keep production credentials in their separate environment.

```cmd
npm run test:integration
```

The suite compares endpoint and database identities, checks `current_database()` and schema metadata before writing, exercises real CRUD and a constraint, and cleans up its randomly marked records. The owner already ran this suite successfully. If SQL, TLS configuration, schema or the integration suite changes later, repeat it on the isolated endpoint and verify the cleanup and development record independently.

## Next Git checkpoint

Review the [acceptance matrix](specification.md#acceptance-criteria) and current tracked and untracked files. Once the intended source is reviewed and the checkpoint authorised, run the following from the repository root. Review the staged filenames and contents before committing. The existing untracked `.vscode/settings.json` is a local Python-terminal preference and is outside this checkpoint.

```cmd
git status --short --untracked-files=all
git diff --check
git check-ignore -v -- .env .env.test .env.production .env.local
git ls-files -ci --exclude-standard
git add -- .env.example README.md docs/specification.md docs/development-log.md docs/verification.md package.json package-lock.json backend frontend shared netlify.toml netlify/functions/api.js
git diff --cached --check
git diff --cached --name-status
git diff --cached --stat
git diff --cached
git commit -m "feat: complete Zixnote release candidate"
git status --short --untracked-files=all
```

`git ls-files -ci --exclude-standard` should produce no output. The staged set should contain the environment example and relevant project changes. Keep real environment files, caches, build output and dependencies local.

## Hosted feasibility

1. After authorisation, create a separate production Neon project with sample data only. Apply the reviewed schema on its direct endpoint. Use a restricted runtime role with access to the notes table and its identity sequence where needed. Configure the production pooled URL with verified TLS as `DATABASE_URL` for Netlify Functions in the production deploy context. Keep the direct setup connection and all development and test settings outside Netlify. [Netlify function environment variables](https://docs.netlify.com/build/functions/environment-variables/)
2. Import the authorised repository and verify the root base and root or unset package directory. Confirm installation from the root npm workspaces with build dependencies available, `npm run build`, publish directory `frontend/dist`, functions directory `netlify/functions`, esbuild and external `express`. Check that Netlify picks up root `netlify.toml` and emits the `api` function with its dependencies. [Netlify monorepo configuration](https://docs.netlify.com/build/configure-builds/monorepos/) · [Express on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/express/) · [Netlify build dependencies](https://docs.netlify.com/build/configure-builds/manage-dependencies/)
3. Verify Node.js 24 in the build log and for the deployed function. If a runtime override is needed, set `AWS_LAMBDA_JS_RUNTIME=nodejs24.x` in the platform settings and redeploy. Verify the region and choose Ohio if available. [Netlify function runtime configuration](https://docs.netlify.com/build/functions/configuration/)
4. On the authorised deploy, check `/api/health`, `/api/notes`, `/api`, an unknown `/api/*` route and `/.netlify/functions/api/health`. Check CRUD, `Location`, empty 204, readiness, reload persistence, JSON error bodies, API `no-store`, `nosniff` and absence of `X-Powered-By`. Inspect the document response for the configured CSP and Referrer-Policy and check the browser console during CRUD. Netlify's static custom headers apply to the published frontend. Express emits the API headers. [Netlify custom headers](https://docs.netlify.com/manage/routing/headers/)
5. Verify applicable plan limits and public-demo protections in the selected site before distributing the live URL. If Netlify is unsuitable, the approved Render fallback uses `npm run build`, `npm start`, `HOST=0.0.0.0`, the platform port and the same production-only database setup. Verify the working public GitHub repository and live URL before authorised portal submission.
