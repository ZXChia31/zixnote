# Zixnote specification

## Assessment and scope

Zixnote is a responsive text-note manager for the SuDu AI internship assessment. The employer requires a JavaScript Vue interface, a RESTful backend, an explicitly permitted relational database, creating notes with a title and content, viewing all notes, updating notes, and deletion with explicit confirmation. The application must demonstrate modern JavaScript, including async/await for API requests. A clean, simple interface is sufficient. The scope excludes filesystem browsing, binary uploads, authentication and AI-generated note features.

Delivery requires a complete publicly deployed application and working live URL, a public GitHub repository with relevant files and reproducible README instructions, and submission through the designated assessment portal. The README must include a **Development Process** section with two or three genuine examples, each containing the actual prompt, actual output or an identified extract, actual modifications or verification, and its rationale. Thorough testing and responsible AI use are encouraged. Docker and extra polish are optional.

## Approved architecture and environments

- Display name Zixnote, repository and private root npm package `zixnote`, frontend package `zixnote-frontend`, backend package `zixnote-backend`. Use npm workspaces and commit one root `package-lock.json`.
- Use Vue 3 with Composition API, `<script setup>`, JavaScript ES modules, Vite and custom responsive CSS. Use relative API URLs and portable shared JavaScript note rules.
- Use Node.js 24 LTS and Express 5. Share one `createApp({ db })` factory across the conventional local HTTP server and the eventual serverless adapter. Use PostgreSQL through `pg` and parameterised SQL.
- Isolate development, test and production databases. Use the Neon pooled endpoint in `DATABASE_URL` for runtime and a direct connection in `DATABASE_URL_DIRECT` for non-destructive schema initialisation. Reserve `TEST_DATABASE_URL` for the isolated test database. Resolve any future local `.env` loading relative to the repository root. Inject hosted credentials through the platform's environment settings and keep real environment files out of Git.
- Primary deployment is a Netlify static frontend and Netlify Function running Express via `serverless-http`, with Neon PostgreSQL. Prefer Ohio subject to platform availability. Fallback is Render using the same conventional Express app and Neon. Hosted routing, bundling and database connectivity remain pending. The owner authorised completing the local release candidate before the deployed feasibility milestone. Paid services require explicit authorisation.

The explicit local server and schema command load the repository-root `.env` when present. Existing process environment variables take precedence. The local server listens on `HOST=127.0.0.1` and `PORT=3000` unless configured otherwise. Vite uses strict port 5173 and proxies to 127.0.0.1:3000. Netlify receives runtime settings from its environment. Tests that access PostgreSQL require `TEST_DATABASE_URL`, `TEST_DATABASE_HOST` and `TEST_DATABASE_NAME` and verify the live database name before writing. The default test command is credential-independent.

Runtime uses one lazy pool per process or warm function instance. The initial pool limits are two connections, 10 seconds idle, eight seconds for connection acquisition or establishment and five seconds for client-side queries. Database URLs use verified TLS. The installed pg driver supports optional SCRAM channel binding, so a URL requiring strict enforcement fails configuration rather than silently falling back. A client timeout can leave a write outcome uncertain.

## Data model and validation

The `public.notes` table uses the following PostgreSQL schema.

| Column | Definition |
| --- | --- |
| `id` | `INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY` |
| `title` | `VARCHAR(120) NOT NULL` |
| `content` | `TEXT NOT NULL` |
| `created_at` | `TIMESTAMPTZ(3) NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ(3) NOT NULL DEFAULT now()` |

The SQL checks trimmed title length, non-empty space-trimmed content and a 10,000-character content maximum. The backend owns the stricter Unicode policy and refreshes `updated_at` using PostgreSQL's current timestamp. Duplicate titles are allowed. `npm run db:init` requires a direct URL, checks any supplied pooled target for consistency and verifies the existing or new table's essential column and constraint metadata in the same transaction.

- Title must be a string of 1–120 Unicode code points after ECMAScript `trim()`. Reject CR, LF, VT, FF, NEL, U+2028 and U+2029 remaining in the normalised title. Store the trimmed value.
- Content must be a string of at most 10,000 Unicode code points and contain at least one non-whitespace character. Preserve meaningful whitespace and line breaks.
- Reject NUL, malformed Unicode, incorrect types and unexpected request properties. Use the same Unicode code-point counting rules on the frontend and backend.
- IDs are ASCII decimal digits representing 1 to 2,147,483,647. Leading zeroes are accepted. POST and PUT require uncompressed UTF-8 `application/json` with a 128 KiB body limit. GET and DELETE require no body.

## REST API

Every note representation contains `id`, `title`, `content`, `created_at` and `updated_at`.

| Method and path | Success |
| --- | --- |
| `GET /api/notes` | 200 with an array ordered by `updated_at DESC, id DESC` |
| `GET /api/notes/:id` | 200 with the note |
| `POST /api/notes` | 201 with the created note and a `Location` header pointing to it |
| `PUT /api/notes/:id` | 200 with the updated note. Both title and content are required |
| `DELETE /api/notes/:id` | 204 with an empty body |
| `GET /api/health` | 200 with `{"status":"ok"}` after reading the notes table. Known storage or table availability failures return 503 |

Errors use `{ "error": { "code": "...", "message": "...", "field": "..." } }`, with `field` optional.

