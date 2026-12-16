# Zixnote verification and handover

## Guest workspace release

**Owner-reported production release.** The owner reports completing the production Neon migration, restricted runtime grants, GitHub PR merge, Netlify production deployment, production acceptance and public repository publication.

**Independent public evidence.** An online review retrieved the live homepage, health endpoint, public `main` README and guest-workspace source. The documentation reconciliation confirmed the following public results on 16 December 2026.

| Check | Actual result |
| --- | --- |
| Public GitHub repository | The signed-out repository page showed **Public** and `main`. The public `main` README still described the shared baseline and pending guest deployment at the time of review. [Repository](https://github.com/ZXChia31/zixnote) |
| Merged implementation | `git ls-remote origin HEAD refs/heads/main refs/heads/final-polish` returned `ca21c3d1a92625ffcfaf2cdb08e05ba29650fdb6` for `HEAD` and `main`, and `45f635722835c5df27dd3818c5d24359f225f06b` for `final-polish`. The public GitHub commit records identify PR #1 and show the same tree, `12e3318b4c3c5d825c0f034bfe64abe4860b521d`, for both commits. [Merge commit](https://github.com/ZXChia31/zixnote/commit/ca21c3d1a92625ffcfaf2cdb08e05ba29650fdb6) |
| Netlify homepage | An unauthenticated `Invoke-WebRequest` GET returned HTTP 200. The HTML referenced the same JavaScript and CSS filenames as the owner’s guest build below, `index-B44CCVVR.js` and `index-tG4rq47i.css`. [Live Zixnote](https://zixnote.netlify.app/) |
| API readiness | An unauthenticated `Invoke-WebRequest` GET returned HTTP 200 with `{"status":"ok"}`. Guest readiness checks read access to the required tables and columns. [Live health endpoint](https://zixnote.netlify.app/api/health) · [REST API contract](specification.md#rest-api) |

The exact Netlify deploy SHA, measured production runtime versions, preview results, individual hosted acceptance requests and persistence across a production redeploy remain unverified here. Production migration, grants and hosted acceptance are recorded at the level reported by the owner. Portal submission remains unconfirmed.

Docker is an optional assessment bonus and was intentionally omitted. The release uses the conventional Node.js/Express server and the existing Netlify architecture.

### Final local owner evidence

| Classification and check | Actual result |
| --- | --- |
| Owner execution-verified, `npm run db:init` | Succeeded with “The legacy and guest workspace schemas were initialised and verified.” Independent Neon SQL confirmed `public.notes`, `public.guest_workspaces` and `public.workspace_notes` in `zixnote-dev`. Before browser acceptance, the counts were 1, 0 and 0 respectively. This confirms preservation of the legacy record count. |
| Owner execution-verified, `npm run test:integration` | The corrected test, `real isolated PostgreSQL migration, two guest workspaces and persisted CRUD`, passed. One test, zero failures, cancellations, skips or TODOs. Test duration 34140.3244 ms. Runner duration 35866.9112 ms. Independent Neon SQL after the run found zero rows in all three `zixnote-test` tables. A separate `zixnote-dev` query before browser acceptance still showed one legacy record and zero rows in both guest tables. |
| Owner execution-verified, `npm test` | 19 unit, configuration and frontend client/state tests passed. 15 Express API and Netlify adapter tests passed. Total 34, with zero failures, cancellations, skips or TODOs. The unexpected API error diagnostic came from the intentionally exercised error-classification test, which passed. |
| Owner execution-verified, `npm run build` | Vite 7.3.8 transformed 17 modules in 3.44 seconds. The outputs and sizes are listed below. |
| Owner-reported manual acceptance | The owner completed the local browser procedure covering guest workspace behaviour, note CRUD, persistence, independent browser profiles and interface interaction. The report supplied no individual request captures, screenshots, viewport measurements, numerical accessibility scores or post-browser SQL counts. |

| Build output | Size | Gzip |
| --- | ---: | ---: |
| `dist/assets/zixnote-CB0iQDc2.svg` | 0.47 kB | 0.28 kB |
| `dist/index.html` | 0.47 kB | 0.30 kB |
| `dist/assets/index-tG4rq47i.css` | 10.29 kB | 2.96 kB |
| `dist/assets/index-B44CCVVR.js` | 90.02 kB | 34.39 kB |

The earlier legacy save incident's exact cause and write outcome remain unconfirmed. The development count is aggregate evidence. The guest integration verifies its own marked legacy fixture independently. [Legacy incident history](#local-save-failure)

### Earlier agent release preparation checks

These were agent execution-verified at the earlier checkpoint. The compiled UI and offline API contracts used mocks or synthetic events. The owner evidence above records the subsequent real local acceptance.

| Command or check | Result |
| --- | --- |
| `npm.cmd test` | Exit 0 on Node.js 24.24.0 and npm 11.21.3. All 34 passed (19 unit/client and 15 Express/Netlify). Zero failures, cancellations, skips or TODOs. |
| `npm.cmd run build` | The first attempt hit the Windows sandbox parent-directory read restriction in esbuild. The same command on the approved retry exited 0. Vite 7.3.8 transformed 17 modules in 1.41 seconds. The output included `index.html` at 0.47 kB (0.30 kB gzip), `zixnote-CB0iQDc2.svg` at 0.47 kB (0.28 kB gzip), `index-tG4rq47i.css` at 10.29 kB (2.96 kB gzip) and `index-B44CCVVR.js` at 90.02 kB (34.39 kB gzip). All referenced assets were present. The asset scan found no PostgreSQL URL or targeted server-only database settings. |
| `npm.cmd start` | Credential-free smoke in an isolated copy. The homepage and three assets returned 200 and matched the generated files. Health and allowed-origin bootstrap returned 503 `SERVICE_UNAVAILABLE`, anonymous notes returned 401 `WORKSPACE_REQUIRED` and the unknown API path returned 404 `ROUTE_NOT_FOUND`. The API responses used `no-store` and issued no cookie. Windows denied the harness's automatic process cleanup. A separately verified stop released the test listener, and the temporary copy was removed. |
| `node tmp/azure-atelier/guest-dom.mjs` | Exit 0. Three mock-backed compiled Vue checks passed with in-memory storage and simulated browser cookies and dialogs. |
| `node --check backend/tests/notes.integration.test.js` | Exit 0. Syntax check before the owner ran the corrected suite. |
| Git and source scan | `git diff --check` emitted no whitespace errors. The package manifests and root lockfile matched both the starting working tree and `HEAD`. The two removed root files were untracked. Remaining Docker references describe historical evidence or the deliberate omission. The generated output and private `.env` path are ignored, and only the example environment file is tracked. |

### Earlier guest milestone evidence

The results below predate the final owner execution and browser report.

| Check | Actual result |
| --- | --- |
| `npm.cmd test` | Agent execution-verified. All 34 passed, with 19 configuration and client tests and 15 Express and Netlify adapter tests. Zero failures, cancellations, skips and TODOs. The original 26 behaviours were retained and fixtures were scoped to a guest. |
| Express isolation fixtures | Mock-backed. Two independent guest sessions, single hashed-credential issuance, reuse, expiry, invalid cookies, exact origin checks, anonymous health, request validation, no-store and stale-context rejection were verified. Workspace B could neither list nor retrieve, change or delete workspace A’s note. Its item failures matched missing-note 404s. |
| Netlify adapter simulation | Agent execution-verified and mock-backed. The first cookie test found that `serverless-http` left a single Express cookie in scalar headers. The adapter places it in v1 `multiValueHeaders` or v2 `cookies`, retaining the comma in `Expires`. Both synthetic event formats passed issuance, reuse, Secure attributes, allowed-preview origin and no-store tests. |
| `npm.cmd run build` | Agent execution-verified outside the known Windows esbuild sandbox restriction. Vite 7.3.8 built 17 modules in 3.92 seconds. CSS 10.29 kB (2.96 kB gzip), JavaScript 90.02 kB (34.39 kB gzip), HTML 0.47 kB and SVG 0.47 kB. The preceding V2 sizes were 10.41/2.99 kB CSS and 87.14/33.56 kB JavaScript. The dependency manifests and lockfile match the baseline. |
| `node tmp/azure-atelier/guest-dom.mjs` | Mock-backed. Three checks passed on the compiled Vue app using a simulated cookie jar and dialog lifecycle and an in-memory storage fixture behind Express. CRUD was blocked until initialisation. A changed cookie could not redirect a draft and explicit conversion and a new Save were required. Missing credentials preserved the draft and same-workspace reconnection did not resubmit it. |
| Rendered browser | A bounded agent attempt to open the loopback guest preview returned “The browser access host is unavailable.” The owner later reported local manual acceptance. |
| Isolated Windows Express | The candidate’s conventional server ran with the scoped runtime install and without database settings. The homepage and all three referenced assets returned 200. Readiness and allowed-origin bootstrap returned structured 503, while unauthenticated notes returned 401. The temporary process was terminated. This was a Windows runtime check. |
| Real PostgreSQL | `node --check backend/tests/notes.integration.test.js` passed. The corrected real execution is recorded in the final owner evidence above. |
| Git and public-release scope | Tracked and new-file whitespace checks passed. The staging scope at that milestone covered 30 candidate files. `HEAD`, local `main` and the local `origin/main` ref then resolved to `9e58899`. The targeted credential scan passed on candidate files and all four build files. The previous history check covers the same two commits. Only `.env.example` was tracked among environment files, and the original 23 acceptance rows plus seven internal guest gates were present. |

### Owner migration and grants

Use this owner-controlled procedure for an approved migration of `zixnote-prod` after a successful Deploy Preview. The development migration result and the owner's production release report are recorded above.

1. Privately verify the approved `zixnote-prod` project, branch, database and backup or restore point. Confirm the approved pooled `DATABASE_URL` for `zixnote_app` and direct `DATABASE_URL_DIRECT` for the separate schema owner point to the same branch endpoint, database and port. Use verified TLS (`sslmode=verify-full`) with `channel_binding=prefer` where approved. In the approved direct SQL session, verify `SELECT current_database(), current_user;` and save the ordered legacy rows privately before migration.

```sql
SELECT id, title, content, created_at, updated_at FROM public.notes ORDER BY id;
```

2. From a clean candidate copy without a repository-root `.env`, use a fresh Windows CMD and the existing private migration file outside the repository. The file must contain both approved production URLs. Clear any inherited values for those two keys before invoking Node.js 24, so the file supplies both values. The schema command compares the configured targets and connects via the direct URL. It applies and verifies the legacy and guest schemas in one transaction and rolls back on failure.

```cmd
set "DATABASE_URL="
set "DATABASE_URL_DIRECT="
set "ZIXNOTE_MIGRATION_ENV=%USERPROFILE%\zixnote-prod-migration.env"
node --env-file="%ZIXNOTE_MIGRATION_ENV%" backend/database/init.js
```

3. Require exit 0 and “The legacy and guest workspace schemas were initialised and verified.” Independently verify the target and all three tables with the read-only queries below. Compare the columns, constraints and index to the schema files. Repeat the legacy snapshot and compare the full ordered values privately, with any concurrent legacy writes accounted for. Resolve any discrepancy before promotion and record only the preservation result. [Legacy schema](../backend/database/schema.sql) · [Guest schema](../backend/database/guest-schema.sql) · [PostgreSQL column metadata](https://www.postgresql.org/docs/18/infoschema-columns.html)

```sql
SELECT current_database();
SELECT table_name, column_name, data_type, is_nullable, column_default, identity_generation
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name IN ('guest_workspaces', 'workspace_notes', 'notes')
ORDER BY table_name, ordinal_position;

SELECT conrelid::regclass AS table_name, conname, convalidated, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid IN ('public.guest_workspaces'::regclass, 'public.workspace_notes'::regclass, 'public.notes'::regclass)
ORDER BY table_name, conname;

SELECT indexdef FROM pg_indexes
WHERE schemaname = 'public' AND tablename = 'workspace_notes'
  AND indexname = 'workspace_notes_workspace_updated_id_idx';
```

4. Check effective privileges below first. If grants are missing, apply only the needed grants from this block in the schema-owner session under the corresponding approval. Keep existing `public.notes` grants for rollback. For preview provisioning, use the approved preview role in the separate database.

```sql
BEGIN;
GRANT USAGE ON SCHEMA public TO zixnote_app;
GRANT SELECT (id, token_hash, expires_at), INSERT (id, token_hash, expires_at)
  ON public.guest_workspaces TO zixnote_app;
GRANT SELECT, DELETE ON public.workspace_notes TO zixnote_app;
GRANT INSERT (workspace_id, title, content), UPDATE (title, content, updated_at)
  ON public.workspace_notes TO zixnote_app;
COMMIT;
```

Lookup reads guest `id`, `token_hash` and `expires_at`. Bootstrap inserts those columns and returns `id` and `expires_at`. Readiness reads all six note columns, and note queries use those fields for output, sorting or ownership predicates. Inserts supply `workspace_id`, `title` and `content`. Updates set `title`, `content` and `updated_at`. Deletion uses note ID and workspace and returns the deleted ID. PostgreSQL 18 generates the identity implicitly, so the application needs no sequence grant. [Guest SQL](../backend/src/guestSessions.js) · [Notes SQL](../backend/src/routes/notes.js) · [PostgreSQL GRANT](https://www.postgresql.org/docs/18/sql-grant.html) · [PostgreSQL 18 identity execution](https://raw.githubusercontent.com/postgres/postgres/REL_18_STABLE/src/backend/executor/execExprInterp.c)

5. Verify effective privileges again, including inherited grants. Every result below should be `true`. Also verify that `zixnote_app` lacks administrative role memberships and ownership of the schema and both guest tables. Readiness checks read access. The authorised hosted CRUD check verifies writes through the actual runtime role. [PostgreSQL privilege inquiry functions](https://www.postgresql.org/docs/18/functions-info.html#FUNCTIONS-INFO-ACCESS-TABLE)

```sql
SELECT has_schema_privilege('zixnote_app', 'public', 'USAGE') AS schema_usage,
       (SELECT bool_and(has_column_privilege('zixnote_app', 'public.guest_workspaces', c, 'SELECT')
                    AND has_column_privilege('zixnote_app', 'public.guest_workspaces', c, 'INSERT'))
          FROM unnest(ARRAY['id','token_hash','expires_at']) AS cols(c)) AS guest_read_create,
       has_table_privilege('zixnote_app', 'public.workspace_notes', 'SELECT') AS note_read,
       (SELECT bool_and(has_column_privilege('zixnote_app', 'public.workspace_notes', c, 'INSERT'))
          FROM unnest(ARRAY['workspace_id','title','content']) AS cols(c)) AS note_create,
       (SELECT bool_and(has_column_privilege('zixnote_app', 'public.workspace_notes', c, 'UPDATE'))
          FROM unnest(ARRAY['title','content','updated_at']) AS cols(c)) AS note_update,
       has_table_privilege('zixnote_app', 'public.workspace_notes', 'DELETE') AS note_delete,
       NOT has_column_privilege('zixnote_app', 'public.guest_workspaces', 'created_at', 'SELECT, INSERT') AS workspace_created_at_private,
       NOT has_any_column_privilege('zixnote_app', 'public.guest_workspaces', 'UPDATE') AS no_workspace_update,
       NOT has_table_privilege('zixnote_app', 'public.guest_workspaces', 'DELETE, TRUNCATE') AS no_workspace_removal,
       NOT EXISTS (SELECT 1 FROM unnest(ARRAY['id','created_at','updated_at']) AS cols(c)
                    WHERE has_column_privilege('zixnote_app', 'public.workspace_notes', c, 'INSERT')) AS no_extra_note_insert,
       NOT EXISTS (SELECT 1 FROM unnest(ARRAY['id','workspace_id','created_at']) AS cols(c)
                    WHERE has_column_privilege('zixnote_app', 'public.workspace_notes', c, 'UPDATE')) AS no_extra_note_update,
       NOT has_table_privilege('zixnote_app', 'public.workspace_notes', 'TRUNCATE') AS no_note_truncate,
       NOT has_table_privilege('zixnote_app', 'public.workspace_notes', 'TRIGGER, MAINTAIN')
         AND NOT has_table_privilege('zixnote_app', 'public.guest_workspaces', 'TRIGGER, MAINTAIN') AS no_guest_table_admin,
       NOT has_any_column_privilege('zixnote_app', 'public.workspace_notes', 'REFERENCES')
         AND NOT has_any_column_privilege('zixnote_app', 'public.guest_workspaces', 'REFERENCES') AS no_guest_references,
       NOT has_sequence_privilege('zixnote_app', pg_get_serial_sequence('public.workspace_notes', 'id'),
                                  'USAGE, SELECT, UPDATE') AS no_note_sequence_access,
       NOT has_schema_privilege('zixnote_app', 'public', 'CREATE') AS no_schema_create;
```

If readiness is healthy but a write fails, record the HTTP status and structured error code and inspect any sanitised Express or development database diagnostic privately. Check which query failed, the grant checks, acquisition versus query timeout and the effective configuration before any adjustment. Health is a read access check. Runtime TLS and channel binding settings remain unchanged.

### Isolated PostgreSQL integration

**Original owner run.** The isolated database rejected deletion of a workspace with notes and identified `workspace_notes_workspace_id_fkey`. The assertion expected `23503`. PostgreSQL 18 reports `RESTRICT` foreign-key violations as `23001` (`restrict_violation`). The test now requires `{ code: '23001', constraint: 'workspace_notes_workspace_id_fkey' }` on PostgreSQL 18, then reads both notes with the original guest session to verify that the workspace and notes survived. [PostgreSQL 18 release notes](https://www.postgresql.org/docs/18/release-18.html) · [SQLSTATE definitions](https://www.postgresql.org/docs/18/errcodes-appendix.html)

The original assertion failed after test target verification, with the test pool still open. The rejected delete was a standalone statement. The failure path runs the existing cleanup in child-before-parent order, scoped to each recorded workspace UUID and hash, then removes the uniquely marked legacy row and closes the pool. Independent cleanup counts belong to the corrected run.

**Agent execution-verified and mock-backed correction checks.** `node --check backend/tests/notes.integration.test.js` and `git diff --check` exited 0. A credential-independent mock check exercised the original mismatch, the corrected response, the wrong SQLSTATE, the wrong constraint and an unexpectedly successful deletion. It verified the targeted cleanup order in each case.

**Corrected owner execution.** The integration test passed and independent SQL confirmed empty test tables after cleanup. [Final local owner evidence](#final-local-owner-evidence)

Use the procedure below to reproduce the suite on an isolated test target when needed.

1. Use the separate `zixnote-test` project and its isolated database with no development or production records. In the test SQL editor, verify `current_database()` and privately confirm the endpoint against the project settings. If the database is empty, apply [schema.sql](../backend/database/schema.sql) there to establish the legacy table. Use a schema-capable test role and verified TLS. The suite applies the guest migration itself.
2. Configure `TEST_DATABASE_URL` privately and set `TEST_DATABASE_HOST` and `TEST_DATABASE_NAME` independently from the test project settings. Keep the verified development URLs available to the guard and compare the test endpoint privately against production. The guard rejects endpoints shared with development or an already configured `PRODUCTION_DATABASE_URL`, normalising Neon pooled and direct hostnames. The suite separately verifies the live database name and legacy schema before writing.
3. Run the integration suite from the repository root.

```cmd
npm run test:integration
```

4. Expect a successful run covering two guests, CRUD, foreign GET/PUT/DELETE rejection, legacy-row preservation and persistence through a fresh app and pool. The suite cleans up by test-created guest UUID and hash and by unique legacy marker. Independently check counts in `public.guest_workspaces`, `public.workspace_notes` and `public.notes` on the test database. An initially empty test database should have zero rows in all three tables after the run. If counts differ from the pre-run test state, investigate the leftover fixtures before retrying. [Integration test source](../backend/tests/notes.integration.test.js)

### Integrated owner acceptance

The owner reports completing this local manual procedure. The steps describe how to reproduce the acceptance checks. Detailed results for individual steps were not supplied. [Final local owner evidence](#final-local-owner-evidence)

1. Complete development migration and the isolated integration suite above. Stop any running local Zixnote development process with Ctrl+C. Use the existing root `.env` with the approved development pooled `DATABASE_URL`, `HOST=127.0.0.1`, `PORT=3000` and `ZIXNOTE_GUEST_MODE=loopback`. Use the default origins or include `http://127.0.0.1:3000` in the exact loopback allowlist. From the repository root, run the conventional server with the production build. [Local setup](../README.md#local-setup)

```cmd
npm run build
npm start
```

2. Confirm `GET http://127.0.0.1:3000/api/health` returns 200 with `{"status":"ok"}`. Open `http://127.0.0.1:3000/` in independent browser profiles A and B. From the Network panel confirm one successful bootstrap per load, different returned contexts across profiles, and reuse on reload. Check the `zixnote-guest-local` cookie is host-only with `HttpOnly`, `SameSite=Strict`, `Path=/` and an expiry. Record attributes without copying cookie values.
3. In A, create a uniquely marked sample note with multiline Unicode content. Capture its ID from the create response. In B, verify the list omits A's note. Use B's same-origin browser session to request `GET /api/notes/<sample-id>` with B's own context and cookie. Expect 404 `NOTE_NOT_FOUND`. The integration suite covers corresponding PUT and DELETE rejections. In A, edit the note, cancel deletion and verify it remains and that Cancel sent zero DELETE requests. [Making a protected read](#requests-to-protected-note-endpoints)
4. Stop the Express process with Ctrl+C and restart with `npm start` using the same development settings. After readiness returns 200, reload both profiles with their original cookies. Verify A's edited note persists, including a read-only check by ID and marker in `public.workspace_notes`, and B remains isolated. Complete the desktop, mobile, keyboard, zoom and recovery checks. [Owner browser and persistence checks](#owner-browser-and-persistence-checks)
5. In a disposable third profile, type a sample draft and remove that profile's `zixnote-guest-local` cookie. Attempt Save once and verify the draft survives the session rejection. Select **Open guest workspace** and confirm it opens a different workspace. Select **Use draft for a new note** and verify a separate Save is required. If you save, mark and clean up that sample only.
6. In A, confirm deletion of the specific marked acceptance note. Verify it is absent from the browser and PostgreSQL. Compare the other notes to the pre-check state and confirm their content and timestamps stayed the same. Stop the local Express process with Ctrl+C.

### Requests to protected note endpoints

For collection checks, open Zixnote on the origin being tested and inspect the app's `GET /api/notes` in DevTools Network. For a manual read, use the same browser profile and Zixnote tab. Read the nonsecret `context` from that tab's successful `POST /api/workspace` JSON response and run the following in the tab's DevTools Console. For an item check, replace `/api/notes` with `/api/notes/<sample-id>` using the acceptance note's numeric ID.

```js
const response = await fetch('/api/notes', {
  credentials: 'same-origin',
  headers: { 'X-Zixnote-Workspace-Context': '<context from this tab>' },
})
console.log(response.status)
```

The browser sends the guest cookie automatically. Inspect the response in Network for the expected JSON or error code. An address-bar navigation omits the workspace context header. Use direct navigation for public readiness checks.

### Deployment configuration

| Setting | Netlify Production | Netlify Deploy Previews | Conventional local Express |
| --- | --- | --- | --- |
| `DATABASE_URL` | Production context. Approved pooled `zixnote-prod` URL for `zixnote_app`. | Deploy Previews context. Approved separate non-production pooled runtime URL with the guest schema and grants. | Approved development pooled runtime URL. |
| `ZIXNOTE_GUEST_MODE` | Leave unset. The adapter selects `https` directly. | Leave unset. The adapter selects `https` directly. | `loopback` by default. `https` is the exact value for a conventional server behind HTTPS termination. |
| `ZIXNOTE_GUEST_ORIGINS` | `https://zixnote.netlify.app` is the exact value and the fallback when unset. | Set the exact approved HTTPS origin of the actual preview. | Unset for the default loopback allowlist, or set comma-separated exact origins. Required for `https` mode. |
| `HOST` and `PORT` | Unused by the adapter. | Unused by the adapter. | Defaults `127.0.0.1` and `3000`. Vite uses strict port 5173 and proxies to `127.0.0.1:3000`. |
| `DATABASE_URL_DIRECT` and `TEST_DATABASE_*` | Keep outside Netlify. | Keep outside Netlify. | Use the direct URL for schema setup only. Use test settings only for the isolated integration suite. |
| Node.js | `NODE_VERSION=24` in `netlify.toml`. The optional Netlify runtime override `AWS_LAMBDA_JS_RUNTIME=nodejs24.x` remains suitable. | Same build version and optional runtime override. | Use Node.js 24 LTS. |

Set runtime values in Netlify's environment settings under the corresponding deploy context. Use the Functions scope on plans that offer scope selection. The default all-scopes setting includes Functions on other plans. Keep the production URL out of shared, preview and branch values, and keep `zixnote-test` reserved for integration. [Netlify Functions environment variables](https://docs.netlify.com/build/functions/environment-variables/) · [Netlify deploy contexts](https://docs.netlify.com/build/environment-variables/overview/)

Copy the actual preview URL's origin (scheme and host plus any non-default port) into the Deploy Previews value of `ZIXNOTE_GUEST_ORIGINS`. Use the canonical HTTPS origin without a path, trailing slash, query or fragment. The allowlist uses exact strings and accepts comma-separated origins if more than one preview is explicitly approved. Leave the production value unset for the built-in default or set it explicitly to the value above. An empty string is invalid. Redeploy the approved context after changing its settings. [Deploy Preview URLs](https://docs.netlify.com/deploy/deploy-types/deploy-previews/#deploy-preview-urls)

Use the production-scoped pooled `DATABASE_URL` with the repository's build, publish directory, bundler, headers and API redirects. Retain `AWS_LAMBDA_JS_RUNTIME=nodejs24.x` if configured. If an override is needed, set it in Netlify's environment settings and verify Node.js 24 in the deployed function separately from the build log. [Netlify function runtime configuration](https://docs.netlify.com/build/functions/configuration/#nodejs-version-for-runtime) · [AWS Lambda supported runtimes](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html)

### Guest release and rollback

Use these steps for future approved deployments. See the release evidence above for the completed guest release.

1. After preview approval, configure the approved non-production database and actual preview origin as above. Confirm the preview targets the intended commit and check Node.js 24, homepage, API routing and readiness. [Deployment configuration](#deployment-configuration) · [Hosted release checklist](#hosted-release-checklist)
2. Over HTTPS, run two-profile CRUD, isolation and draft recovery with marked sample notes. Check actual response and browser storage attributes for `__Host-zixnote-guest`, `Secure`, `HttpOnly`, `SameSite=Strict`, `Path=/`, expiry and absence of `Domain`. Verify reload reuses the session, B receives the same item 404 for A's note as for a missing note, an unapproved origin receives 403 before mutation, and API responses are `no-store`. Clean up the marked samples and record sanitised evidence. [Making a protected read](#requests-to-protected-note-endpoints)
3. After preview acceptance and production migration approval, use the separate approved direct schema-owner connection to apply the additive migration and verify legacy rows and effective `zixnote_app` privileges. [Owner migration and grants](#owner-migration-and-grants)

4. After deployment approval and the production schema check, promote the accepted candidate. Verify the deployed SHA, Node.js runtime, homepage, readiness, session establishment, HTTPS cookie attributes, CRUD and two-profile isolation. Check a marked sample across an approved deployment transition for persistence, remove only that sample and confirm other records are intact. [Hosted release checklist](#hosted-release-checklist)
5. Review any new GitHub Actions logs and artefacts privately before publication. Recheck signed-out access to the public GitHub repository and the working production URL before authorised portal submission.

### Public repository staging history

**Agent execution-verified.** `git --no-optional-locks status --porcelain=v1 --untracked-files=all` and `git diff --cached --name-status` showed 24 modified tracked paths, four candidate additions and an empty index diff. The only other untracked path was `.vscode/settings.json`. `git diff --check` and `git diff --no-index --check -- NUL <path>` for each candidate addition produced no whitespace diagnostics. `git check-ignore` confirmed the private environment, generated output and fixture exclusions, and `git ls-files` identified `.env.example` as the only tracked environment file.

A targeted filename and content scan covered the 28 candidate files and 59 historical file versions in the two commits reachable from local refs. Matches resolved to empty sample settings and synthetic fixtures. Both commits use GitHub no-reply author and committer addresses. The scan covered local data. Review of remote GitHub Actions logs and artefacts was outside that checkpoint.

The 28-path Windows CMD staging command below records the pre-merge handover. That scope excluded `.vscode/settings.json`, real environment files, credentials, private candidate information, personal reference assets, temporary verification fixtures and generated build output.

```cmd
git add -- .env.example README.md ^
  backend/database/guest-schema.sql backend/database/init.js backend/database/schema.js ^
  backend/src/app.js backend/src/guestSessions.js backend/src/middleware/json.js ^
  backend/src/routes/notes.js backend/src/server.js ^
  backend/tests/api.test.js backend/tests/netlify.test.js backend/tests/notes.integration.test.js backend/tests/validation.test.js ^
  docs/development-log.md docs/specification.md docs/verification.md ^
  frontend/index.html frontend/src/App.vue frontend/src/assets/styles.css frontend/src/assets/zixnote.svg ^
  frontend/src/components/ConfirmDialog.vue frontend/src/components/NoteCard.vue frontend/src/components/NoteEditor.vue ^
  frontend/src/composables/useNotes.js frontend/src/services/notesApi.js frontend/tests/notesApi.test.js netlify/functions/api.js
git diff --cached --check
git diff --cached --name-status
```

### Rollback boundary

For an approved rollback, select a previously verified compatible guest deploy in Netlify where available, choose **Publish deploy** and verify its homepage and API readiness. The historical `9e58899` fallback uses the shared `public.notes` collection, so consider that visibility when authorising a rollback to it. Leave the guest schema and grants in place. Guest rows stay in `public.guest_workspaces` and `public.workspace_notes` and become accessible again through a compatible guest deploy with the original browser cookie and database. [Netlify rollback](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/#rollbacks)

### Guest Docker investigation history

At the earlier guest milestone, `docker --version` and `docker version` were unavailable. An approved retry found no CLI on PATH or at the standard Windows machine and per-user locations. The owner reported installing Docker Desktop. Source review covered the then-existing Dockerfile and deny-all context, which admitted the two guest runtime modules and excluded migration files and private configuration. The isolated `tmp/azure-atelier/docker-guest` context contained 27 byte-compared inputs. Linux Engine status, image build and size, container startup, runtime UID, HTTP smoke and graceful Linux exit were unverified. This records the investigation before the optional bonus was dropped.

## Azure Atelier V2 candidate evidence

At the V2 checkpoint the integrated candidate had a **conditional pass**. Work started on `final-polish` at `9e58899e93c83f81549d802c38c31d3b001133b8` with V1 already in the working tree. At that checkpoint, the reported real development write, rendered V2 review and signed-out GitHub access remained open.

### Local save failure

**Owner-reported, V1.** An existing note appeared at `http://127.0.0.1:3000/`. A later create showed the storage-unavailable and unconfirmed-write messages, kept the draft and replaced Save with Refresh saved notes. The response status and code, server diagnostic, active database target and final write outcome were unavailable for this review. The visible note does not identify the active database.

**Source-reviewed.** The form validates the draft and sends same-origin `POST /api/notes`. Express validates it again and issues a parameterised `INSERT … RETURNING` through the Node PostgreSQL pool. Missing or invalid runtime configuration leaves the server without a pool. Recognised authentication, privilege, schema, connectivity, TLS, resource, pool-acquisition and query failures can produce the same sanitised HTTP 503 `SERVICE_UNAVAILABLE` response. The existing classification can also cover transient compute startup if it surfaces as a recognised timeout or unavailable connection. Express can reject invalid input before writing. A client request timeout has its own message, `The request took too long.` A transport failure uses a connection message. The reported storage text matches the backend response message, and the editor adds the uncertain-outcome guidance. Neither the text nor a currently healthy GET proves whether the earlier transaction committed. Local Express uses its configured PostgreSQL target independently of Netlify. [HTTP 503 semantics](https://www.rfc-editor.org/rfc/rfc9110.html#name-503-service-unavailable) · [PostgreSQL 18 error codes](https://www.postgresql.org/docs/18/errcodes-appendix.html) · [node-postgres pool](https://node-postgres.com/apis/pool)

**Agent execution-verified, injected storage.** An inline Node assertion via `node --input-type=module -` passed the same multilingual, literal-text draft through `createNotesApi`, Supertest and `createApp`. GET health and the collection returned 200 in each case. The healthy injected store returned POST 201 with exact content. Injecting either `42501` insufficient privilege or `Query read timeout` on INSERT yielded the same redacted POST 503 and uncertain state. Each scenario sent one INSERT attempt. The fixture demonstrates that successful reads and the reported write error can coexist, and isolates the missing evidence to the real local request and storage path. No implementation defect or actual database cause was established, so backend and retry logic stayed intact.

#### V2 diagnostic handover

This historical procedure applied to the V2 pre-guest server. The earlier legacy write's exact cause and outcome remain unconfirmed. A future investigation can compare any retained request evidence with a private read-only lookup in `public.notes` on the verified development target.

1. In the open browser’s Network panel, inspect the existing `POST /api/notes` if it is still available. Record only the HTTP status and JSON `error.code`. Record any sanitised Express diagnostic at that time, or record that none appeared. Recognised query failures can be redacted without a server log. Do not repeat the POST just to regenerate evidence.
2. Privately verify that the running server’s effective `DATABASE_URL` points to `zixnote-dev`, including any shell setting that takes precedence over the local file. If it might use production, stop the owner-controlled local server and confirm the target before continuing. Keep the URL private.
3. With the target confirmed, select **Refresh saved notes** in the existing editor and check the refreshed collection for the attempted note, including its content and update time. Share only whether it was found. The collection supports duplicate titles. Keep the draft if refresh fails or attribution remains uncertain.
4. From Windows CMD, record current status codes without printing response bodies. If both reads are healthy and the original POST was 503, check the development role’s write privileges and the database or server diagnostic at that timestamp before changing anything. If reads fail too, investigate endpoint, authentication, availability or connection acquisition using the private development configuration.

```cmd
curl.exe -sS --max-time 10 -o NUL -w "Health %{http_code}\n" http://127.0.0.1:3000/api/health
curl.exe -sS --max-time 10 -o NUL -w "Notes %{http_code}\n" http://127.0.0.1:3000/api/notes
```

After the original outcome is reconciled and the development target is confirmed, perform one meaningful CRUD lifecycle with a uniquely named sample and clean up that record. Keep real notes and connection details outside the handover.

### V2 execution and visual review

| Check | Actual result |
| --- | --- |
| `npm.cmd test` | Agent execution-verified. 16 unit/client tests and 10 API/adapter tests passed. Zero failures, cancellations, skips or TODOs. The existing 26 tests were retained. |
| `npm.cmd run build` | Agent execution-verified. The standard build ran outside the known esbuild sandbox restriction. Vite 7.3.8 transformed 17 modules in 2.18 seconds. HTML was 0.47 kB and the original favicon SVG was 0.47 kB. |
| `node tmp/azure-atelier/dom.mjs` | Mock-backed. Nine compiled-UI scenarios passed against the loopback fixture. The dialog lifecycle was simulated. |
| Native browser | One attempt to open the isolated V2 fixture through the browser tool failed with “The browser access host is unavailable.” The fixture served HTTP 200 for HTML, all three assets and the mocked collection. Screenshots, layout, zoom, native focus and browser CSP enforcement were open at that checkpoint. |
| Contrast | Twelve V2 token pairs passed. The lower estimate for the note count over the blue texture was 4.80:1. Muted intro copy on the tinted endpoint measured 5.32:1. The control edge on tint measured 3.33:1 and focus on the darkest canvas estimate 5.92:1. These are calculated pairs. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) |
| Git scope and public-release safety | Tracked and new-file whitespace checks passed. The scope remained 13 candidate paths and all 23 criteria. A filename and targeted content scan of 59 historical file versions from `a6588ed` and `9e58899`, the 13 candidate files and four generated files found no relevant credential or private-reference patterns after excluding verified placeholders. Only `.env.example` was tracked among environment files. The scan covered local history and artefacts. The owner’s signed-out check and review of remote Actions history were open at that checkpoint. |

| Asset | Original baseline | V1 | V2 | V2 change from V1 |
| --- | ---: | ---: | ---: | ---: |
| CSS | 4.50 / 1.67 kB gzip | 8.68 / 2.52 kB gzip | 10.41 / 2.99 kB gzip | +1.73 / +0.47 kB gzip |
| JavaScript | 84.90 / 32.86 kB gzip | 86.73 / 33.41 kB gzip | 87.14 / 33.56 kB gzip | +0.41 / +0.15 kB gzip |

The measured increase covers the editorial intro, adaptive cards, editor shell and CSS-only grain. The logo, dependency manifests, lockfile, Netlify routing and backend match the prior design’s versions.

| Internal rubric | Weight | V2 source or execution evidence and open review |
| --- | ---: | --- |
| Originality and brand coherence | 20 | Existing mark and compact header frame an editorial notebook introduction. Check whether the treatment feels consistent in the rendered empty and populated states. |
| Typography, hierarchy and composition | 20 | Serif heading and compact warning sit with visible actions. Verify first-screen access to the first note on mobile and desktop. |
| Colour, texture, depth and surface quality | 15 | CSS grain is confined to the canvas, and the intro and paper use opaque backgrounds. Check actual texture visibility and focus outlines. |
| Responsive composition and content handling | 15 | Fit-based columns collapse for smaller collections, the single paper is capped at 58 rem, and body text is capped at 64 ch. Check 0/1/2/3+ notes, long content and 320 px reflow. |
| Interaction usability and accessibility | 20 | Recovery messages are grouped above the fields, and the footer sits outside the field scroller at ordinary heights. The short-height layout scrolls the whole panel. Verify native focus, tab order and action visibility at 200%. [WAI modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |
| Performance-conscious implementation | 10 | CSS uses no additional assets. Production compilation, asset requests and mock-backed interactions passed. Runtime performance was not benchmarked. |

Rendered scores are unassessed. The owner’s V1 observations informed the design. No sample screenshot was captured during V2 verification.

### V2 Docker investigation history

`docker --version` and `docker version` both returned `CommandNotFoundException`. The Docker Desktop executable was absent at its standard Windows path. The official `node:24.24.0-bookworm-slim` tag was listed. Source review verified the scoped `npm ci` stages, the relative workspace link, the non-root runtime, loopback-ready port mapping, and the existing signal handler. The 25 explicitly reviewed inputs were copied from the actual working tree to `tmp/azure-atelier/docker-v2` and byte-compared. The isolated Windows run reused the prior backend-only install and confirmed current HTML and three assets at HTTP 200 and `/api/health` at HTTP 503 `SERVICE_UNAVAILABLE`. It terminated its own Windows process. Image build, Linux startup, runtime UID, Linux readiness and exit status remain untested. [Docker official Node image tags](https://hub.docker.com/_/node/?tab=tags)

## Azure Atelier V1 verification

This candidate started on `final-polish` at `9e58899e93c83f81549d802c38c31d3b001133b8`. Local `main` and the local `origin/main` tracking ref resolved to that same SHA. The baseline contains 40 tracked files. The untracked `.vscode/settings.json` is an existing local editor preference outside this checkpoint.

The Azure Atelier design uses a navy-to-blue header with one contour accent, a local folded-page mark, Georgia headings, system UI copy and opaque note surfaces on a cool canvas. The workspace keeps its shared-demo notice, count and actions near the collection. The grid uses one, two or three columns at the space available. The editor exposes required fields with the existing Unicode-aware validation. Native dialogs and the existing interaction handlers still govern draft retention, recovery, explicit deletion and focus restoration. An empty-collection action now opens the same editor as the header button, and the note disclosure label reflects whether the full text is open.

### Candidate execution

| Command or check | Result |
| --- | --- |
| `node -v`, `npm.cmd -v`, `npm.cmd test` | Agent execution-verified using Node.js v24.24.0 and npm 11.21.3. Sixteen unit, configuration, frontend client and state tests, seven injected Express API tests, and three synthetic Netlify tests passed. Zero failures, cancellations and skips. |
| `npm.cmd run build` | The baseline sandbox attempt exited 1 because esbuild could not read a parent directory while loading the config. `npm.cmd run build --workspace zixnote-frontend -- --configLoader native --outDir ../tmp/azure-atelier/baseline` built the isolated baseline in 1.37 seconds. The standard command succeeded for the candidate outside that sandbox restriction with unchanged Vite and Netlify configuration. The final rebuild after adjusting pending-state legibility transformed 17 modules with Vite 7.3.8 in 2.01 seconds. |
| Palette contrast assertion | Calculated 20 foreground and background pairs from the CSS tokens with the WCAG relative-luminance formula. The tested normal text pairs ranged from 5.32:1 to 15.41:1. Control boundaries ranged from 3.33:1 to 3.79:1 against the tested surrounding surfaces. The focus blue measured 6.55:1 on the tinted surface, 6.82:1 on the canvas and 7.47:1 on white. The least favourable header gradient endpoint for white text was 11.85:1. These are token-pair checks. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) |
| Browser verification | The interactive browser host was unavailable. The isolated Chrome run timed out waiting for the DevTools port. The Edge fallback timed out before navigation and reported Windows token and local-app-data path errors. The loopback mock homepage returned HTTP 200 by HTTP probe. Rendered screenshots, viewport checks, browser keyboard tests, native focus, 200% zoom, reduced-motion emulation and browser CSP verification were open at that checkpoint. |
| `node tmp/azure-atelier/dom.mjs` | Mock-backed. Nine compiled-UI scenarios passed in a temporary jsdom environment against the loopback HTTP fixture. The harness simulated the dialog open/close lifecycle and checked application focus calls. It did not measure native modality, CSS layout, screen-reader behaviour or browser CSP enforcement. |
| `docker.exe version` | The CLI was unavailable on PATH and at the standard Docker Desktop executable path. Daemon, Linux image build, container startup, runtime UID, signal handling and container CRUD remain untested. Docker Desktop and WSL were left alone. |
| `npm ci --omit=dev --workspace zixnote-backend --include-workspace-root=false` | Agent execution-verified against the same root lockfile in a manifests-only, credential-free Windows copy using the public npm registry and empty npm configuration files. The offline attempt hit a missing cached `xtend` tarball. The registry retry installed 80 packages. `express`, `pg` and the backend workspace link resolved. Vue, Vite, Supertest and `serverless-http` were absent from the installed top-level modules. This verifies dependency selection on Windows. |
| Conventional Express smoke | Ran `node backend/src/server.js` in the isolated copy with the scoped install, generated assets and only the necessary process settings. HTTP 200 for the homepage and all three assets, plus readiness HTTP 503 `SERVICE_UNAVAILABLE` with `Cache-Control: no-store` and absent `X-Powered-By`. The test terminated its own server process. Linux container shutdown remains unverified. |
| `git diff --check` and scope review | Tracked and new candidate files passed whitespace checks. The 13 intended paths, baseline refs and all AC01–AC23 rows were verified. The App interaction script, state composable, API client, backend, shared validation, schema, manifests, lockfile, tests and Netlify configuration match the baseline. The Docker context starts with a deny-all pattern and explicitly admits reviewed build inputs. A targeted scan found no credential patterns in the changed files or generated assets after filtering the README placeholder. No server-only database markers appeared in the generated assets. |

| Vite asset | Baseline | Candidate | Change |
| --- | ---: | ---: | ---: |
| CSS | 4.50 kB / 1.67 kB gzip | 8.68 kB / 2.52 kB gzip | +4.18 kB / +0.85 kB gzip |
| JavaScript | 84.90 kB / 32.86 kB gzip | 86.73 kB / 33.41 kB gzip | +1.83 kB / +0.55 kB gzip |
| Favicon SVG | — | 0.47 kB / 0.28 kB gzip | New local asset |

The CSS growth covers the workspace layout, note surfaces, compact dialogs and their responsive and interaction styles. The JavaScript increase accompanies compiled Vue template markup and the header mark. The dependency manifests and lockfile are unchanged. The sizes are build outputs and the times record individual runs.

The compiled-UI simulation covered initial loading, background refresh, the empty-state action, client and server field feedback, emoji title and content boundaries, literal multiline content, create/edit/delete, duplicate-submit guards, both draft discard choices, delete cancellation by button and simulated cancel event, focus restoration, stale edit conversion, stale delete removal, and uncertain writes with failed and successful refresh. It also expanded and collapsed a 10,000-code-point note and verified recovery after an initial collection failure. The harness ran from ignored `tmp/` and added no project dependencies. The refinement uses full-contrast disabled text and labels refresh while it is pending.

### Rendered review rubric

Rendered scores are unassessed. The following source findings identify what to judge during the first successful browser review. [Notion writing and editing reference](https://www.notion.com/help/writing-and-editing-basics) · [WAI modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

| Criterion | Weight | Source or execution finding | Pending review and correction decision |
| --- | ---: | --- | --- |
| Originality and coherent brand identity | 20 | Original folded-page mark, consistent navy/azure family and restrained contour accent | Observe header and favicon at size. Refine the motif only if it competes with the wordmark |
| Typography, hierarchy and visual composition | 20 | Serif workspace and dialog headings, system body text and operational actions near the collection | Check hierarchy and first-screen content at 360 × 800 and 1440 × 900. Adjust spacing if useful content falls below the fold |
| Colour, depth and surface quality | 15 | Twenty contrast checks passed. Opaque surfaces and light borders use shallow shadows | Review actual control states, gradient overlap and the muted treatment on a display. Correct any rendered contrast or focus issue |
| Responsive composition and content handling | 15 | Minimum-width grid tracks, wrapping titles, preserved note whitespace and scrollable dialogs | Verify all seven listed viewports and 200% enlargement. Correct overflow or inaccessible actions before sign-off |
| Interaction usability and accessibility | 20 | Shared validation, visible named actions, native dialog semantics, live pending feedback, and a reduced-motion rule. Mock-backed DOM checks passed for labels, application focus restoration and failure paths | Verify native keyboard, focus, screen enlargement, and browser recovery on a mock. Fix demonstrated interaction issues before release |
| Performance-conscious and maintainable implementation | 10 | Standard build and offline tests passed. Measured CSS/JS growth and no added project dependencies | Review browser console under deployed CSP. The measured size change alone does not justify a further reduction |

### Baseline release evidence

**Owner execution-verified.** The owner ran `npm ci`, `npm test` and `npm run build` from a separate clean checkout of `9e58899`. The clean install installed 162 packages and audited 165 with zero vulnerabilities reported then. All 26 offline tests passed in both the original workspace and the verification checkout. The checkout built in 1.26 seconds and remained clean. One real PostgreSQL integration test passed in a separate execution with cleanup independently confirmed.

**Owner execution-verified.** Netlify published baseline `main` at approximately 17:13 MYT on 15 December 2026 using Node.js 24.24.0, npm 11.21.3, root npm workspaces and the repository `netlify.toml`. It installed 161 packages, built 16 Vite modules in 627 ms, packaged `api.js` in 441 ms and completed build-request processing in 15.27 seconds. Netlify reported that its scan of 40 files found no secrets. Cache and esbuild install-script warnings were non-blocking in that build.

**Owner execution-verified.** The separate production Neon database uses PostgreSQL 18.7 and the five-column schema with a primary key and three check constraints. The initial record count was zero. A restricted runtime role was verified for CRUD, with no elevated administrative rights, truncation or public-schema creation privileges.

**Owner execution-verified.** Homepage 200 HTML, readiness 200 `ok`, initial collection 200 with an empty array, `/api/unknown` and `/api` 404 `ROUTE_NOT_FOUND`, and direct function readiness 200 `ok`. Inspected responses showed frontend CSP and `Referrer-Policy: same-origin`, HTTPS HSTS, `nosniff`, API `Cache-Control: no-store`, and absence of `X-Powered-By`. The owner reports successful remaining hosted browser acceptance, and supplied a 360 × 800 screenshot with a verification note. Individual hosted POST, PUT, DELETE and SQL outputs were not supplied. Node.js 24 was the configured function runtime. Invocation measurements and redeployment persistence were unverified at that checkpoint.

**Owner browser evidence.** Earlier real Vue CRUD showed independent development database readback, multilingual and literal HTML-like text, recovery after a stale deletion and preservation of an unrelated note. The desktop and mobile delete dialog were observed. A local Incognito diagnostic had no remaining warnings. The hosted run recorded two `about:srcdoc` CSP warnings and a Grammarly permissions-policy warning. Netlify injected its HUD script in the hosted HTML, which is a possible explanation for the frame warnings. The CSP is unchanged.

**Historical public-access check.** The owner verified the baseline push to GitHub. Anonymous `curl.exe -q -sS --max-time 10 -o NUL -w "%{http_code}"` requests returned HTTP 404 for both `https://github.com/ZXChia31/zixnote` and `https://api.github.com/repos/ZXChia31/zixnote` at that checkpoint. The baseline live URL was supported by the owner’s evidence. This verification milestone performed no production hosting or database operations. [Current public evidence](#guest-workspace-release)

## Baseline owner evidence from 15 December 2026

The owner supplied terminal output, independent Neon SQL results and browser screenshots for the pre-guest baseline. The independent audit used that evidence for the following observations.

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

At the time of the independent audit, clean dependency installation and Netlify acceptance were pending. The owner evidence under [baseline release evidence](#baseline-release-evidence) supersedes that handover. The native-loader command reproduces the fallback for the local sandbox restriction.

| Severity | Finding and disposition |
| --- | --- |
| Blocking | No source defect blocked the local candidate after correction. Deployment, a working public URL, a public repository and portal submission were open delivery gates at that audit. |
| Major | A mismatched HTTP status and `NOTE_NOT_FOUND` could close an uncertain delete as though absence had been confirmed. A definite item 404 could leave the stale card visible when the follow-up list refresh failed. Corrected the classification and the list update. Added targeted regressions. |
| Minor | A delete retry could display a stale title after a successful refresh. Non-editor-field errors could be hidden in the editor. Updated the dialog to identify the refreshed note, made general errors visible and clarified the duplicate-creation consequence after a matching refresh. |
| Minor | Vite's default dotenv lookup and public-directory copy were unnecessary in this workspace. Disabled both so the frontend build uses the reviewed client inputs. The checkpoint now stages an explicit project file set. |
| Optional | Docker, further visual enhancements and a demonstration video were outside the focused audit. |

## Earlier implementation-agent evidence

The implementation agent reported 13 unit/configuration/client tests, seven isolated Express contracts and three synthetic Netlify tests passing. The production build succeeded on an approved retry after esbuild hit a sandbox parent-directory read restriction. A temporary in-memory change of the title limit from 120 to 121 failed its boundary test. That session also reported credential-cleared startup and proxy smoke checks. Its browser fixture stopped with zero writes after browser access failed. The owner results above are the evidence for real PostgreSQL and browser observations.

## Owner browser and persistence checks

These checks supplement the guest acceptance procedure when reproducing it. Use synthetic sample notes in the approved development database for the local checks, and approved non-production storage for deployed previews. Use the browser Network panel to confirm request outcomes. [Current local procedure](#integrated-owner-acceptance) · [Hosted release procedure](#guest-release-and-rollback)

- Check 320 × 568, 360 × 800, 768 × 1024, 1440 × 900 and 1920 × 1080 with empty, one-note, two-note and larger collections. Check 200% enlargement, focus visibility while scrolling fields, editor actions in recovery, no horizontal overflow, long plain-text content and reduced motion. Capture only sanitised test content and review the V2 rubric with the rendered UI.
- Use only the keyboard. Check initial focus in the editor and delete dialog, visible focus, Tab, Shift+Tab, Escape and focus restoration after cancel and successful delete. Cancel a delete by button and Escape and confirm that each sends zero DELETE requests. For an edited draft, check both staying in the editor and discarding it.
- Try a blank title, 121 Unicode code points in the title and 10,001 in content. Include emoji at the boundary. Confirm useful error text, correct field focus and draft preservation.
- Throttle a save and try to submit it twice. Check for one request. Simulate a connection failure during creation. Verify the draft, unconfirmed-write message and refresh gate. After a refresh, compare with the saved list before deciding whether to retry. An identical saved note may have existed before the attempt.
- Open the same sample note in two tabs. In one tab, delete it. In the other, attempt an edit or delete and confirm that the stale card disappears after the server's `NOTE_NOT_FOUND`, even if the ensuing list refresh fails. Keep an edit draft available for explicit conversion to a new note.
- Simulate an unconfirmed delete. A failed refresh should leave the existing list and retry gate intact. If refresh shows an updated title for the selected note, the dialog should show that title before accepting a second confirmation. If the note is absent, the dialog should close without another DELETE.
- Follow the conventional server restart check. On Express at `http://127.0.0.1:3000` and through Vite at `http://localhost:5173`, check public `/api/health` for 200 with healthy storage and `/api/unknown` for JSON 404 `ROUTE_NOT_FOUND`. For `/api/notes`, open Zixnote at each origin and use its own guest cookie and matching context. Expect 200 with healthy storage. [Local browser procedure](#integrated-owner-acceptance) · [Making a protected read](#requests-to-protected-note-endpoints)

## Baseline PostgreSQL suite evidence

This section records the pre-guest suite. Use the current guest procedure for [`npm run test:integration`](#isolated-postgresql-integration).

The baseline procedure used a separate test project with no development or production data. It used [schema.sql](../backend/database/schema.sql) and a role with CRUD privileges and the ability to rerun the idempotent schema statement. The test guard compared the test URL against separately obtained `TEST_DATABASE_HOST` and `TEST_DATABASE_NAME` values and the known development and production settings.

```cmd
npm run test:integration
```

The baseline suite compared endpoint and database identities, checked `current_database()` and schema metadata before writing, exercised real CRUD and a constraint, and cleaned up its randomly marked records. The owner ran it successfully.

## Release and fallback

Use the guest release and rollback procedure for future deployment checks and approvals. The Azure Atelier V2 and pre-merge staging records describe earlier checkpoints. [Guest release and rollback](#guest-release-and-rollback)

### Hosted release checklist

1. Verify the separate pooled URLs and exact origins for production and previews. Keep the direct setup connection outside Netlify. [Deployment configuration](#deployment-configuration)
2. Import the authorised repository and verify the root base and root or unset package directory. Confirm installation from the root npm workspaces with build dependencies available, `npm run build`, publish directory `frontend/dist`, functions directory `netlify/functions`, esbuild and external `express`. Check that Netlify picks up root `netlify.toml` and emits the `api` function with its dependencies. [Netlify monorepo configuration](https://docs.netlify.com/build/configure-builds/monorepos/) · [Express on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/express/) · [Netlify build dependencies](https://docs.netlify.com/build/configure-builds/manage-dependencies/)
3. Verify Node.js 24 in the build log and deployed function. Retain the `AWS_LAMBDA_JS_RUNTIME=nodejs24.x` platform override if already set. Verify the region and choose Ohio if available. [Netlify function runtime configuration](https://docs.netlify.com/build/functions/configuration/)
4. On the authorised deploy, check public routing with `/api/health`, `/api`, an unknown `/api/*` route and `/.netlify/functions/api/health`. To check `/api/notes`, open a guest workspace and use its browser cookie and matching context. Check CRUD, `Location`, empty 204, readiness, reload persistence, JSON error bodies, API `no-store`, `nosniff` and absence of `X-Powered-By`. Inspect the document response for the configured CSP and Referrer-Policy and check the browser console during CRUD. Netlify's static custom headers apply to the published frontend. Express emits the API headers. [Making a protected read](#requests-to-protected-note-endpoints) · [Netlify custom headers](https://docs.netlify.com/manage/routing/headers/)
5. Verify applicable plan limits and public-demo protections in the selected site before distributing the live URL. If Netlify is unsuitable, the approved Render fallback uses `npm run build`, `npm start`, `HOST=0.0.0.0`, the platform port, `ZIXNOTE_GUEST_MODE=https`, the exact HTTPS origin in `ZIXNOTE_GUEST_ORIGINS` and the same production-only database setup. Verify the working public GitHub repository and live URL before authorised portal submission.
