# Zixnote specification

## Assessment and scope

Zixnote is a responsive text-note manager for the SuDu AI internship assessment. The employer requires a JavaScript Vue interface, a RESTful backend, an explicitly permitted relational database, creating notes with a title and content, viewing all notes, updating notes, and deletion with explicit confirmation. The application must demonstrate modern JavaScript, including async/await for API requests. The owner added guest workspace ownership as an internal requirement. The scope excludes registration, passwords, identity-provider sign-in, filesystem browsing, binary uploads and AI-generated note features.

Delivery requires a complete publicly deployed application and working live URL, a public GitHub repository with relevant files and reproducible README instructions, and submission through the designated assessment portal. The README must include a **Development Process** section with two or three genuine examples, each containing the actual prompt, actual output or an identified extract, actual modifications or verification, and its rationale. Thorough testing and responsible AI use are encouraged. Docker was offered as an optional assessment bonus and is intentionally excluded from this release. Extra polish remains optional.

## Approved architecture and environments

- Display name Zixnote, repository and private root npm package `zixnote`, frontend package `zixnote-frontend`, backend package `zixnote-backend`. Use npm workspaces and commit one root `package-lock.json`.
- Use Vue 3 with Composition API, `<script setup>`, JavaScript ES modules, Vite and custom responsive CSS. Use relative API URLs and portable shared JavaScript note rules.
- Use Node.js 24 LTS and Express 5. Share the injectable `createApp({ db, policy })` factory across the conventional HTTP server and the Netlify adapter. Use PostgreSQL through `pg` and parameterised SQL.
- Isolate development, test and production databases. Use the Neon pooled endpoint in `DATABASE_URL` for runtime and a direct connection in `DATABASE_URL_DIRECT` for non-destructive schema initialisation. Reserve `TEST_DATABASE_URL` for the isolated test database. Resolve any future local `.env` loading relative to the repository root. Inject hosted credentials through the platform's environment settings and keep real environment files out of Git.
- Primary deployment is a Netlify static frontend and Netlify Function running Express via `serverless-http`, with Neon PostgreSQL. Prefer Ohio subject to platform availability. Fallback is Render using the same conventional Express app and Neon. The guest-workspace release is live. The owner reports completing production migration, restricted runtime grants, deployment and hosted acceptance. Public checks confirmed the guest homepage, readiness and the merge into public `main` at `ca21c3d`. Paid services require explicit authorisation. [Live Zixnote](https://zixnote.netlify.app/) · [Release evidence](verification.md#guest-workspace-release)

The explicit local server and schema command load the repository-root `.env` when present. Existing process environment variables take precedence. The local server listens on `HOST=127.0.0.1` and `PORT=3000` unless configured otherwise. Vite uses strict port 5173 and proxies to 127.0.0.1:3000. Netlify Functions receive separate runtime URLs in the Production and Deploy Previews contexts. The direct schema-owner URL belongs in the owner-controlled migration environment. Tests that access PostgreSQL require `TEST_DATABASE_URL`, `TEST_DATABASE_HOST` and `TEST_DATABASE_NAME` and verify the live database name before writing. The default test command is credential-independent. [Exact deployment settings](verification.md#deployment-configuration)

Runtime uses one lazy pool per process or warm function instance. The initial pool limits are two connections, 10 seconds idle, eight seconds for connection acquisition or establishment and five seconds for client-side queries. Database URLs use verified TLS. The installed pg driver supports optional SCRAM channel binding, so a URL requiring strict enforcement fails configuration rather than silently falling back. A client timeout can leave a write outcome uncertain.

## Data model and validation

The guest API uses `public.workspace_notes`. Its PostgreSQL schema is as follows.

| Column | Definition |
| --- | --- |
| `id` | `INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY` |
| `workspace_id` | `UUID NOT NULL` with a foreign key to `public.guest_workspaces(id)` and `ON DELETE RESTRICT` |
| `title` | `VARCHAR(120) NOT NULL` |
| `content` | `TEXT NOT NULL` |
| `created_at` | `TIMESTAMPTZ(3) NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ(3) NOT NULL DEFAULT now()` |

The SQL checks trimmed title length, non-empty space-trimmed content and a 10,000-character content maximum. The index `(workspace_id, updated_at DESC, id DESC)` supports ordered lists. The backend owns the stricter Unicode policy and sets `updated_at` using PostgreSQL's current timestamp. Duplicate titles are allowed.

`public.guest_workspaces` stores a UUID primary key, a unique 32-byte `BYTEA` credential hash, `created_at TIMESTAMPTZ(0)` and a later `expires_at TIMESTAMPTZ(0)`. `ON DELETE RESTRICT` protects notes from accidental workspace deletion. Expired records remain stored. `public.notes` remains the legacy table with no owner mapping. The guest API never reads or writes it. `npm run db:init` checks the intended direct and pooled targets for consistency and runs the legacy and guest DDL and compatibility checks in a single transaction. It creates missing structures and verifies columns, timestamp defaults, constraints, ownership and the retrieval index. Startup performs no DDL.

- Title must be a string of 1–120 Unicode code points after ECMAScript `trim()`. Reject CR, LF, VT, FF, NEL, U+2028 and U+2029 remaining in the normalised title. Store the trimmed value.
- Content must be a string of at most 10,000 Unicode code points and contain at least one non-whitespace character. Preserve meaningful whitespace and line breaks.
- Reject NUL, malformed Unicode, incorrect types and unexpected request properties. Use the same Unicode code-point counting rules on the frontend and backend.
- IDs are ASCII decimal digits representing 1 to 2,147,483,647. Leading zeroes are accepted. POST and PUT require uncompressed UTF-8 `application/json` with a 128 KiB body limit. GET and DELETE require no body.

## Guest sessions

`POST /api/workspace` accepts `{}`. It reuses a valid cookie or creates a workspace with a new 256-bit random `base64url` credential. The raw credential is delivered in `Set-Cookie`; the database stores its SHA-256 hash. The cookie expiry matches the stored expiry, 90 days from issuance. Bootstrap with a valid cookie leaves that expiry in place.

Both host-only cookies use `HttpOnly`, `SameSite=Strict`, `Path=/` and an absolute expiry. Use `zixnote-guest-local` for explicitly permitted loopback HTTP origins and `__Host-zixnote-guest` with `Secure` on HTTPS. Conventional Express defaults to `loopback` and accepts `ZIXNOTE_GUEST_MODE=https` with an explicit HTTPS origin allowlist. The Netlify adapter selects `https` directly. `ZIXNOTE_GUEST_ORIGINS` supplies the exact allowlist. When it is unset, local HTTP allows `localhost`, `127.0.0.1` and `[::1]` on ports 3000, 3001 and 5173, and Netlify allows `https://zixnote.netlify.app`. Preview contexts must set the actual approved HTTPS origin. Host and forwarding values do not affect the policy. Bootstrap and mutations reject missing, malformed or untrusted `Origin` values. The app does not enable cross-origin credentialed CORS.

Each note request resolves ownership by the hash of the valid cookie. Its `X-Zixnote-Workspace-Context` must match the nonsecret `context` returned by bootstrap. That comparison can reject stale tabs but never selects a workspace. Missing or invalid credentials yield 401. A credential for a different workspace, paired with a stale context, yields 409. With a current context, both an absent record and a record owned by another workspace yield the same 404. The workspace ownership predicate is applied in SQL on each list, read, insert, update and delete.

Guests can keep access through reloads or application restarts with the same retained cookie, host, cookie policy and database. Clearing cookies, expiration and browser changes can leave old notes inaccessible. The cookie grants bearer access. There is no identity verification, account recovery, cross-device synchronisation or end-to-end encryption. Separate tabs can race on their first bootstrap. The context check protects pending edits from being sent to the new workspace and the editor requires explicit conversion before a draft can be saved there. [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [OWASP CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) · [Set-Cookie attributes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)

## REST API

Every note representation contains `id`, `title`, `content`, `created_at` and `updated_at`.

| Method and path | Success |
| --- | --- |
| `POST /api/workspace` | 200 with `{ "context": "…" }` and a cookie for a new guest |
| `GET /api/notes` | 200 with the workspace’s array ordered by `updated_at DESC, id DESC` |
| `GET /api/notes/:id` | 200 with the note |
| `POST /api/notes` | 201 with the created note and a `Location` header pointing to it |
| `PUT /api/notes/:id` | 200 with the updated note. Both title and content are required |
| `DELETE /api/notes/:id` | 204 with an empty body |
| `GET /api/health` | 200 with `{"status":"ok"}` after checking the required guest tables and columns. No workspace required. Readiness does not verify write privileges |

Errors use `{ "error": { "code": "...", "message": "...", "field": "..." } }`, with `field` optional.

| Status | Codes |
| --- | --- |
| 400 | `INVALID_JSON`, `INVALID_ID`, `VALIDATION_ERROR` |
| 401 | `WORKSPACE_REQUIRED` |
| 403 | `ORIGIN_NOT_ALLOWED` |
| 404 | `NOTE_NOT_FOUND`, `ROUTE_NOT_FOUND` |
| 409 | `WORKSPACE_CHANGED` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 415 | `UNSUPPORTED_MEDIA_TYPE` |
| 500 | `INTERNAL_ERROR` |
| 503 | `SERVICE_UNAVAILABLE` |

API responses use `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. Express disables `X-Powered-By`. SQL parameters carry all user-supplied values. Note updates use last-write-wins concurrency. A response failure after a mutation may leave the outcome uncertain, and an uncertain creation requires a successful list refresh before another attempt.

## Frontend and reliability

- Provide responsive note cards and forms with visible New note, Edit and Delete controls, access to complete note content, and explicit confirmation before deletion.
- Show distinct loading, empty and failure states. Preserve drafts after failed saves, block duplicate pending submissions, prevent outdated responses from replacing newer confirmed state, and update the interface after server-confirmed mutations. Avoid automatic retries for ambiguous POST requests.
- Validate response statuses and JSON structures. Provide accessible labels, keyboard controls, focus handling and reduced-motion support. Render note content as plain text.
- Open a guest workspace before enabling note actions. Identify the guest workspace and explain that its access depends on this browser's cookie. On session loss, clear the previous workspace's cards, retain the editor draft and allow explicit reconnection. A write is never automatically redirected to a different workspace.
- The final-polish presentation uses a compact Zixnote header, an editorial intro, a subtly textured canvas and a grid with one to three columns that adapts to the note count. The editor groups recovery feedback with its labelled fields and keeps its actions outside the field scroller at ordinary viewport heights. Required fields use shared validation. Full-note disclosure and modal controls must remain usable on narrow and short screens.

## Testing and milestones

Use `npm run test:unit` for validation, configuration and API client checks, `npm run test:api` for isolated Express and adapter simulations, and `npm test` for both. `npm run test:integration` is the separate real PostgreSQL suite. See [verification.md](verification.md) for commands, actual evidence and owner acceptance.

1. **M0.6 foundation.** Establish the documents, workspaces, lockfile, shared rules, Vue build and local Express scaffold. Verify startup, API routing, the Vite proxy, static serving and ignored artifacts. Keep database integration, CRUD and deployment outside this milestone.
2. **Local release candidate.** Complete note management, validation, accessibility, offline verification, deployment preparation and reproducible instructions. The owner authorised this step ahead of hosted feasibility.
3. **Owner acceptance and baseline deployment.** The owner verified real development and isolated test PostgreSQL, reproduced the clean build and deployed the pre-guest commit `9e58899` on Netlify. Signed-out GitHub checks returned 404 at that checkpoint. [Baseline release evidence](verification.md#baseline-release-evidence)
4. **Final polish.** Review the local candidate with mock-backed browser checks where supported, retain the verified application contracts and document the owner release gates.
5. **Guest workspace isolation.** Verify session policies, workspace predicates, the additive migration and cookie forwarding. The owner completed local migration, isolated integration and manual browser acceptance and reports completing the production migration and hosted acceptance. PR #1 merged the guest implementation to public `main`. Portal submission remains unconfirmed. [Final local owner evidence](verification.md#final-local-owner-evidence) · [Guest release evidence](verification.md#guest-workspace-release)

### Acceptance criteria

| ID | Criterion | Classification | Status |
| --- | --- | --- | --- |
| AC01 | Vue frontend | Mandatory | Owner build passed. Owner-reported local manual acceptance covered the guest interface |
| AC02 | JavaScript implementation | Mandatory | Source reviewed. Owner offline tests and Vue build passed |
| AC03 | Responsive interface | Mandatory | Adaptive grid and dialog CSS reviewed. Owner reports completing local manual acceptance. Individual viewport and zoom results were not supplied |
| AC04 | Express REST API | Mandatory | Injected HTTP contracts and owner real PostgreSQL integration passed. Public guest readiness returned 200. Owner reports hosted acceptance |
| AC05 | Real PostgreSQL storage | Mandatory | Owner verified development migration and the isolated PostgreSQL 18 guest suite and reports completing the production Neon migration |
| AC06 | Create note | Mandatory | Owner real integration passed and local manual CRUD was reported. The earlier legacy save incident's exact cause remains unconfirmed |
| AC07 | View all notes | Mandatory | Owner real integration passed list order and isolation. Owner reports local manual CRUD |
| AC08 | Update note | Mandatory | Owner real integration passed persisted edits and timestamp checks. Mock-backed missing-note recovery passed |
| AC09 | Delete note | Mandatory | Owner real integration passed targeted delete and cross-workspace rejection. Owner reports local manual CRUD |
| AC10 | Delete confirmation | Mandatory | Mock-backed confirmation and cancellation passed. Owner reports completing local interface acceptance |
| AC11 | Complete deployed application | Mandatory delivery | Owner reports Netlify guest deployment and production acceptance. Independent public checks retrieved the guest homepage and readiness response |
| AC12 | Public working live URL | Mandatory delivery | Independent public GET returned HTTP 200 for the [guest homepage](https://zixnote.netlify.app/) |
| AC13 | Public GitHub repository | Mandatory delivery | Signed-out public access independently confirmed. PR #1 merged the guest implementation to `main` at `ca21c3d` |
| AC14 | Complete relevant project files | Mandatory delivery | The public merge tree matches the reviewed `final-polish` guest implementation |
| AC15 | README and reproducible instructions | Mandatory delivery | Owner verified baseline `npm ci`, `npm test` and standard build in a clean checkout. Guest setup and test instructions are documented |
| AC16 | Two or three genuine AI-use examples | Mandatory delivery | The README includes two evidence-backed examples with Prompt, AI output, Modification or verification, and Reason |
| AC17 | Designated portal submission | Mandatory delivery | Unconfirmed |
| AC18 | Validation and controlled errors | Proposed quality | Candidate offline and compiled-UI checks passed for Unicode limits, API errors and ambiguous-write recovery |
| AC19 | Meaningful testing | Proposed quality | Owner passed 34 offline tests, the standard build and one isolated real PostgreSQL test, and reports completing hosted acceptance |
| AC20 | Verified durable persistence | Proposed quality | Owner real integration verified guest persistence through a fresh app and pool. Owner reports local browser persistence. Persistence across a production redeploy remains unverified |
| AC21 | Docker bonus | Optional | Intentionally omitted. Prior investigation is recorded in the [verification history](verification.md#guest-docker-investigation-history) |
| AC22 | Additional UI enhancements | Optional | Editorial introduction, CSS texture, adaptive paper layout and editor recovery layout implemented. Owner reports local interface acceptance |
| AC23 | Optional demonstration video | Optional | Not produced |

### Internal guest-workspace gates

| ID | Gate | Evidence |
| --- | --- | --- |
| GW01 | Explicit, single-flight bootstrap and persistent hashed guest sessions | HTTP and client fixtures passed. Owner integration verified cookie reuse through a fresh app and pool |
| GW02 | Host-only cookie policies, origin checks and `no-store` | Express and both synthetic Netlify event formats passed. Owner reports hosted acceptance in aggregate. Individual HTTPS cookie and origin results remain unverified here |
| GW03 | Workspace ownership on all note queries and identical item 404s | Injected and owner real PostgreSQL checks passed across two workspaces. Owner reports independent browser profiles |
| GW04 | Additive migration, legacy isolation and restricted grants | Owner verified development migration and legacy count. Owner integration passed on the isolated target. Owner reports completing the production migration and restricted grants |
| GW05 | Draft recovery after expiry or cookie replacement | Mock-backed client and compiled Vue checks passed. Owner reports completing the local browser procedure. Hosted acceptance was reported in aggregate |
| GW06 | Conventional Express runtime and database-backed persistence | Agent verified credential-free Express smoke. Owner real integration and manual local persistence acceptance completed |
| GW07 | Controlled publication and rollback from the candidate | Public merge and repository access independently confirmed. Owner reports production promotion. The rollback procedure is documented |
