# DocuGen — AI Documentation Generator

**One-liner:** Paste code or point at a public GitHub repo, and DocuGen uses Claude to generate a README, API reference, setup guide, and architecture overview you can edit and export as Markdown.

**Deadline:** Graduation — December 12, 2026 (planning started December 1).

---

## The Problem

Developers put off writing documentation, so most projects have docs that are thin, out of date or missing. Bootcamp and portfolio projects are especially bad: great code, a one-line README. DocuGen turns existing code into a solid first draft of docs in under a minute.

## Why the AI Is Central (Not Decorative)

Without Claude, the app does nothing. The AI:
- **Analyzes code**: finds functions, classes, routes, exports and their parameters
- **Infers architecture**: works out how files and modules relate and describes the data flow
- **Writes docs**: README, API reference, setup guide
- **Creates examples**: realistic usage examples for each public function/endpoint
- **Revises sections**: "make this more beginner-friendly", "add error-handling examples"

---

## User Stories

1. As a developer, I want to **paste a code snippet or file** so that AI generates documentation for it instantly.
2. As a developer, I want to **enter a public GitHub repo URL** so that AI documents my whole project without copy-pasting files.
3. As a developer, I want to **choose which doc types to generate** (README, API reference, setup guide, architecture) so that I only get what I need.
4. As a developer, I want to **choose the level of detail** (brief / standard / comprehensive) and audience (beginner / experienced) so that the docs fit my readers.
5. As a developer, I want to **preview the docs as rendered Markdown and edit them** so that I can fix anything the AI got wrong.
6. As a developer, I want to **ask AI to revise one section** so that I don't have to regenerate everything.
7. As a developer, I want to **download the docs as a `.md` file or copy them** so that I can drop them straight into my repo.
8. As a developer, I want to **see my past projects and their generated docs** so that I can come back to them later.
9. As a developer, I want to **sign up and log in** so that my projects stay private to me.

---

## Feature List

### Must-Have (MVP)
- [ ] Auth: signup / login with JWT (bcrypt password hashing)
- [ ] Code input via Monaco editor (paste code, choose language)
- [ ] Public GitHub repo import by URL (GitHub REST API, no OAuth)
  - Filter to source files only (skip `node_modules`, lockfiles, binaries, `dist`, images)
  - Hard limits: about 40 files, about 150 KB total; show the user which files were included
- [ ] Doc generation with Claude: README + API reference (at least)
- [ ] Options: doc types to generate, detail level
- [ ] Rendered Markdown preview (`react-markdown` + syntax highlighting)
- [ ] Edit generated Markdown and save it
- [ ] Download as `.md` / copy to clipboard
- [ ] Project history list (dashboard)
- [ ] Loading state + friendly errors (rate limits, repo too large, invalid URL)

### Nice-to-Have
- [ ] Streaming generation (text appears as Claude writes it)
- [ ] Setup guide + architecture overview doc types
- [ ] Architecture diagram as a Mermaid block inside the docs
- [ ] "Revise this section" with a custom instruction
- [ ] Audience setting (beginner / experienced)
- [ ] Doc version history (keep previous generations)
- [ ] File picker: let the user tick or untick repo files before generating

### Stretch Goals
- [ ] GitHub OAuth: private repos
- [ ] Open a pull request that adds the generated README to the repo
- [ ] Large-repo support: summarize each file first, then document from the summaries
- [ ] Regenerate docs automatically when the repo changes (webhook)
- [ ] Export to PDF / HTML docs site
- [ ] Shareable public link for a project's docs
- [ ] Inline JSDoc / docstring generation written back into the code

---

## Tech Stack

| Layer      | Technology                              | Why |
|------------|-----------------------------------------|-----|
| Frontend   | React (Vite) + Tailwind CSS             | Familiar from the course, fast to build |
| Code input | `@monaco-editor/react`                  | VS Code's editor, with syntax highlighting built in |
| Markdown   | `react-markdown` + `remark-gfm` + `react-syntax-highlighter` | Renders tables and code blocks in the docs |
| Backend    | Express + Node.js                       | Familiar; keeps the API key off the client |
| Database   | PostgreSQL on Supabase (database only; no Supabase Auth/SDK) | Free tier, managed, web table viewer; standard Postgres so it's portable |
| ORM        | Prisma                                  | Familiar, type-safe, easy migrations |
| AI         | Anthropic API (`@anthropic-ai/sdk`), Claude Haiku 5.5 (`claude-haiku-5-5`) | About $0.01 per doc even for a large repo, so $5 of credit lasts through graduation; reads code well; large context fits whole small repos. Model name comes from the `CLAUDE_MODEL` env var, so upgrading is a one-line change |
| GitHub     | GitHub REST API (`/repos/{owner}/{repo}/git/trees`, `/contents`) | Fetching public repos needs no OAuth; an optional token raises rate limits |
| Auth       | JWT + bcrypt                            | Simple, already learned |
| Deployment | Vercel Hobby: two projects, `client/` (Vite) and `server/` (Express) | Completely free, deploys from git, Express runs with no extra config |

**New technologies:** Monaco and the GitHub API. Both are small, well-documented libraries, so the risk is low.

**Cost:** Hosting and the database are $0. The only paid part is the Anthropic API: $5 of prepaid credit on Claude Haiku 5.5 ($0.10 / $0.50 per million input/output tokens), which comes to about 500 large-repo generations. Set a spend limit in the Anthropic Console and test with small inputs.

