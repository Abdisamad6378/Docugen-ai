# DocuGen: Figma AI Design Prompts

How to use: paste the **main prompt** into Figma AI (Figma Make / First Draft) first, then send each **screen prompt** one at a time in the same file so it reuses the same colors and components.

Time limit: no more than half a day on design. The MVP must be deployed by **Dec 7**.

---

## 1. Main prompt (paste first)

```
Design a web app called "DocuGen", an AI documentation generator for developers. Users paste code or enter a public GitHub repo URL, and AI writes a README, API reference, setup guide and architecture overview, which they can preview, edit and download as Markdown.

Audience: software developers, students and bootcamp graduates. Should feel like a modern developer tool, in the style of Linear, Vercel and GitHub: clean, minimal, fast, professional. No stock-photo look and no cartoon illustrations.

Visual style:
- Dark mode first. Background #0A0A0B, surfaces #141416, cards #1C1C1F, borders #2A2A2E (1px, subtle)
- Primary accent: violet #7C5CFF (hover #6A4BEB); success #22C55E; warning #F59E0B; error #EF4444
- Text: primary #EDEDEF, secondary #A1A1AA, muted #71717A
- Fonts: Inter for the interface; JetBrains Mono for code, file paths and filenames
- Type scale: 32/24/20/16/14/12 px; body 14px; line-height 1.5
- 8px spacing grid; border radius 8px for inputs and buttons, 12px for cards
- Lucide-style 1.5px line icons
- Subtle shadows only; small violet glow on the main CTA
- Layout grid: 1440px desktop frame, max content width 1200px, 12 columns, 24px gutters

Components to create and reuse (as a component set):
- Buttons: primary, secondary (outline), ghost, destructive; sizes sm/md/lg; loading state with spinner
- Text input, URL input with GitHub icon prefix, password input with show/hide, select dropdown
- Segmented control (e.g. Brief / Standard / Comprehensive)
- Checkbox chips for doc types (README, API Reference, Setup Guide, Architecture)
- Tabs (underline style)
- Project card (name, source badge "Pasted" or "GitHub", language badge, doc count, last updated, overflow menu)
- Badges for status: Generating (violet pulse), Ready (green), Failed (red)
- Toast notifications (success / error)
- Empty state block (icon, title, one line of text, CTA)
- Code block with line numbers and a copy button
- Top navbar: logo "DocuGen" (simple document + sparkle mark), nav links, user avatar menu

Style should be easy to build with Tailwind CSS and React.
```

---

## 2. Screen prompts (send one at a time)

### Landing page

```
Create the landing page for DocuGen.
- Navbar: logo left; "Features", "How it works", "GitHub" links; "Log in" ghost button and "Get started" primary button right.
- Hero: headline "Docs your code deserves, in seconds." Subheadline: "Paste code or drop a GitHub link. DocuGen uses AI to write your README, API reference and setup guide." Two CTAs: "Generate docs free" (primary) and "View example" (secondary).
- Hero visual: split-panel mockup. Left shows a code editor with a small Express.js file; right shows the generated, rendered README with headings, a table and a code block. A thin violet arrow with a sparkle icon between them.
- "How it works": three steps in cards with numbers: 1 Paste code or GitHub URL, 2 Choose doc types and detail level, 3 Edit, copy or download Markdown.
- Features grid (6 cards): README generation, API reference, Setup guides, Architecture overview with diagrams, Edit and revise sections with AI, Export as Markdown.
- Footer: logo, "Built with Claude", GitHub link, copyright 2026.
```

### Sign up / Log in

```
Create Sign up and Log in screens for DocuGen.
- Centered card (400px wide) on the dark background with a faint violet radial gradient behind it.
- Logo on top, title "Create your account" / "Welcome back".
- Sign up fields: Name, Email, Password (with strength hint). Log in fields: Email, Password.
- Full-width primary button; link to switch between Sign up and Log in.
- Show an error state variant: red border on the email field with message "An account with this email already exists."
```

### Dashboard (project history)

