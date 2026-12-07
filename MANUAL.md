# DocuGen User Manual

This manual explains how to use DocuGen, from creating an account to downloading finished documentation. It's written for people **using** the app. For installing, running or deploying DocuGen yourself, see the [README](README.md).

---

## Contents

1. [What DocuGen does](#1-what-docugen-does)
2. [Creating an account and logging in](#2-creating-an-account-and-logging-in)
3. [Finding your way around](#3-finding-your-way-around)
4. [Creating a project](#4-creating-a-project)
   - [Option A: paste code](#option-a-paste-code)
   - [Option B: import a GitHub repository](#option-b-import-a-github-repository)
   - [Choosing documents and options](#choosing-documents-and-options)
5. [Watching your documents generate](#5-watching-your-documents-generate)
6. [The project page](#6-the-project-page)
7. [Reviewing a document](#7-reviewing-a-document)
8. [Editing a document](#8-editing-a-document)
9. [Revising a section with AI](#9-revising-a-section-with-ai)
10. [Generating more documents or regenerating one](#10-generating-more-documents-or-regenerating-one)
11. [Copying and downloading](#11-copying-and-downloading)
12. [Managing projects](#12-managing-projects)
13. [Your daily generation allowance](#13-your-daily-generation-allowance)
14. [Tips for better results](#14-tips-for-better-results)
15. [Troubleshooting](#15-troubleshooting)
16. [Frequently asked questions](#16-frequently-asked-questions)
17. [Quick reference](#17-quick-reference)

---

## 1. What DocuGen does

DocuGen reads your source code and writes a first draft of its documentation using AI (Anthropic's Claude). It can write four kinds of document:

| Document | Saved as | Best for |
|---|---|---|
| **README** | `README.md` | The front page of a project: what it is, its features, tech stack, quick start, usage and folder structure |
| **API Reference** | `API_REFERENCE.md` | Every HTTP endpoint (method, path, request, response, errors), or for libraries, every exported function and class |
| **Setup Guide** | `SETUP.md` | Step-by-step instructions from a fresh clone to a running app, including environment variables and troubleshooting |
| **Architecture** | `ARCHITECTURE.md` | How the pieces fit together and how data flows, with a diagram |

> **A starting point, not a final word.** DocuGen documents only what it can see in your code. Where it can't confirm something (for example how you deploy, or what a setting is for), it adds a **⚠ TODO: verify** note instead of guessing. Always review the output before you publish it.

---

## 2. Creating an account and logging in

### Sign up

1. On the home page, click **Get started**.
2. Enter your **name**, **email** and a **password** of at least 8 characters. Use the eye icon to show or hide the password.
3. Click **Create account**.

You're logged in straight away and taken to the **New project** page, so you can start on your first project.

### Log in

1. Click **Log in** and enter your email and password.
2. You're taken to your dashboard, or back to the page you were trying to open.

### Staying logged in and logging out

- You stay logged in on that browser for **7 days**. After that you'll be asked to log in again, and your projects are still there.
- To log out, click your initials in the top-right corner and choose **Log out**.

---

## 3. Finding your way around

Every page after you log in has the same header:

| Header item | What it does |
|---|---|
| **DocuGen logo** | Takes you to the dashboard |
| **Dashboard** | Your list of projects |
| **Generations today** meter | How many AI generations you've used today out of your daily allowance (see [section 13](#13-your-daily-generation-allowance)) |
| **Your initials** (top-right) | Account menu with your name and **Log out** |

The main pages are:

- **Dashboard** (`/dashboard`): all your projects.
- **New project** (`/new`): add code and start generating.
- **Project page** (`/projects/…`): read, edit, revise and export a project's documents.

---

## 4. Creating a project

A **project** is a collection of code plus the documents DocuGen writes about it. To create one, click **New project** on the dashboard.

At the top of the page, enter a **Project name** (for example `invoice-api`). Then choose where your code comes from, using the two tabs: **Paste code** or **GitHub repo**.

### Option A: paste code

Use this for a single file or a snippet.

1. Make sure the **Paste code** tab is selected.
2. Pick the **language** from the drop-down above the editor (JavaScript, TypeScript, Python, Java, Go, Ruby, PHP, C#, Rust, Kotlin, Swift, SQL or Shell). This sets syntax highlighting and helps the AI.
3. Replace the example code in the editor with your own. The editor works like a normal code editor: paste, type, undo and so on.
4. The size of your code is shown above the editor. The limit is **150 KB**.

> The editor starts with a small example (a to-do list API). If you just want to see how DocuGen works, give the project a name and generate docs for the example.

### Option B: import a GitHub repository

Use this to document a whole project. The repository must be **public**.

1. Select the **GitHub repo** tab.
2. Paste the repository's address, for example `https://github.com/username/repo`. You can also type just `username/repo`.
3. Click **Fetch files**.

DocuGen reads the repository and shows a list of files:

- **Ticked files** are the ones that will be sent to the AI. DocuGen picks a sensible selection for you: project files like `package.json` first, then the main source folders (`src`, `lib`, `routes` and so on), and tests last.
- **Click any file** to tick or untick it.
- **Reset selection** goes back to DocuGen's suggested selection. **Clear** unticks everything.
- **Greyed-out, crossed-out files** were skipped automatically, with the reason shown, for example:
  - *ignored folder*: folders like `node_modules`, `dist`, `build` or `.git`
  - *lockfile*: `package-lock.json`, `yarn.lock` and similar
  - *minified*: `.min.js` and `.min.css` files
  - *not source code*: images, fonts, data files and so on
  - *file too large*: single files over 50 KB

At the bottom of the list, a bar shows how many files you've chosen and their total size. You can choose up to **40 files** and **150 KB** in total. If you go over, the count or size turns red and you'll need to untick some files.

If you leave the project name empty, the repository's name is used.

> **Which files should I pick?** The AI writes better documentation when it sees the files that define how your project works: entry points (`index.js`, `main.py`, `app.js`), route or controller files, models or the database schema, and configuration (`package.json`, `.env.example`, `Dockerfile`). Tests and very large generated files add little.

### Choosing documents and options

On the right side of the page is the **Generation options** panel.

**Documents:** click the document types you want. A tick shows which are selected. README and API Reference are selected by default.

**Detail level:**

| Option | Result |
|---|---|
| **Brief** | Only the essentials, in short sections |
| **Standard** | Thorough but not exhaustive (default) |
| **Comprehensive** | In-depth coverage with edge cases, options and more examples |

**Audience:**

| Option | Result |
|---|---|
| **Beginner** | Explains terms and doesn't skip steps |
| **Experienced** | Concise, skips the basics (default) |

Under the button you'll see how many generations this will use, for example *"Uses 2 of your 18 remaining generations today."* Each selected document uses one.

When you're ready, click **Generate documentation**. If the button is greyed out, a short message under it tells you what's missing, such as *"Give your project a name."* or *"Select at least one file."*

---

## 5. Watching your documents generate

After you click **Generate documentation**, DocuGen saves your project (and downloads the files, for GitHub imports) and opens the project page.

- The documents are written **one at a time**, in the order README → API Reference → Setup Guide → Architecture.
- You can **watch the text appear live** as the AI writes it.
- Documents still waiting show *"Waiting for the documents before it to finish…"*
- Each document usually takes from a few seconds to a minute, depending on how much code there is and the detail level.

While a document is being written you can't edit or revise it. That's available as soon as it's finished.

> **Leaving the page stops generation.** If you close the tab or go back to the dashboard while a document is being written, that document is stopped and not saved. Documents that already finished are kept. You can generate the rest later from the project page.

If a document fails, a red message explains why, and you can click **Try again**.

---

## 6. The project page

The project page has two main areas.

### Left sidebar: Project explorer

- **Back to dashboard** link.
- **Project files:** the files DocuGen used, grouped by folder. Click a folder to expand it. Hover a file to see its size.
- **Generated documents:** one entry per document type. Click one to open it. The icon next to it shows its state:

  | Icon | Meaning |
  |---|---|
  | Green dot | Ready |
  | Violet dot | Ready and currently open |
  | Spinner | Being written now |
  | *queued* | Waiting for the documents before it to finish |
  | **+** | Not generated yet |
  | Red warning icon | Generation failed |

- A reminder card: *"A starting point, not a final word. Review generated content and verify highlighted details before you ship."*

### Main area: the document

The toolbar above the document has:

- The file name (for example `README.md`).
- The view switch: **Preview**, **Edit** and **Split** (see [section 8](#8-editing-a-document)).
- **Regenerate**, **Copy** and **Download .md** buttons.

The bottom bar shows the save status and the document's **word count**.

---

## 7. Reviewing a document

**Preview** shows the document as it will look on GitHub:

- Headings, lists, tables, links and formatting.
- **Code blocks** are syntax-highlighted and have a **Copy** button.
- **Diagrams:** the Architecture document includes a flowchart, which is drawn as a diagram. If a diagram can't be drawn, its source code is shown instead.
- **⚠ TODO: verify** notes mark things the AI couldn't confirm from your code. Check each one, then either fix the text or delete the note.

### A good review checklist

- [ ] Every command (install, run, build) actually works.
- [ ] The environment variables listed are the real ones.
- [ ] Endpoints, function names and parameters match the code.
- [ ] Every **⚠ TODO: verify** note has been handled.
- [ ] Nothing private (internal URLs, real keys) has ended up in the text.

---

## 8. Editing a document

Use the view switch in the toolbar:

| View | Use it to |
|---|---|
| **Preview** | Read the formatted result |
| **Edit** | Change the raw Markdown in a code editor |
| **Split** | Edit on the left and see the result on the right as you type |

### Saving

You don't need to save. **Edits save automatically** about one second after you stop typing. The bottom bar shows:

| Status | Meaning |
|---|---|
| **Unsaved changes** | You've typed something that hasn't been saved yet |
| **Saving…** | Saving now |
| **Saved · Edits autosave** | Everything is saved |
| **Save failed** (red) | The save didn't go through. Keep the tab open and edit again to retry |

If you leave the page right after typing, your last change is still saved.

### Markdown basics

If you're new to Markdown, these cover most needs:

````markdown
# Title
## Section heading
**bold**, *italic*, `inline code`
- bullet point
1. numbered step
[link text](https://example.com)

```bash
npm install
```
````

> Keep main sections as `## ` headings. That's what the **Revise section** button attaches to.

---

## 9. Revising a section with AI

You can ask the AI to rewrite **one section** without touching the rest of the document.

1. Open the document in **Preview**.
2. Hover over a main section heading (a `##` heading). A **Revise section** button appears on the right. On smaller screens it's always visible.
3. Click it. A dialog opens showing which section you're revising.
4. Type what you want changed, or click one of the suggestions:
   - *Make it more beginner-friendly*
   - *Make it shorter*
   - *Add a code example*
   - *Add error handling details*
5. Click **Revise**. After a few seconds, the section is replaced and you'll see *"Section revised"*.

The AI still has your code and the rest of the document, so the rewritten section stays consistent with both.

**Good instructions are specific:**

| Less helpful | More helpful |
|---|---|
| "Make it better" | "Add a curl example for each endpoint" |
| "More detail" | "Explain what each environment variable is used for" |
| "Fix this" | "The port is 8080, not 3000. Update the commands" |

Notes:

- Each revision uses **one generation** from your daily allowance. If it fails, it's given back.
- Instructions can be up to 1,000 characters.
- Revisions work on `##` sections only. To change the title or a smaller sub-section, revise the `##` section it belongs to, or edit it by hand.
- If you've renamed a heading by hand, wait until it shows **Saved** before revising it.

---

## 10. Generating more documents or regenerating one

### A document you haven't generated yet

Click it in the **Generated documents** list (it has a **+** icon). The main area shows:

- **Detail level** and **Audience** switches, so you can choose different settings for this document.
- A **Generate** button, for example **Generate Setup Guide**.

### Regenerating an existing document

Click **Regenerate** in the toolbar to have the AI write the document again from scratch.

> **Regenerating replaces the current version, including your edits.** DocuGen asks you to confirm first. If you've made edits you want to keep, copy or download the document before regenerating.

Each generation or regeneration uses one generation from your allowance.

---

## 11. Copying and downloading

With a document open:

- **Copy** puts the whole Markdown on your clipboard, ready to paste into GitHub, a wiki or an editor.
- **Download .md** saves the file with its standard name: `README.md`, `API_REFERENCE.md`, `SETUP.md` or `ARCHITECTURE.md`.

To add the docs to your repository, put the downloaded files in your project (usually the root folder, or a `docs/` folder) and commit them.

The copy and download include your latest edits, even ones that haven't finished saving.

---

## 12. Managing projects

The **dashboard** shows all your projects, most recently updated first. Each card shows:

- The project name, with a GitHub icon or a paste icon depending on the source.
- Badges for the source (**GitHub** or **Pasted**) and the language.
- How many documents and files it has.
- When it was last updated.

**Search:** type in **Search projects** to filter by name.

**Open:** click a card.

**Delete:** click the **⋯** button on a card and choose **Delete**, then confirm. This permanently deletes the project, its files and all its documents. **It can't be undone.**

> **Changing a project's code:** projects can't be edited after they're created. If your code changes, create a new project with the updated code, then delete the old one if you like.

---

## 13. Your daily generation allowance

To keep usage fair, each account has a daily allowance of AI generations (20 by default, though the person running DocuGen may set a different number).

- **What counts:** generating a document, regenerating one, and revising a section each use **one**.
- **What doesn't count:** viewing, editing, copying, downloading and deleting are free.
- **Failed generations are refunded** if the AI didn't produce anything.
- **Reset:** the count goes back to zero at **midnight UTC** every day.
- The **Generations today** meter in the header shows how many you've used.

When you run out, you'll see *"You've used all 20 generations for today."* Your projects and documents are still there, and you can keep editing, copying and downloading.

On the New project page, the **Generate documentation** button is disabled if you've selected more documents than you have generations left.

---

## 14. Tips for better results

1. **Give it the important files.** Entry points, routes, models and `package.json` (or the equivalent) matter most. A focused selection of 10–20 key files often works better than 40 loosely related ones.
2. **Include `.env.example`** if you have one. It helps the Setup Guide list your environment variables accurately.
3. **Comments help.** The AI reads your code comments, so a short comment on a tricky function improves its documentation.
4. **Match the settings to the reader.** Use *Beginner* + *Comprehensive* for a public open-source project, and *Experienced* + *Brief* for internal notes.
5. **Generate everything in one go.** When you generate several documents for the same project, DocuGen reuses its reading of your code, so later documents are faster and cheaper.
6. **Fix with Revise, polish by hand.** Use **Revise section** for bigger rewrites and the editor for small corrections.
7. **Always check the TODOs.** The **⚠ TODO: verify** notes show you exactly where to look.

---

## 15. Troubleshooting

| Message or problem | What it means | What to do |
|---|---|---|
| *Repository not found. Check the URL and make sure the repo is public.* | The address is wrong or the repo is private | Check the spelling. Only public repos are supported |
| *Private repositories are not supported yet.* | The repo is private | Make it public, or paste the important files instead |
| *Enter a GitHub URL like https://github.com/owner/repo* | The address isn't in a recognized format | Use the full GitHub address or `owner/repo` |
| *GitHub rate limit reached. Try again in a few minutes.* | GitHub is limiting requests | Wait a few minutes and try again |
| *The selection is too large…* / file count in red | Over 150 KB or 40 files | Untick some files: tests, large data files or less important folders |
| *This repo is very large; GitHub only returned part of its file list.* | Some files may be missing from the list | Paste the files you need instead, or accept the partial list |
| *That's too much code…* | Pasted code is over 150 KB | Paste only the most important parts |
| *You've used all … generations for today.* | Daily allowance used up | Wait until midnight UTC. Editing and exporting still work |
| *The AI service is busy right now. Please try again in a minute.* | The AI provider is temporarily overloaded | Wait a minute, then click **Try again** |
| *The AI service rejected this request. The code may be too large; try fewer files.* | The request was too big for the AI | Create a new project with fewer files |
| *Couldn't find the "…" section in this document.* | The heading was changed or removed | Wait until the document shows **Saved**, then try again |
| *Your session has expired. Please log in again.* | Your 7-day login ended | Log in again. Your work is safe |
| *Can't reach the server.* | Network problem, or the server is down | Check your connection and refresh |
| Document ends with *"This document was cut off because it reached the length limit."* | The document was very long | Regenerate with **Standard** or **Brief**, or with fewer files |
| A diagram shows as code instead of a picture | The AI produced a diagram with a syntax error | Fix it in **Edit** view, or revise that section with "Fix the Mermaid diagram" |
| **Save failed** in the bottom bar | An edit didn't save | Keep the tab open, check your connection, then type again to retry |

---

## 16. Frequently asked questions

**Is my code stored?**
Yes. The files you paste or select are saved with your project so documents can be generated and revised later. They're visible only to your account, and deleting the project deletes them.

**Is my code sent anywhere else?**
To write the documentation, your code is sent to Anthropic's Claude AI service. Don't use DocuGen with code you're not allowed to share with a third-party service.

**Can other users see my projects?**
No. Every project is private to the account that created it.

**Is the generated documentation always correct?**
No. It's a strong first draft. DocuGen is told to document only what's in your code and to flag uncertain points with **⚠ TODO: verify**, but you should still review it.

**Can I get older versions of a document back?**
No. Regenerating replaces the document. Download a copy first if you want to keep it.

**Can I add or remove files after creating a project?**
Not yet. Create a new project with the files you want.

**Which languages are supported?**
Pasting offers JavaScript, TypeScript, Python, Java, Go, Ruby, PHP, C#, Rust, Kotlin, Swift, SQL and Shell. GitHub import also recognizes Vue, Svelte, Dart, C/C++, GraphQL, Prisma and more.

**Can I document a private repository?**
Not by URL. You can paste its most important files instead.

---

## 17. Quick reference

| I want to… | Do this |
|---|---|
| Start a new project | Dashboard → **New project** |
| Document a GitHub repo | New project → **GitHub repo** tab → paste URL → **Fetch files** |
| Choose which docs to write | Tick them under **Documents** in Generation options |
| Make docs shorter or longer | **Detail level**: Brief / Standard / Comprehensive |
| Write for newcomers | **Audience**: Beginner |
| Edit a document | Toolbar → **Edit** or **Split** (autosaves) |
| Rewrite one section | Preview → hover a heading → **Revise section** |
| Write a missing document | Sidebar → click the doc with **+** → **Generate** |
| Start a document over | Toolbar → **Regenerate** (replaces your edits) |
| Export | Toolbar → **Copy** or **Download .md** |
| Find a project | Dashboard → **Search projects** |
| Delete a project | Dashboard → **⋯** on the card → **Delete** |
| See my remaining generations | **Generations today** meter in the header |
| Log out | Your initials (top-right) → **Log out** |
