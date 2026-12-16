# Zixnote

[**Open the live Zixnote demo**](https://zixnote.netlify.app/)

Zixnote is a responsive text-note manager built for the SuDu AI full-stack developer internship assessment. Create and edit plain-text notes, expand longer entries and confirm deletions. Zixnote opens a separate guest workspace automatically for each browser profile and preserves drafts when saves fail.

The guest-workspace release is live on Netlify. The owner reports completing the production Neon migration, restricted runtime grants, deployment and hosted acceptance. The public GitHub `main` contains the guest release in merge commit `ca21c3d` (PR #1). Independent public checks retrieved the guest homepage and a healthy API response. [Release evidence](docs/verification.md#guest-workspace-release)

Guest access lasts up to 90 days and depends on retaining the browser cookie. A different browser or device opens a separate workspace. There is no account recovery or cross-device synchronisation. Notes are stored in PostgreSQL without end-to-end encryption.

## Stack and architecture

Vue 3, Vite and custom CSS provide the JavaScript frontend. The Express 5 REST API targets Node.js 24 LTS. PostgreSQL stores notes through `pg` and parameterised SQL. The frontend and backend share the same validation rules. The conventional server and Netlify function reuse the same Express app factory.

Express sets a host-only HttpOnly cookie and stores only the credential's SHA-256 hash. It scopes every note query to the validated workspace. Guest rows live in `public.guest_workspaces` and `public.workspace_notes`. The original `public.notes` table is preserved for rollback and stays out of the guest API.

## Local setup

Use Node.js 24 LTS (`24.x`) with npm. For database-backed use, you need the approved development PostgreSQL database with verified TLS and separate pooled runtime and direct schema-owner connections. Run these commands from the repository root in Windows Command Prompt.

```cmd
npm ci
if not exist .env copy .env.example .env
notepad .env
```

| Setting | Purpose |
| --- | --- |
| `DATABASE_URL` | Development runtime URL. Use the Neon pooled endpoint. |
| `DATABASE_URL_DIRECT` | Matching Neon direct URL for schema initialisation. |
| `PORT` | Express listening port. Keep the default `3000` with Vite's development proxy. |
| `HOST` | Express binding. Defaults to `127.0.0.1`. Keep the default for the Vite proxy. |
| `ZIXNOTE_GUEST_MODE` | Defaults to `loopback` for local HTTP. Use `https` for a conventional server behind HTTPS termination. |
| `ZIXNOTE_GUEST_ORIGINS` | Optional comma-separated exact HTTP loopback origins. If unset, the allowed hosts are `localhost`, `127.0.0.1` and `[::1]` on ports 3000, 3001 and 5173. Conventional `https` mode requires an explicit HTTPS allowlist. |
| `TEST_DATABASE_URL`, `TEST_DATABASE_HOST`, `TEST_DATABASE_NAME` | Isolated PostgreSQL integration suite, with a separately specified expected hostname and database name. |

Use an explicit PostgreSQL URL with `sslmode=verify-full` and `channel_binding=prefer` where permitted. For example, use the format `postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=verify-full&channel_binding=prefer` with the appropriate pooled or direct host. This `pg` version supports preferred channel binding and rejects `channel_binding=require`. Local entry points load the repository-root `.env` with process variables taking precedence. Keep real environment files outside Git.

Confirm the development target privately, then initialise the schema.

```cmd
npm run db:init
```

The schema command applies the additive migration, verifies the legacy and guest tables in a single transaction and preserves legacy rows. Use it for a clean install or an existing development database. [Migration and least-privilege grants](docs/verification.md#owner-migration-and-grants)

Start the Express development server and the Vite development server together.

```cmd
npm run dev
```

Open http://localhost:5173. Vite forwards relative `/api` requests to Express on http://127.0.0.1:3000. With no database URL, the frontend still loads and readiness and guest setup return controlled HTTP 503 responses.

Stop development with Ctrl+C. Build the frontend and run the conventional production server locally.

```cmd
npm run build
npm start
```

Open http://127.0.0.1:3000 with the local loopback settings. Express serves `frontend/dist` and the same API on that origin. Server startup performs no schema initialisation.

## REST API

| Endpoint | Success |
| --- | --- |
| `GET /api/health` | 200 with `{"status":"ok"}` when the guest tables and required read access are available |
| `POST /api/workspace` | 200 with a nonsecret workspace context. Creates a cookie only when a valid credential is absent |
| `GET /api/notes` | 200 with this workspace’s notes sorted by `updated_at DESC, id DESC` |
| `GET /api/notes/:id` | 200 with one note |
| `POST /api/notes` | 201 with the created note and a `Location` header |
| `PUT /api/notes/:id` | 200 with the updated note |
| `DELETE /api/notes/:id` | 204 with an empty body |

Bootstrap accepts an empty JSON object. For each note request, send the guest cookie and set `X-Zixnote-Workspace-Context` to the `context` value from the bootstrap JSON. The header protects against a stale tab and grants no access on its own. Bootstrap and note writes require an allowed `Origin`. Create and update accept UTF-8 JSON with string `title` and `content` fields. If a write times out, refresh and check the saved notes before repeating it. [API and session contract](docs/specification.md#guest-sessions) · [Making a protected read](docs/verification.md#requests-to-protected-note-endpoints)

## Verification

```cmd
npm test
```

The owner passed all 34 offline tests, the isolated PostgreSQL integration suite and the standard production build. The offline suite covers validation, guest setup, ownership, origin checks, frontend recovery and simulated Netlify events. The owner also reports completing local manual browser acceptance. [Final local evidence](docs/verification.md#final-local-owner-evidence)

To reproduce real PostgreSQL verification, prepare the separate `zixnote-test` database and set `TEST_DATABASE_URL`, `TEST_DATABASE_HOST` and `TEST_DATABASE_NAME` privately. The suite writes and cleans up its fixtures. Verify the target before running it. [Guarded PostgreSQL setup and cleanup](docs/verification.md#isolated-postgresql-integration)

```cmd
npm run test:integration
```

The browser acceptance procedure uses two profiles and the approved development database. [Local browser procedure](docs/verification.md#integrated-owner-acceptance)

## Deployment

Netlify runs `npm run build` from the npm workspace root, publishes `frontend/dist` and routes `/api` and `/api/*` to a Netlify Function that reuses Express through `serverless-http`. The adapter selects `https` and uses the host-only `__Host-zixnote-guest` cookie with `Secure`, `HttpOnly`, `SameSite=Strict` and `Path=/`. Leave `ZIXNOTE_GUEST_MODE` unset on Netlify. Set a separate pooled `DATABASE_URL` in each deploy context, using the Functions scope where available. Production uses the approved `zixnote-prod` runtime URL and the exact origin `https://zixnote.netlify.app`, which is also the fallback when `ZIXNOTE_GUEST_ORIGINS` is unset. Deploy Previews use an approved non-production runtime URL and must set `ZIXNOTE_GUEST_ORIGINS` to the actual preview HTTPS origin, with no trailing slash or path. Production migration and promotion require separate authorisation. [Deployment configuration](docs/verification.md#deployment-configuration) · [Guest release and rollback](docs/verification.md#guest-release-and-rollback)

Docker was intentionally omitted as an optional assessment bonus.

## Development Process

### Keep the local npm cache out of Git

- **Prompt** — “Correct the existing .gitignore to exclude `.npm-cache/`.” (M0.6-R1 extract)
- **AI output** — The AI added the `.npm-cache/` pattern to `.gitignore` after the owner reported the cache as untracked.
- **Modification or verification** — `git check-ignore` confirmed the cache was ignored and that `.env.example` and `package-lock.json` remained trackable. [M0.6 verification log](docs/development-log.md#m06-foundation-and-m06-r1-completion)
- **Reason** — The generated cache stays local while the shared setup example and dependency lockfile remain available to reviewers.

### Count and validate Unicode consistently

- **Prompt** — “Unicode code-point counting rather than UTF-16 code-unit counting.” (Overnight brief extract)
- **AI output** — The shared counter uses `return [...value].length`, and the validator rejects lone surrogates.
- **Modification or verification** — Tests covered exact limits using emoji and multilingual text, a combining sequence and lone surrogates. Raising the title limit from 120 to 121 in an isolated copy caused the boundary assertion to fail. [Overnight verification log](docs/development-log.md#overnight-local-release-candidate)
- **Reason** — A shared code-point rule gives Vue and Express the same limits, and the failing assertion shows the test detects an off-by-one change.
