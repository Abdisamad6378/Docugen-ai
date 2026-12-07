# DocuGen

AI documentation generator. Paste code or point at a public GitHub repo, and DocuGen uses Claude to write a README, API reference, setup guide and architecture overview that you can preview, edit, revise section by section, and download as Markdown.

Capstone project, December 2026. See [PLANNING.md](PLANNING.md) for the plan and [design/](design/) for the Figma design.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19 + Vite, Tailwind CSS v4, React Router 7, Monaco editor, react-markdown, Mermaid |
| Backend | Node.js + Express 5 |
| Database | PostgreSQL (Supabase in production) via Prisma 6 |
| AI | Anthropic API, Claude Haiku 5.5 (`claude-haiku-5-5`), streamed to the browser over server-sent events |
| Auth | JWT + bcrypt |
| Hosting | Vercel (two projects: `client/` and `server/`) |

## Project structure

```
client/                 React app
  src/pages/            Landing, AuthPage, Dashboard, NewProject, ProjectView
  src/components/       UI kit, Markdown renderer, Mermaid diagrams, toasts
  src/lib/              API client (incl. streaming), auth context, constants
server/                 Express API
  prisma/schema.prisma  User, Project, SourceFile, Document
  src/routes/           auth, projects (incl. /generate stream), documents, github
  src/services/         ai.js (all Claude calls), prompts.js, github.js, usage.js
design/                 Figma prompts and design reference screenshots
```

## Running locally

Prerequisites: Node.js 22+ and a PostgreSQL database (local, or a free Supabase project).

```bash
# 1. Backend
cd server
cp .env.example .env        # then fill in DATABASE_URL, DIRECT_URL, ANTHROPIC_API_KEY, JWT_SECRET
npm install
npm run db:migrate          # creates the tables
npm run dev                 # http://localhost:3000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173 (forwards /api to the backend)
```

## Environment variables (server)

| Name | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string (Supabase pooled, port 6543, `?pgbouncer=true`) |
| `DIRECT_URL` | yes | Direct Postgres connection (port 5432), used by `prisma migrate` |
| `ANTHROPIC_API_KEY` | yes | Anthropic API key |
| `CLAUDE_MODEL` | no | Defaults to `claude-haiku-5-5` |
| `JWT_SECRET` | yes | Long random string for signing login tokens |
| `CLIENT_URL` | yes in prod | Frontend URL(s) allowed by CORS, comma-separated |
| `GITHUB_TOKEN` | no | Raises the GitHub API limit from 60 to 5,000 requests/hour |
| `DAILY_GENERATION_LIMIT` | no | AI generations per user per day (default 20) |

Client: `VITE_API_URL`, the deployed API URL. Leave it empty locally.

## API

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/auth/signup` | Create an account |
| `POST` | `/api/auth/login` | Log in, returns a JWT |
| `GET` | `/api/auth/me` | Current user + today's usage |
| `GET` | `/api/projects` | List your projects |
| `POST` | `/api/projects` | Create a project from pasted code |
| `POST` | `/api/projects/github` | Create a project from selected files of a public repo |
| `GET` | `/api/projects/:id` | Project with file list and documents |
| `DELETE` | `/api/projects/:id` | Delete a project |
| `POST` | `/api/projects/:id/generate` | Generate one document (streams server-sent events) |
| `PUT` | `/api/documents/:id` | Save edits |
| `POST` | `/api/documents/:id/revise` | Rewrite one `##` section with AI |
| `POST` | `/api/github/preview` | List a repo's files with a suggested selection |
