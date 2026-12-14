# Zixnote specification

## Assessment and scope

Zixnote is a responsive text-note manager for the SuDu AI internship assessment. The employer requires a JavaScript Vue interface, a RESTful backend, an explicitly permitted relational database, creating notes with a title and content, viewing all notes, updating notes, and deletion with explicit confirmation. The application must demonstrate modern JavaScript, including async/await for API requests. A clean, simple interface is sufficient. The scope excludes filesystem browsing, binary uploads, authentication and AI-generated note features.

Delivery requires a complete publicly deployed application and working live URL, a public GitHub repository with relevant files and reproducible README instructions, and submission through the designated assessment portal. The README must include a **Development Process** section with two or three genuine examples, each containing the actual prompt, actual output or an identified extract, actual modifications or verification, and its rationale. Thorough testing and responsible AI use are encouraged. Docker and extra polish are optional.

## Approved architecture and environments

- Display name Zixnote, repository and private root npm package `zixnote`, frontend package `zixnote-frontend`, backend package `zixnote-backend`. Use npm workspaces and commit one root `package-lock.json`.
- Use Vue 3 with Composition API, `<script setup>`, JavaScript ES modules, Vite and custom responsive CSS. Use relative API URLs and portable shared JavaScript note rules.
- Use Node.js 24 LTS and Express 5. Share one `createApp({ db })` factory across the conventional local HTTP server and the eventual serverless adapter. Use PostgreSQL through `pg` and parameterised SQL.
- Isolate development, test and production databases. Use the Neon pooled endpoint in `DATABASE_URL` for runtime and a direct connection in `DATABASE_URL_DIRECT` for non-destructive schema initialisation. Reserve `TEST_DATABASE_URL` for the isolated test database. Resolve any future local `.env` loading relative to the repository root. Inject hosted credentials through the platform's environment settings and keep real environment files out of Git.
- Primary deployment is a Netlify static frontend and Netlify Function running Express via `serverless-http`, with Neon PostgreSQL. Prefer Ohio subject to actual platform availability. Fallback is Render using the same conventional Express app and Neon. Netlify, Neon and `pg` deployment compatibility remains unverified. Prove it with an early deployed vertical slice before completing feature development. Paid services or other expenditure require explicit authorisation.

## Data model and validation

The eventual `notes` table uses the following PostgreSQL schema.

| Column | Definition |
| --- | --- |
| `id` | `INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY` |
| `title` | `VARCHAR(120) NOT NULL` |
| `content` | `TEXT NOT NULL` |
| `created_at` | `TIMESTAMPTZ(3) NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ(3) NOT NULL DEFAULT now()` |

Apply basic database constraints for non-empty title and content and a 10,000-character maximum for content. The backend owns the complete policy and refreshes `updated_at` on update. Duplicate titles are allowed.

- Title must be a string of 1–120 Unicode code points after trimming. Reject line breaks in titles and store the trimmed value.
- Content must be a string of at most 10,000 Unicode code points and contain at least one non-whitespace character. Preserve meaningful whitespace and line breaks.
- Reject NUL, malformed Unicode, incorrect types and unexpected request properties. Use the same Unicode code-point counting rules on the frontend and backend.
- IDs must be positive decimal integers from 1 to 2,147,483,647. Limit JSON request bodies to 128 KiB. GET and DELETE require no JSON request body.

## REST API

Every note representation contains `id`, `title`, `content`, `created_at` and `updated_at`.

| Method and path | Success |
| --- | --- |
| `GET /api/notes` | 200 with an array ordered by `updated_at DESC, id DESC` |
| `GET /api/notes/:id` | 200 with the note |
| `POST /api/notes` | 201 with the created note and a `Location` header pointing to it |
| `PUT /api/notes/:id` | 200 with the updated note. Both title and content are required |
| `DELETE /api/notes/:id` | 204 with an empty body |
| `GET /api/health` | 200 only when the notes table is accessible, otherwise 503 |

Errors use `{ "error": { "code": "...", "message": "...", "field": "..." } }`, with `field` optional.