| Status | Codes |
| --- | --- |
| 400 | `INVALID_JSON`, `INVALID_ID`, `VALIDATION_ERROR` |
| 404 | `NOTE_NOT_FOUND`, `ROUTE_NOT_FOUND` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 415 | `UNSUPPORTED_MEDIA_TYPE` |
| 500 | `INTERNAL_ERROR` |
| 503 | `SERVICE_UNAVAILABLE` |

API responses use `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. Express disables `X-Powered-By`. SQL parameters carry all user-supplied values. Note updates use last-write-wins concurrency. A response failure after a mutation may leave the outcome uncertain, and an uncertain creation requires a successful list refresh before another attempt.

## Frontend and reliability

- Provide responsive note cards and forms with visible New note, Edit and Delete controls, access to complete note content, and explicit confirmation before deletion.
- Show distinct loading, empty and failure states. Preserve drafts after failed saves, block duplicate pending submissions, prevent outdated responses from replacing newer confirmed state, and update the interface after server-confirmed mutations. Avoid automatic retries for ambiguous POST requests.
- Validate response statuses and JSON structures. Provide accessible labels, keyboard controls, focus handling and reduced-motion support. Render note content as plain text.
- Display a visible shared public demonstration notice. The final app has no authentication and is intended for public demo data. Keep test data isolated and use non-destructive database initialisation.

## Testing and milestones

Use `npm run test:unit` for validation, configuration and API client checks, `npm run test:api` for isolated Express and adapter simulations, and `npm test` for both. `npm run test:integration` is the separate real PostgreSQL suite. See [verification.md](verification.md) for commands, actual evidence and owner acceptance.

1. **M0.6 foundation.** Establish the documents, workspaces, lockfile, shared rules, Vue build and local Express scaffold. Verify startup, API routing, the Vite proxy, static serving and ignored artifacts. Keep database integration, CRUD and deployment outside this milestone.
2. **Local release candidate.** Complete note management, validation, accessibility, offline verification, deployment preparation and reproducible instructions. The owner authorised this step ahead of hosted feasibility.
3. **Owner acceptance and delivery.** Verify real development and isolated test PostgreSQL and the browser, then confirm Netlify platform compatibility when authorised. Use the approved fallback if necessary. Public repository, live URL and designated portal submission are separate delivery gates.

### Acceptance criteria

| ID | Criterion | Classification | Status |
| --- | --- | --- | --- |
| AC01 | Vue frontend | Mandatory | Source reviewed and built. Owner exercised the Vue interface against PostgreSQL |
| AC02 | JavaScript implementation | Mandatory | Source reviewed. Node.js 24 offline checks and Vue build executed |
| AC03 | Responsive interface | Mandatory | Owner screenshots show the delete dialog at desktop and 360 × 800. Mobile editor and long-text layout checks pending |
| AC04 | Express REST API | Mandatory | Audit verified injected HTTP contracts. Owner verified live local and proxied responses |
| AC05 | Real PostgreSQL storage | Mandatory | Owner verified Neon PostgreSQL schema, independent row readback and isolated integration |
| AC06 | Create note | Mandatory | Owner verified Vue creation, Unicode round-trip and duplicate titles |
| AC07 | View all notes | Mandatory | Owner observed HTTP 200 for collection retrieval. Audit verified ordering contract |
| AC08 | Update note | Mandatory | Owner verified targeted update and timestamp preservation. Browser failure recovery pending |
| AC09 | Delete note | Mandatory | Owner verified targeted deletion, missing-record 404 and retention of the other row. Browser recovery pending |
| AC10 | Delete confirmation | Mandatory | Owner screenshots show the selected title and explicit actions. Cancel, Escape, keyboard and focus checks pending |
| AC11 | Complete deployed application | Mandatory delivery | Pending actual Netlify build, bundle, runtime and live smoke tests |
| AC12 | Public working live URL | Mandatory delivery | Pending deployment and live URL verification |
| AC13 | Public GitHub repository | Mandatory delivery | Pending checkpoint and publication |
| AC14 | Complete relevant project files | Mandatory delivery | Local source, workspace manifests, lockfile, schema, tests and deployment config reviewed. Published contents pending |
| AC15 | README and reproducible instructions | Mandatory delivery | README and commands reviewed. Final clean installation pending |
| AC16 | Two or three genuine AI-use examples | Mandatory delivery | Two existing evidence-backed examples retained and reviewed |
| AC17 | Designated portal submission | Mandatory delivery | Pending |
| AC18 | Validation and controlled errors | Proposed quality | Audit verified offline validation, error and ambiguous-response checks. Browser field feedback and recovery pending |
| AC19 | Meaningful testing | Proposed quality | Audit executed credential-independent suites. Owner ran the separate PostgreSQL suite. Browser and hosted checks pending |
| AC20 | Verified durable persistence | Proposed quality | Owner verified committed PostgreSQL rows and independent readback. Application restart and hosted persistence checks pending |
| AC21 | Docker bonus | Optional | Not implemented in this milestone |
| AC22 | Additional UI enhancements | Optional | Counts, timestamps and reduced-motion CSS source reviewed. Browser reduced-motion check pending |
| AC23 | Optional demonstration video | Optional | Not produced |