**Deployment notes:**
- `server/` exports the Express `app` (no `app.listen` in production) so Vercel can run it
- `DATABASE_URL` = Supabase pooled string (port 6543, `?pgbouncer=true`); `DIRECT_URL` = direct string (port 5432) for migrations
- Run `prisma migrate deploy` locally against Supabase, not during the Vercel build; the build runs `prisma generate`
- Client: `VITE_API_URL` env var; `vercel.json` rewrite of all routes to `/index.html` for React Router
- Server env: `DATABASE_URL`, `DIRECT_URL`, `ANTHROPIC_API_KEY`, `CLAUDE_MODEL=claude-haiku-5-5`, `JWT_SECRET`, `CLIENT_URL` (for CORS), `GITHUB_TOKEN` (optional)
- Supabase free projects pause after about 7 days of no activity, so open the app regularly after graduation

---

## Database Schema

```text
User
  - id            (Int, PK)
  - email         (String, unique)
  - name          (String)
  - passwordHash  (String)
  - createdAt     (DateTime)

Project
  - id            (Int, PK)
  - userId        (Int, FK -> User, cascade delete)
  - name          (String)
  - sourceType    (String: "paste" | "github")
  - repoUrl       (String, optional)
  - language      (String, optional)       // primary language
  - detailLevel   (String: "brief" | "standard" | "comprehensive")
  - createdAt     (DateTime)
  - updatedAt     (DateTime)

SourceFile
  - id            (Int, PK)
  - projectId     (Int, FK -> Project, cascade delete)
  - path          (String)                 // e.g. "src/routes/auth.js"
  - content       (Text)
  - sizeBytes     (Int)

Document
  - id            (Int, PK)
  - projectId     (Int, FK -> Project, cascade delete)
  - type          (String: "readme" | "api_reference" | "setup_guide" | "architecture")
  - content       (Text)                   // Markdown
  - version       (Int, default 1)
  - createdAt     (DateTime)
  - updatedAt     (DateTime)
```

Relationships: User 1→N Project; Project 1→N SourceFile; Project 1→N Document.

---

## API Endpoints (draft)

```text
POST   /api/auth/signup
POST   /api/auth/login
GET    /api/auth/me

GET    /api/projects                      list user's projects
POST   /api/projects                      create from pasted code
POST   /api/projects/github               create from repo URL (fetch + filter files)
GET    /api/projects/:id                  project + files + docs
DELETE /api/projects/:id

POST   /api/projects/:id/generate         body: { types[], detailLevel } -> generates Documents
PUT    /api/documents/:id                 save manual edits
POST   /api/documents/:id/revise          body: { section, instruction }   (nice-to-have)
```

## AI Design Notes

- **All AI calls live in one file** (`server/src/services/ai.js`, `generateDoc(files, docType, options)`), so the model or provider can be swapped in one place.
- **One Claude call per doc type**, so each prompt stays focused, a failure only affects one doc, and the results can stream into separate tabs.
- **Prompt input:** the file tree first, then each file wrapped as `<file path="...">...</file>`.
- **System prompt rules:** document only what is actually in the code; never invent endpoints or env vars; mark anything uncertain with `<!-- TODO: verify -->`.
- **Size guard:** estimate tokens before calling (about 4 chars per token); reject or trim anything over budget, with a clear message.
- **Cost guard:** limit generations per user per day (e.g. 20) so a public demo can't burn the API budget.
- **The API key stays only on the server** (`ANTHROPIC_API_KEY` in the server project's Vercel env vars, never in `client/`).

---

## Timeline (Dec 1 – Dec 12)

| Day | Date   | Goal |
|-----|--------|------|
| 1   | Dec 1  | Planning (this doc), repo setup, Vite + Express scaffold, Supabase DB, Prisma schema |
| 2   | Dec 2  | Auth (signup/login/JWT), protected routes, basic layout |
| 3   | Dec 3  | Paste-code flow: Monaco → save project → Claude README generation → preview |
| 4   | Dec 4  | API reference generation, doc-type/detail options, tabs per document |
| 5   | Dec 5  | GitHub import: URL parsing, tree fetch, file filtering, limits |
| 6   | Dec 6  | Edit + save, download `.md`, copy, dashboard/history |
| 7   | Dec 7  | **Deploy MVP** (Vercel client + Vercel server); fix production bugs |
| 8   | Dec 8  | Nice-to-haves: streaming, setup guide, architecture + Mermaid |
| 9   | Dec 9  | Section revise, error/empty states, UI polish |
| 10  | Dec 10 | Testing with real repos (including my own capstone), prompt tuning |
| 11  | Dec 11 | README for DocuGen itself (generated by DocuGen!), demo video, screenshots |
| 12  | Dec 12 | Graduation demo |

The rule: **the MVP must be deployed by Dec 7.** Nothing from the nice-to-have list until then.

---

## Definition of Done (MVP)

A new user can:
1. Sign up and log in on the deployed site
2. Paste a JS/Python file **or** enter a public GitHub URL
3. Click "Generate" and get a README and an API reference that are accurate for that code
4. Preview, edit and save the Markdown
5. Download it as `.md`
6. Log out, log back in, and find the project in their history

…and the app handles a too-large repo, an invalid URL and an API error without crashing.

## Demo Script Idea

Enter DocuGen's own GitHub URL live, generate its docs, and show that the README in the repo was written by the app itself.