```
Create the Dashboard screen for DocuGen (logged-in).
- Navbar with logo, "Dashboard" active, user avatar menu.
- Header row: title "Your projects", subtitle "12 projects", search input, and a primary button "+ New project".
- Grid of project cards (3 columns): e.g. "invoice-api" (GitHub, JavaScript, 3 docs, updated 2h ago), "study-buddy" (GitHub, TypeScript), "auth-utils.js" (Pasted, JavaScript), "ml-pipeline" (Python).
- Small usage indicator in the header: "Generations today: 4 / 20" with a thin progress bar.
- Also create an empty-state variant: illustration-free icon, "No projects yet", "Paste some code or import a GitHub repo to generate your first docs.", CTA "+ New project".
```

### New project (input screen)

```
Create the "New project" screen for DocuGen.
- Page title "New project", project name input at top.
- Tabs: "Paste code" | "GitHub repo".
- Paste code tab: a large dark code editor area (Monaco/VS Code look, line numbers, JetBrains Mono) with a language dropdown above it (JavaScript selected). Show sample Express.js route code inside.
- GitHub repo tab (separate variant): URL input "https://github.com/username/repo" with "Fetch files" button. Below, a file tree panel listing included files with checkboxes and sizes (src/index.js 2.1 KB, src/routes/auth.js 3.4 KB...), greyed-out excluded items (node_modules, package-lock.json) labelled "skipped", and a summary bar "18 files · 64 KB of 150 KB limit" with a progress bar.
- Right sidebar (sticky, 320px) "Generation options": doc type checkbox chips (README and API Reference selected), Detail level segmented control (Brief / Standard / Comprehensive), Audience segmented control (Beginner / Experienced), and a full-width primary button "Generate documentation" with a sparkle icon.
- Error variant for the GitHub tab: "This repo is too large (412 KB). Deselect some files to stay under 150 KB."
```

### Generating (loading state)

```
Create the "Generating" state for DocuGen.
- Same layout as the document viewer, with a progress panel showing each selected doc type as a row: README ✓ Done, API Reference (spinner) "Writing…", Setup Guide (queued).
- Main area shows Markdown text appearing live (streaming) with a blinking cursor at the end, plus skeleton lines below.
- Small note: "Usually takes 10–30 seconds."
```

### Document viewer / editor (main screen)

```
Create the Document viewer screen for DocuGen, the most important screen.
- Top bar: back arrow, project name "invoice-api", GitHub badge with repo link, buttons on the right: "Regenerate" (secondary), "Copy" (ghost), "Download .md" (primary).
- Left sidebar (240px): project files list (collapsed tree) and below it the list of generated documents: README, API Reference, Setup Guide, Architecture, with the active one highlighted.
- Main area with a toggle "Preview | Edit | Split".
  - Preview: nicely rendered Markdown, with H1 title, badges row, headings, paragraph text, a table of endpoints (Method, Path, Description, with colored GET/POST pills), code blocks with copy buttons, and a Mermaid-style architecture diagram (boxes and arrows: Client → Express API → PostgreSQL, Express API → Claude API).
  - Split variant: Markdown source editor on the left (mono font), live preview on the right.
- Hovering a section heading shows a small floating action "✨ Revise section". Show a popover variant: textarea "How should AI change this section?", placeholder "Make it more beginner-friendly", buttons "Cancel" / "Revise".
- Bottom-right toast: "Changes saved".
- Show a small "⚠ TODO: verify" inline marker style for content the AI is unsure about.
```

### Mobile (optional, last)

```
Create mobile (390px) versions of the Dashboard and Document viewer for DocuGen. The sidebar becomes a bottom sheet with the document list; actions go into a top-right overflow menu; Preview/Edit toggle stays at the top.
```

---

## Tips

- **If Figma AI ignores the colors**, paste the hex codes again in that screen's prompt.
- **Treat the result as a reference, not final code.** Build it in React + Tailwind. These values map to Tailwind's theme config:

```js
// tailwind.config.js -> theme.extend
colors: {
  bg: '#0A0A0B', surface: '#141416', card: '#1C1C1F', border: '#2A2A2E',
  primary: { DEFAULT: '#7C5CFF', hover: '#6A4BEB' },
  success: '#22C55E', warning: '#F59E0B', danger: '#EF4444',
  text: { DEFAULT: '#EDEDEF', secondary: '#A1A1AA', muted: '#71717A' },
},
fontFamily: { sans: ['Inter', 'sans-serif'], mono: ['JetBrains Mono', 'monospace'] },
```
