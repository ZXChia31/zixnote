# Zixnote

Zixnote is a responsive, shared text-note manager built for the SuDu AI full-stack developer internship assessment. Create, read, edit and delete notes from a Vue interface. The editor preserves a draft when a save fails, and deletion requires confirmation. Saved notes appear in last-modified order.

**Shared public demo.** Anyone with access can view, edit or delete shared notes. Use sample content only.

## Stack and architecture

Vue 3, Vite and custom CSS provide the JavaScript frontend. Express 5 serves the REST API on Node.js 24 LTS. PostgreSQL stores notes through `pg` and parameterised SQL. The frontend and backend share the same validation rules. The conventional server and Netlify function reuse the same Express app factory.

## Local setup

Use Node.js 24 with npm and a development PostgreSQL endpoint with verified TLS. Run these commands from the repository root in Windows Command Prompt:

```cmd
npm ci
if not exist .env copy .env.example .env
notepad .env
```

| Setting | Purpose |
| --- | --- |
| `DATABASE_URL` | Development runtime URL. Use the Neon pooled endpoint. |
| `DATABASE_URL_DIRECT` | Matching Neon direct URL for schema initialisation. |
| `PORT` | Express listening port. Defaults to `3000`. Vite's development proxy uses this port. |
| `HOST` | Express binding. Defaults to `127.0.0.1`. Keep the default for the Vite proxy. |
| `TEST_DATABASE_URL`, `TEST_DATABASE_HOST`, `TEST_DATABASE_NAME` | Isolated PostgreSQL integration suite, with a separately specified expected hostname and database name. |

Use an explicit PostgreSQL URL with `sslmode=verify-full`. The driver optionally uses SCRAM channel binding when offered. If a generated URL specifies `channel_binding=require`, the app rejects it because this pg version cannot guarantee strict channel binding. For this assessment, use `channel_binding=prefer` where allowed. Local entry points load the repository-root `.env` with process variables taking precedence. Leave real environment files out of Git.

```cmd
npm run db:init
npm run dev
```

The schema command verifies the resulting `public.notes` layout and constraints before reporting success. Open http://localhost:5173 for development. Express listens on http://127.0.0.1:3000 and Vite forwards relative `/api` requests. Without a database URL, the app starts and the storage API returns controlled HTTP 503 responses.

Stop development with Ctrl+C before running the conventional production server:

```cmd
npm run build
npm start
```

Open http://127.0.0.1:3000. Express serves `frontend/dist` and the same API.

## REST API

| Endpoint | Success |
| --- | --- |
| `GET /api/health` | 200 with `{"status":"ok"}` when `public.notes` can be read |
| `GET /api/notes` | 200 with all notes sorted by `updated_at DESC, id DESC` |
| `GET /api/notes/:id` | 200 with one note |
| `POST /api/notes` | 201 with the created note and a `Location` header |
| `PUT /api/notes/:id` | 200 with the updated note |
| `DELETE /api/notes/:id` | 204 with an empty body |

Create and update accept UTF-8 JSON with string `title` and `content` fields. Note responses contain `id`, `title`, `content`, `created_at` and `updated_at`. Errors contain `error.code`, `error.message` and an optional `error.field`. Updates use last-write-wins. If a write times out, refresh and check the saved notes before repeating it.

## Verification

```cmd
npm test
npm run build
```

All 26 offline tests passed in the independent audit. They cover validation, configuration guards, frontend response and failure handling, Express contracts and synthetic Netlify events. The owner separately verified local Vue CRUD with Neon PostgreSQL and passed the isolated integration suite. The final clean install, remaining browser checks and hosted verification are open. [Verification results and reproduction steps](docs/verification.md)

## Deployment preparation

The Netlify configuration builds from the repository root, publishes `frontend/dist` and rewrites `/api` traffic to the shared Express function. Verify Node.js 24 for the build and runtime. Give the function the pooled URL of a separate, sample-only production Neon database after applying the schema. Deployment and the public URL are pending. [Deployment checklist](docs/verification.md#hosted-feasibility)

## Development Process

1. **Keep the local npm cache out of Git.** M0.6-R1 asked to “Correct the existing .gitignore to exclude `.npm-cache/`.” The AI added the `.npm-cache/` pattern after the owner reported that Git listed the cache as untracked. `git check-ignore` verified the pattern and confirmed that the environment example and root lockfile remained trackable. Keeping the cache local leaves generated content out of Git.
2. **Count and validate Unicode consistently.** The overnight prompt required “Unicode code-point counting rather than UTF-16 code-unit counting.” The shared AI-generated counter uses `return [...value].length` and the validator rejects lone surrogates. Tests exercised exact limits with emoji and multilingual text, a combining sequence and lone surrogates. An isolated copy with the title limit raised to 121 failed the boundary assertion. This verifies that the test catches a change that would alter the frontend and backend limits.
