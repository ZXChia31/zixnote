# Zixnote

Zixnote is a text-note management assessment for SuDu AI. The M0.6 foundation contains a Vue 3 frontend, a reusable Express 5 app and shared JavaScript note rules. The frontend displays the development stage and planned note limits. The API health route returns HTTP 503 while database connectivity is pending.

## Local setup

Install Node.js 24 LTS with npm. From the repository root in Windows Command Prompt:

```cmd
npm ci
npm run dev
```

Open http://localhost:5173. Vite serves the frontend on port 5173 and forwards relative `/api` requests to Express on port 3000. Stop the development processes with Ctrl+C before starting the built app.

```cmd
npm run build
npm start
```

Open http://localhost:3000. Express serves the generated files from `frontend/dist`. Use the default port for the development proxy. Express also accepts a `PORT` setting from the process environment.

```cmd
curl.exe -i http://localhost:3000/api/health
curl.exe -i http://localhost:3000/api/unknown
```

Expect HTTP 503 with `SERVICE_UNAVAILABLE` and HTTP 404 with `NOT_FOUND`, respectively. Both responses are JSON with `Cache-Control: no-store`.

The scaffold requires no database credentials. Future local environment-file loading will resolve the repository-root `.env` independently of the working directory. `.env.example` documents the runtime, schema and port settings. Use a separate `TEST_DATABASE_URL` for the isolated test database when database testing is implemented.

## Development Process

Pending. Two or three genuine AI-use examples will be selected from the [development log](docs/development-log.md) for the final submission.

See the [authoritative specification](docs/specification.md) for assessment requirements and acceptance status.