| Status | Case |
| --- | --- |
| 400 | Malformed JSON, invalid identifier or invalid request data |
| 404 | Missing note or unknown API route. Unknown API routes return JSON |
| 413 | Request body exceeds 128 KiB |
| 415 | Unsupported media type for a request that requires JSON |
| 500 | Unexpected failure, with a controlled public message |
| 503 | Service or required storage is unavailable |
| 429 | Only applicable if rate limiting is actually configured |

Send `Cache-Control: no-store` on application-generated API responses. Use parameterised SQL and keep internal errors and credentials out of public responses. Note updates use last-write-wins concurrency. Full idempotency protection is outside the assessment scope.

## Frontend and reliability

- Provide responsive note cards and forms with visible New note, Edit and Delete controls, access to complete note content, and explicit confirmation before deletion.
- Show distinct loading, empty and failure states. Preserve drafts after failed saves, block duplicate pending submissions, prevent outdated responses from replacing newer confirmed state, and update the interface after server-confirmed mutations. Avoid automatic retries for ambiguous POST requests.
- Validate response statuses and JSON structures. Provide accessible labels, keyboard controls, focus handling and reduced-motion support. Render note content as plain text.
- Display a visible shared public demonstration notice. The final app has no authentication and is intended for public demo data. Keep test data isolated and use non-destructive database initialisation.

## Testing and milestones

Use Node.js's built-in test runner and Supertest for meaningful backend coverage, including validation, controlled errors and storage behaviour. Verify durable persistence against real isolated PostgreSQL. Add one meaningful Playwright acceptance journey if practical.

1. **M0.6 foundation.** Establish the documents, workspaces, lockfile, shared rules, Vue build and local Express scaffold. Verify startup, API routing, the Vite proxy, static serving and ignored artifacts. Keep database integration, CRUD and deployment outside this milestone.
2. **Deployable vertical slice.** Establish the minimal isolated real PostgreSQL and API flow, then verify primary platform compatibility with the required deployment authorisation before completing CRUD. Use the approved fallback if needed.
3. **Feature and delivery work.** Complete note management, responsive accessibility, reliability checks, reproducible instructions, deployment and recruitment submission. Prioritise mandatory criteria, then quality work, then optional enhancements.

### Acceptance criteria

| ID | Criterion | Classification | Status |
| --- | --- | --- | --- |
| AC01 | Vue frontend | Mandatory | Partial, scaffold |
| AC02 | JavaScript implementation | Mandatory | Partial, scaffold |
| AC03 | Responsive interface | Mandatory | Partial, scaffold CSS |
| AC04 | Express REST API | Mandatory | Partial, health and API fallback |
| AC05 | Real PostgreSQL storage | Mandatory | Pending |
| AC06 | Create note | Mandatory | Pending |
| AC07 | View all notes | Mandatory | Pending |
| AC08 | Update note | Mandatory | Pending |
| AC09 | Delete note | Mandatory | Pending |
| AC10 | Delete confirmation | Mandatory | Pending |
| AC11 | Complete deployed application | Mandatory delivery | Pending |
| AC12 | Public working live URL | Mandatory delivery | Pending |
| AC13 | Public GitHub repository | Mandatory delivery | Pending |
| AC14 | Complete relevant project files | Mandatory delivery | Partial, scaffold |
| AC15 | README and reproducible instructions | Mandatory delivery | Partial, scaffold instructions |
| AC16 | Two or three genuine AI-use examples | Mandatory delivery | Pending |
| AC17 | Designated portal submission | Mandatory delivery | Pending |
| AC18 | Validation and controlled errors | Proposed quality | Partial, limits and scaffold errors |
| AC19 | Meaningful testing | Proposed quality | Pending application tests |
| AC20 | Verified durable persistence | Proposed quality | Pending |
| AC21 | Docker bonus | Optional | Pending, Docker Compose with local PostgreSQL if verified |
| AC22 | Additional UI enhancements | Optional | Pending, search, alternative sorting, counts and subtle transitions |
| AC23 | Optional demonstration video | Optional | Pending |
