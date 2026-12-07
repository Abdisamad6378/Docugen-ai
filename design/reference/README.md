# Design Reference: Document Viewer

Captured on 2026-12-02 from the published Figma Make site: https://poem-fresh-68598841.figma.site/

| File | What it is |
|---|---|
| `document-viewer-desktop.png` | Full-page screenshot at 1440px wide |
| `document-viewer-mobile.png` | Full-page screenshot at 390px wide (responsive layout) |
| `document-viewer.html` | Rendered HTML; shows the structure and the Tailwind class names used |
| `styles.css` | Compiled Tailwind v4 CSS from the site (minified; read it for exact values, don't edit it) |

Use these as the visual target when building `client/`. These are build outputs, not editable source. For the source, see `../figma-export/` once the code has been exported from Figma Make.

## Design tokens confirmed from the CSS

- Fonts: **Inter** (400–700) for the UI and **JetBrains Mono** (400–500) for code, loaded from Google Fonts
- Accent: violet `#7C5CFF`; gradient `#B6A1FF` → `#7C5CFF`
- Border radius: `md` 6px, `lg` 8px, `xl` 12px
- Tailwind v4 spacing scale (`--spacing: .25rem`)

## Ideas from this design to keep in the real app

- Sidebar card: "A starting point, not a final word. Review generated content and verify highlighted details before you ship."
- "Proposed architecture · verify against your source" under diagrams
- "⚠ TODO: verify" markers where the AI is unsure
- Footer status: "Edits autosave" and a word count

## Fix when building

- Page title should be "DocuGen", not "Figma Make App"
- Sample env var should be `ANTHROPIC_API_KEY`, not `CLAUDE_API_KEY`
- Node badge: use `Node.js ≥ 22`
- Remove the "Created with Figma Make / Remix" badge (added by Figma's hosting, not part of the design)
