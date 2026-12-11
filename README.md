# DocuGen

**AI-powered documentation for your code.** Paste a file or point DocuGen at a public GitHub repository, and it writes a README, an API reference, a setup guide and an architecture overview using Claude. You watch each document stream in live, then preview it, edit it, ask the AI to rewrite any single section, and download the result as Markdown.

> **New to DocuGen?** The [User Manual](MANUAL.md) walks through every feature step by step.
>
> Capstone project, December 2026. See [PLANNING.md](PLANNING.md) for the original plan and [design/](design/) for the Figma design work.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [How it works](#how-it-works)
  - [System overview](#system-overview)
  - [The user journey](#the-user-journey)
  - [Importing code from GitHub](#importing-code-from-github)
  - [Generating a document](#generating-a-document)
  - [Prompt design](#prompt-design)
  - [Revising a single section](#revising-a-single-section)
  - [Editing and autosave](#editing-and-autosave)
  - [Authentication](#authentication)
  - [Daily usage limits](#daily-usage-limits)
  - [Error handling](#error-handling)
- [Data model](#data-model)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [API reference](#api-reference)
- [Deployment](#deployment)
- [Limits at a glance](#limits-at-a-glance)
- [Security notes](#security-notes)
- [Known limitations and next steps](#known-limitations-and-next-steps)

---

## Features

- **Two ways to add code:** paste a snippet with a language picker, or enter a public GitHub URL and choose which files to include from a pre-selected list.
- **Four document types:**
  | Type | File | What it covers |
  |---|---|---|
  | README | `README.md` | Purpose, features, tech stack, quick start, usage, structure |
  | API Reference | `API_REFERENCE.md` | Every HTTP endpoint, or every exported function/class, with params, responses and errors |
  | Setup Guide | `SETUP.md` | Prerequisites, install, env vars, database, dev/test/build, troubleshooting |
  | Architecture | `ARCHITECTURE.md` | Components, data flow, external services, design decisions, plus a Mermaid diagram |
- **Live streaming:** text appears word by word as Claude writes it, through server-sent events.
- **Tunable output:** choose a detail level (*Brief*, *Standard*, *Comprehensive*) and an audience (*Beginner*, *Experienced*).
- **Honest output:** the AI is told never to invent endpoints, env vars or commands, and to flag anything it can't confirm with a `⚠ TODO: verify` marker.
- **Section-level AI revision:** hover any `##` heading, type an instruction ("add a curl example", "make this shorter"), and only that section is rewritten.
- **Built-in editor:** Preview, Edit (Monaco) and Split views, with autosave.
- **Rendered diagrams:** Mermaid code blocks render as diagrams in the preview.
- **Export:** copy to clipboard or download as a `.md` file.
- **Accounts and dashboard:** sign up, keep all your projects, regenerate documents at any time (each regeneration bumps the document's version number).
- **Fair-use limits:** a per-user daily generation quota, shown in the header.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router 7 |
| Editor and rendering | Monaco editor (`@monaco-editor/react`), `react-markdown` + `remark-gfm`, Mermaid 11, `lucide-react` icons |
| Backend | Node.js 22+, Express 5 (ES modules) |
| Database | PostgreSQL (Supabase in production) through Prisma 6 |
| AI | Anthropic API via `@anthropic-ai/sdk`, default model Claude Haiku 5.5 (`claude-haiku-5-5`) |
| Auth | JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` password hashing |
| Hosting | Vercel (two projects: `client/` and `server/`) |

---

## How it works

### System overview

```mermaid
flowchart LR
    U[Browser<br/>React + Vite SPA] -- "REST + JWT" --> API[Express API]
    U -- "POST /generate<br/>(server-sent events)" --> API
    API -- Prisma --> DB[(PostgreSQL<br/>Supabase)]
    API -- "Messages API<br/>(streaming)" --> C[Anthropic<br/>Claude]
    API -- "REST API + raw files" --> GH[GitHub]
```

The app is split into two independent packages:

- **`client/`** is a single-page React app. It never talks to Claude or GitHub directly; every request goes to the API with the user's JWT in the `Authorization` header. In development, Vite forwards `/api/*` to `http://localhost:3000`, so no CORS setup is needed locally.
- **`server/`** is an Express API. It owns all secrets (database URL, Anthropic key, GitHub token), validates every input, checks that every project and document belongs to the logged-in user, and is the only place that calls external services.

### The user journey

1. **Sign up or log in** (`/signup`, `/login`). New users land straight on the *New project* page.
2. **Create a project** (`/new`): pick *Paste code* or *GitHub*, choose which of the four documents to generate, a detail level and an audience.
3. **Generation starts automatically.** The *New project* page creates the project, then navigates to `/projects/:id` with the chosen document types in the router state. The project page picks them up and generates them one after another, streaming each into the preview.
4. **Review and refine:** switch between documents in the sidebar, edit in Monaco, revise a section with AI, or regenerate a document with different settings.
5. **Export:** copy or download each document as Markdown.
6. **Come back later:** the dashboard (`/dashboard`) lists every project with its file count and which documents exist.

### Importing code from GitHub

Importing a repo happens in two steps, so the user can see and adjust what will be sent to the AI before anything is saved.

**Step 1: preview** (`POST /api/github/preview`, see `server/src/services/github.js`)

1. The URL is parsed. `https://github.com/owner/repo`, `.git` URLs, `/tree/...` URLs and plain `owner/repo` all work.
2. The repo's metadata is fetched to find its default branch and main language. Private repos are rejected.
3. The full file tree is fetched in one call (`git/trees/<branch>?recursive=1`).
4. Every file is classified:
   - **Ignored folders** such as `node_modules`, `.git`, `dist`, `build`, `vendor`, `.venv`, `target` and `.github` are skipped entirely.
   - **Skipped files:** lockfiles, minified files, non-code files, and files over 50 KB.
   - **Eligible files:** source code (`.js`, `.ts`, `.py`, `.go`, `.java`, `.rs`, `.prisma`, `.sql` and more) and key project files (`package.json`, `requirements.txt`, `Dockerfile`, `.env.example`, `Makefile` and so on).
5. A default selection is built by ranking eligible files:
   1. Key project files near the root
   2. Files in core folders (`src`, `app`, `lib`, `routes`, `services`, `models`...) or at the root
   3. Everything else
   4. Tests

   Within each rank, shallower paths come first. Files are then selected in that order until either 40 files or 150 KB total is reached.
6. The client shows the eligible files with checkboxes (pre-ticked according to the default selection), a running size total, and the list of what was skipped and why.

**Step 2: create** (`POST /api/projects/github`)

The server doesn't trust the client's selection. It fetches the repo listing again, checks that every selected path is eligible and that the totals are within limits, then downloads each file from `raw.githubusercontent.com` and stores the contents as `SourceFile` rows. Later generations read the code from the database, so they never hit GitHub again.

Without a `GITHUB_TOKEN`, GitHub allows 60 API requests per hour per server IP. Each preview or import uses 2 requests, so setting a token (5,000 per hour) is recommended in production.

### Generating a document

Generation is the core of the app. The flow is:

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Express API
    participant D as PostgreSQL
    participant C as Claude

    B->>A: POST /api/projects/:id/generate { type, detailLevel?, audience? }
    A->>D: Load project + source files (owned by user)
    A->>D: Use one generation from today's quota
    A-->>B: 200 text/event-stream
    A->>C: messages.stream(system prompt, code [cached], task)
    loop as Claude writes
        C-->>A: text delta
        A-->>B: event: delta  { text }
    end
    A->>D: Upsert Document (version + 1 if it exists)
    A-->>B: event: done  { document }
```

Step by step (`server/src/routes/projects.js` and `server/src/services/ai.js`):

1. **Validate and authorize.** The document type must be one of the four known types, and the project must belong to the user. If a new detail level or audience is sent, it's saved on the project first.
2. **Use one generation from the quota.** This happens *before* the stream opens, so an over-quota request gets a normal `429` JSON error.
3. **Open the stream.** The response switches to `text/event-stream`, with buffering disabled so chunks reach the browser immediately.
4. **Call Claude.** The request has three parts:
   - the **system prompt** (DocuGen's role, accuracy rules and formatting rules),
   - the **source code**, rendered as a file tree plus `<file path="...">` blocks and marked with `cache_control: ephemeral`,
   - the **task prompt** for this document type, detail level and audience.

   Because the code block is identical across all four document types, **prompt caching** means generating the second, third and fourth document for a project reads the code at about 10% of the normal input cost.
5. **Forward deltas.** Each `text_delta` from Claude is sent to the browser as an `event: delta` message.
6. **Post-process.** If the model wrapped the whole document in a ```` ```markdown ```` fence, the fence is removed. If the output hit the token limit, a `⚠ TODO: verify` note saying it was cut off is appended. If the model refused, a `422` is returned.
7. **Save.** The document is upserted on the unique `(projectId, type)` pair. Regenerating replaces the content and increments `version`.
8. **Finish.** An `event: done` carries the saved document, then the stream closes.

**Cancellation and refunds.** If the user leaves the page mid-generation, the browser closes the connection, the server notices and aborts the Claude request, so no more tokens are spent. If an error happens *before any text arrived*, the generation is refunded to the user's quota. Once text has streamed, the generation counts.

**Stream format.** Each event is a standard SSE frame:

```text
event: delta
data: {"text":"## Quick start\n\n"}

event: done
data: {"document":{"id":12,"projectId":4,"type":"readme","content":"...","version":2,...}}

event: error
data: {"message":"The AI service is busy right now. Please try again in a minute.","status":429}
```

The browser can't use `EventSource` here because it only supports `GET` and can't send an `Authorization` header. Instead, `streamGenerate()` in `client/src/lib/api.js` reads the `fetch` response body with a `ReadableStream` reader and parses the frames itself.

### Prompt design

All prompts are in `server/src/services/prompts.js`, and **every** Claude call goes through `server/src/services/ai.js`, so changing the model or provider only touches one file.

- **System prompt:** Claude acts as a technical writer. *Accuracy matters more than completeness*: document only what is actually in the code, never invent endpoints, functions, options, env vars, commands or file names, and mark anything unverifiable with `**⚠ TODO: verify** <what to check>`. Output is plain GitHub-flavored Markdown with one `#` title and `##` main sections, with no preamble and no wrapping fence.
- **Task prompts:** each document type has its own instructions (for example, the API reference starts with a summary table of endpoints, the setup guide's env var table must come only from variables the code actually reads, and the architecture overview must include one Mermaid flowchart).
- **Modifiers:** the chosen detail level and audience add one sentence each, such as *"Be comprehensive: cover edge cases, options and examples in depth"* or *"The reader is a beginner developer: explain terms briefly and do not skip steps."*

The consistent `##` structure isn't just for looks. It's what makes section-level revision possible.

### Revising a single section

In the preview, every `##` heading shows a **Revise with AI** button on hover. When the user submits an instruction:

1. The client sends `POST /api/documents/:id/revise` with `{ heading, instruction }`.
2. The server finds that section in the stored Markdown with `findSection()` (`server/src/lib/markdown.js`). A section runs from its `##` heading up to the next `#` or `##` heading. Headings inside fenced code blocks are ignored, so a `## ` inside a code sample doesn't break things.
3. Claude receives the code (cached again), the **whole** document for context, the section to rewrite and the instruction, and returns only the rewritten section.
4. If the reply is missing its `##` heading, the server adds it back, so the section can still be found and revised again later.
5. The section is spliced back into the document with `replaceSection()`, saved, and returned.

A revision uses one generation from the daily quota and is refunded if the AI call fails.

### Editing and autosave

The project page has three views:

| View | What you see |
|---|---|
| **Preview** | Rendered Markdown with syntax-highlighted code, copy buttons on code blocks, Mermaid diagrams and section revise buttons |
| **Edit** | Monaco editor with the raw Markdown |
| **Split** | Editor and live preview side by side |

Edits are saved automatically **1 second** after you stop typing (`PUT /api/documents/:id`). The header shows *Saved* or *Unsaved*, and any pending edit is saved when you leave the page. While a document is streaming, editing and revising are turned off and Mermaid rendering is paused until the text is complete.

Mermaid is loaded with a dynamic `import()` the first time a diagram is shown, so its large bundle doesn't slow down the first page load. If a diagram fails to parse, the raw code block is shown instead.

### Authentication

- **Sign up** checks the name, a valid email and a password of at least 8 characters, then stores a bcrypt hash (cost 10). Emails are trimmed and lowercased.
- **Log in** returns a JWT signed with `JWT_SECRET`, valid for **7 days**. Its `sub` claim is the user ID.
- The client keeps the token in `localStorage` (`docugen_token`) and sends it as `Authorization: Bearer <token>`.
- `requireAuth` middleware verifies the token on every protected route and puts `req.userId` on the request.
- Every project and document query is scoped to `userId`, so asking for someone else's project returns `404`, not `403`, and doesn't reveal that it exists.
- If any request returns `401`, the client clears the token and fires a `docugen:unauthorized` event. The auth context listens for it and logs the user out, and route guards send them to `/login`, remembering where they were going.

### Daily usage limits

Each user gets `DAILY_GENERATION_LIMIT` (default **20**) AI calls per UTC day. Both generations and section revisions count. Implementation (`server/src/services/usage.js`):

- The `User` row stores `generationsToday` and `generationsResetAt`. If the last reset was on an earlier UTC day, the counter is reset to 0.
- Using a generation is **atomic**: a single `UPDATE ... WHERE generationsToday < limit` increments the counter. If no row matched, the limit was reached and a `429` is returned. Two requests at the same moment can't both slip past the limit.
- Failed calls are refunded (see above).
- `GET /api/auth/me` returns `{ used, limit }`, which the header's usage meter displays.

### Error handling

- Route handlers throw `HttpError(status, message)` (`server/src/lib/errors.js`). Express 5 passes errors from async handlers to the central error handler in `server/src/app.js`, which turns them into `{ "error": "..." }` JSON.
- The error handler also covers oversized bodies (`413`, the JSON body limit is 1 MB), invalid JSON (`400`) and an unreachable database (`503`). Anything else is logged and returned as a generic `500`.
- Anthropic SDK errors are turned into messages users can understand by `toHttpError()`: bad API key → `500` "not configured correctly", rate limit → `429` "busy, try again in a minute", input too large → `400` "try fewer files", network trouble → `503`.
- The client shows errors as toasts or inline messages. A network failure shows *"Can't reach the server."*

---

## Data model

```mermaid
erDiagram
    User ||--o{ Project : owns
    Project ||--o{ SourceFile : contains
    Project ||--o{ Document : has

    User {
        int id PK
        string email UK
        string name
        string passwordHash
        int generationsToday
        datetime generationsResetAt
        datetime createdAt
    }
    Project {
        int id PK
        int userId FK
        string name
        string sourceType "paste | github"
        string repoUrl "nullable"
        string language "nullable"
        string detailLevel "brief | standard | comprehensive"
        string audience "beginner | experienced"
        datetime createdAt
        datetime updatedAt
    }
    SourceFile {
        int id PK
        int projectId FK
        string path
        string content
        int sizeBytes
    }
    Document {
        int id PK
        int projectId FK
        string type "readme | api_reference | setup_guide | architecture"
        string content
        int version
        datetime createdAt
        datetime updatedAt
    }
```

- Deleting a user deletes their projects, and deleting a project deletes its files and documents (`onDelete: Cascade`).
- `Document` has a unique constraint on `(projectId, type)`, so a project has at most one document of each type. Regenerating updates it in place.
- The schema is in `server/prisma/schema.prisma`, and the first migration is in `server/prisma/migrations/`.

## Project structure

```text
.
├── client/                       React single-page app
│   ├── index.html
│   ├── vite.config.js            React + Tailwind plugins, /api proxy for dev
│   ├── vercel.json               SPA rewrite: every path serves index.html
│   ├── public/favicon.svg
│   └── src/
│       ├── main.jsx              Router, AuthProvider and ToastProvider setup
│       ├── App.jsx               Routes and the RequireAuth / GuestOnly guards
│       ├── index.css             Tailwind v4 theme (Inter, JetBrains Mono, violet accent)
│       ├── lib/
│       │   ├── api.js            fetch wrapper, token store, SSE stream parser
│       │   ├── auth.jsx          Auth context: user, usage, login/signup/logout
│       │   └── constants.js      Doc types, detail levels, audiences, languages, limits
│       ├── components/
│       │   ├── ui.jsx            Button, Input, Select, Badge, Segmented, EmptyState...
│       │   ├── AppHeader.jsx     Top bar with usage meter and user menu
│       │   ├── Markdown.jsx      Markdown renderer with code copy and section revise
│       │   ├── Mermaid.jsx       Diagram renderer, loaded only when needed
│       │   └── Toast.jsx         Toast notifications
│       └── pages/
│           ├── Landing.jsx       Marketing page
│           ├── AuthPage.jsx      Login and signup
│           ├── Dashboard.jsx     Project list
│           ├── NewProject.jsx    Paste / GitHub input and generation options
│           └── ProjectView.jsx   File tree, doc tabs, streaming, editor, export
├── server/                       Express API
│   ├── prisma/
│   │   ├── schema.prisma         User, Project, SourceFile, Document
│   │   └── migrations/
│   └── src/
│       ├── index.js              Entry point: checks env, starts the server locally
│       ├── app.js                Express app: CORS, JSON, routes, error handler
│       ├── middleware/auth.js    signToken() and requireAuth
│       ├── lib/
│       │   ├── prisma.js         Shared Prisma client
│       │   ├── errors.js         HttpError and helpers
│       │   └── markdown.js       Find / get / replace "## " sections
│       ├── routes/
│       │   ├── auth.js           signup, login, me
│       │   ├── projects.js       CRUD + streaming /generate
│       │   ├── documents.js      save edits, revise a section
│       │   └── github.js         repo preview
│       └── services/
│           ├── ai.js             All Claude calls, streaming, error mapping
│           ├── prompts.js        System prompt, doc-type tasks, revise prompt
│           ├── github.js         Repo parsing, file filtering and ranking, downloads
│           └── usage.js          Daily quota: use, refund, reset
├── design/                       Figma prompts and design reference screenshots
└── PLANNING.md                   Project plan
```

---

## Getting started

### Prerequisites

- **Node.js 22 or newer** (both packages declare `"engines": { "node": ">=22" }`; the dev server uses Node's built-in `--env-file` and `--watch`)
- **A PostgreSQL database:** local Postgres or a free [Supabase](https://supabase.com) project
- **An Anthropic API key** from [console.anthropic.com](https://console.anthropic.com)

### 1. Clone

```bash
git clone https://github.com/Abdisamad6378/Docugen-ai.git
cd Docugen-ai
```

### 2. Backend

```bash
cd server
cp .env.example .env     # fill in DATABASE_URL, DIRECT_URL, ANTHROPIC_API_KEY, JWT_SECRET
npm install              # also runs "prisma generate"
npm run db:migrate       # creates the tables
npm run dev              # API on http://localhost:3000
```

To create a strong `JWT_SECRET`:

```bash
openssl rand -hex 32
```

Using **local Postgres** instead of Supabase? Set `DATABASE_URL` and `DIRECT_URL` to the same connection string, for example `postgresql://postgres:postgres@localhost:5432/docugen`.

Check that the API is running:

```bash
curl http://localhost:3000/api/health
# {"ok":true}
```

### 3. Frontend (in a second terminal)

```bash
cd client
npm install
npm run dev              # app on http://localhost:5173
```

Leave `VITE_API_URL` empty for local development. Vite forwards `/api` requests to the backend.

Open http://localhost:5173, create an account and generate your first docs.

---

## Environment variables

### Server (`server/.env`)

| Name | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | | Postgres connection string used by the app. On Supabase, use the pooled connection (port `6543`) with `?pgbouncer=true`. |
| `DIRECT_URL` | Yes | | Direct Postgres connection (port `5432`), used by `prisma migrate`. |
| `ANTHROPIC_API_KEY` | Yes | | Anthropic API key. Never commit it. |
| `CLAUDE_MODEL` | No | `claude-haiku-5-5` | Claude model used for every AI call. |
| `GEMINI_API_KEY`, `GROQ_API_KEY`, `CEREBRAS_API_KEY`, `MISTRAL_API_KEY`, `OPENROUTER_API_KEY` | No | | Free AI providers. DocuGen tries every configured one in order and falls back automatically when one runs out of quota, errors or stalls. |
| `GEMINI_MODELS` (and `GROQ_MODELS`, etc.) | No | built-in list | Comma-separated models to try for that provider; on Gemini's free tier each model has its own quota. |
| `AI_ORDER` | No | `anthropic,gemini,groq,cerebras,mistral,openrouter` | Order in which providers are tried. |
| `AI_API_KEY` / `AI_PRESET` / `AI_MODEL` | No | | Older single-key setup, still supported. |
| `JWT_SECRET` | Yes | | Long random string used to sign login tokens. |
| `CLIENT_URL` | In production | `http://localhost:5173` | Frontend origin(s) allowed by CORS, comma-separated. Trailing slashes are ignored. |
| `GITHUB_TOKEN` | No | | Raises the GitHub API limit from 60 to 5,000 requests/hour. No scopes are needed for public repos. |
| `DAILY_GENERATION_LIMIT` | No | `20` | AI generations + revisions allowed per user per UTC day. |
| `PORT` | No | `3000` | Local server port (not used on Vercel). |

The server prints a warning at startup if `DATABASE_URL` or `JWT_SECRET` is missing.

### Client (`client/.env`)

| Name | Required | Description |
|---|---|---|
| `VITE_API_URL` | In production | URL of the deployed API with no trailing slash, e.g. `https://docugen-api.vercel.app`. Leave it empty in development. |

## Available scripts

**Server** (`cd server`)

| Script | What it does |
|---|---|
| `npm run dev` | Starts the API with `.env` loaded and restarts on file changes |
| `npm start` | Starts the API (production) |
| `npm run build` | Runs `prisma generate` |
| `npm run db:migrate` | Creates and applies migrations in development (`prisma migrate dev`) |
| `npm run db:deploy` | Applies existing migrations to a production database (`prisma migrate deploy`) |
| `npm run db:studio` | Opens Prisma Studio to browse the data |

**Client** (`cd client`)

| Script | What it does |
|---|---|
| `npm run dev` | Starts the Vite dev server |
| `npm run build` | Builds the app into `client/dist/` |
| `npm run preview` | Serves the production build locally |

---

## API reference

Base URL: `/api`. All request and response bodies are JSON unless noted. Protected routes need `Authorization: Bearer <token>`. Errors always look like `{ "error": "Human-readable message" }`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | No | Health check, returns `{ "ok": true }` |
| `POST` | `/auth/signup` | No | Create an account |
| `POST` | `/auth/login` | No | Log in |
| `GET` | `/auth/me` | Yes | Current user and today's usage |
| `GET` | `/projects` | Yes | List your projects |
| `POST` | `/projects` | Yes | Create a project from pasted code |
| `POST` | `/projects/github` | Yes | Create a project from selected files of a public repo |
| `GET` | `/projects/:id` | Yes | One project with its file list and documents |
| `DELETE` | `/projects/:id` | Yes | Delete a project and everything in it |
| `POST` | `/projects/:id/generate` | Yes | Generate one document (server-sent events) |
| `PUT` | `/documents/:id` | Yes | Save edits to a document |
| `POST` | `/documents/:id/revise` | Yes | Rewrite one `##` section with AI |
| `POST` | `/github/preview` | Yes | List a repo's files with a suggested selection |

<details>
<summary><strong>Request and response details</strong></summary>

#### `POST /auth/signup`

```json
{ "name": "Ada", "email": "ada@example.com", "password": "at-least-8-chars" }
```

`201` → `{ "token": "<jwt>", "user": { "id", "email", "name", "createdAt" } }`
Errors: `400` invalid input, `409` email already registered.

#### `POST /auth/login`

```json
{ "email": "ada@example.com", "password": "..." }
```

`200` → same shape as signup. `401` on wrong email or password.

#### `GET /auth/me`

`200` → `{ "user": { ... }, "usage": { "used": 3, "limit": 20 } }`

#### `GET /projects`

`200` → `{ "projects": [ { ...project, "_count": { "files": 12 }, "documents": [ { "type": "readme" } ] } ] }`, newest activity first.

#### `POST /projects`

```json
{
  "name": "My API",
  "code": "const express = require('express') ...",
  "language": "javascript",
  "fileName": "server.js",
  "detailLevel": "standard",
  "audience": "experienced"
}
```

`fileName` is optional (defaults to `main.<ext>` for the language). `detailLevel` and `audience` are optional. Code is limited to 150 KB.
`201` → `{ "project": { ... } }`

#### `POST /github/preview`

```json
{ "repoUrl": "https://github.com/owner/repo" }
```

`200` →

```json
{
  "owner": "owner", "repo": "repo", "branch": "main",
  "repoUrl": "https://github.com/owner/repo",
  "language": "JavaScript", "description": "...",
  "files":   [ { "path": "src/index.js", "size": 2048, "selected": true } ],
  "skipped": [ { "path": "node_modules/", "size": null, "reason": "ignored folder" } ],
  "truncated": false,
  "limits": { "maxFiles": 40, "maxTotalBytes": 153600, "maxFileBytes": 51200 }
}
```

Errors: `400` bad URL or private repo, `404` repo not found, `429` GitHub rate limit.

#### `POST /projects/github`

```json
{
  "repoUrl": "https://github.com/owner/repo",
  "paths": ["package.json", "src/index.js"],
  "name": "Optional name (defaults to the repo name)",
  "detailLevel": "comprehensive",
  "audience": "beginner"
}
```

`201` → `{ "project": { ... } }`. The selection is checked again on the server against the same limits.

#### `GET /projects/:id`

`200` → `{ "project": { ..., "files": [ { "id", "path", "sizeBytes" } ], "documents": [ ... ] } }`. File contents are not included.

#### `DELETE /projects/:id`

`204` with no body.

#### `POST /projects/:id/generate`

```json
{ "type": "readme", "detailLevel": "brief", "audience": "beginner" }
```

`type` is one of `readme`, `api_reference`, `setup_guide`, `architecture`. Options are optional and are saved on the project.
Response: `text/event-stream` with `delta`, `done` and `error` events (see [Generating a document](#generating-a-document)). Validation and quota errors (`400`, `404`, `429`) come back as normal JSON before the stream starts.

#### `PUT /documents/:id`

```json
{ "content": "# New markdown..." }
```

`200` → `{ "document": { ... } }`. Max 200 KB.

#### `POST /documents/:id/revise`

```json
{ "heading": "Quick start", "instruction": "Add a Docker option" }
```

`heading` is the text of the `##` heading without the `## `. `instruction` can be up to 1,000 characters.
`200` → `{ "document": { ... } }` with the updated content. `404` if the section isn't found, `429` if the daily limit is reached.

</details>

---

## Deployment

DocuGen is deployed as **two Vercel projects** from the same repository.

### API (`server/`)

1. Create a Vercel project with **Root Directory** set to `server`.
2. Add every server environment variable listed above. Set `CLIENT_URL` to the frontend's production URL.
3. Deploy. `src/index.js` exports the Express app. When the `VERCEL` environment variable is present it doesn't call `app.listen()`, so Vercel runs the app as a serverless function. The shared Prisma client is reused across warm invocations.
4. Apply migrations to the production database from your machine:

   ```bash
   cd server
   DATABASE_URL="<prod pooled url>" DIRECT_URL="<prod direct url>" npm run db:deploy
   ```

> On Supabase, use the **pooled** URL (port `6543`, `?pgbouncer=true`) for `DATABASE_URL`. Serverless functions open many short-lived connections, and the pooler stops them from using up the database's connection limit.

### Frontend (`client/`)

1. Create a second Vercel project with **Root Directory** set to `client` (framework preset: Vite).
2. Set `VITE_API_URL` to the API project's URL.
3. Deploy. `client/vercel.json` rewrites every path to `index.html`, so links like `/projects/12` work on refresh.

> Generation streams for as long as Claude takes to write the document. Make sure the API function's maximum duration on your Vercel plan is long enough for comprehensive documents.

## Limits at a glance

| Limit | Value | Where it's set |
|---|---|---|
| Files per GitHub import | 40 | `server/src/services/github.js` (`LIMITS`) |
| Total code per project | 150 KB | `LIMITS.maxTotalBytes` |
| Single GitHub file | 50 KB | `LIMITS.maxFileBytes` |
| Saved document size | 200 KB | `server/src/routes/documents.js` |
| Revise instruction | 1,000 characters | `server/src/routes/documents.js` |
| JSON request body | 1 MB | `server/src/app.js` |
| AI calls per user per day | 20 (configurable) | `DAILY_GENERATION_LIMIT` |
| Max output per AI call | 16,000 tokens | `server/src/services/ai.js` |
| Login session | 7 days | `server/src/middleware/auth.js` |
| Autosave delay | 1 second | `client/src/pages/ProjectView.jsx` |

The client copies some of these limits in `client/src/lib/constants.js` so it can show them in the UI. Keep the two in sync.

## Security notes

- Secrets live only on the server. `.env` files are gitignored, and only `.env.example` files with placeholder values are committed.
- Passwords are hashed with bcrypt and never returned. API responses contain only `id`, `email`, `name` and `createdAt`.
- Every database query for projects and documents is filtered by the logged-in user.
- GitHub selections are checked again on the server, so a modified client can't import files that aren't allowed or go over the size limits.
- CORS only allows the origins listed in `CLIENT_URL`.
- User code is sent to the Anthropic API to generate documentation. Don't import code that you're not allowed to share with a third-party service.

## Known limitations and next steps

- **Public GitHub repos only.** Private repos would need GitHub OAuth.
- **No automated tests yet.** Good first candidates: `lib/markdown.js` section parsing, `services/github.js` filtering and ranking, and the usage counter.
- **The JWT is kept in `localStorage`.** That's simple, but an httpOnly cookie would protect it better against XSS.
- **No document history.** `version` counts regenerations, but older content isn't kept.
- **One file per paste.** Pasting several files would need a multi-file editor.
