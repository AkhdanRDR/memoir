# Memoir

A local-first personal knowledge base, spatial red-string Idea Board, and instant capture tool built as an installable Progressive Web App (PWA).

All notes, folders, and tags live directly in your browser via IndexedDB—no account, no backend, and full offline support.

## Features

- **Markdown Editor & Live Preview** — Write in GitHub-Flavored Markdown (`remark-gfm`) with debounced auto-save and instant flush when leaving or hiding the tab.
- **Note Linking & Autocomplete** — Connect ideas using `[[Note Title]]`, internal Markdown links (`[label](note:Note Title)` or `[label](#Note Title)`), and inline `#tags`, complete with keyboard-navigable suggestion popovers.
- **Red-String Idea Board** — Spatial dot-grid pinboard that visualizes direct links as curved red strings and shared tags as dashed blue lines. Drag cards to organize, zoom, auto-arrange, and toggle between **Global** and current folder/view scope.
- **Nested Folders & Quick Access** — Organize notes into arbitrarily nested folders with breadcrumb navigation, a `..` parent jump, and one-click filters for **Inbox**, **Pinned**, and **Favorites**.
- **Quick Capture & Web Share Target** — Capture notes or URLs in seconds via `Ctrl/Cmd + K` (or the mobile **New** button). Automatically detects HTTP(S) URLs, extracts domains and `#tags`, adds items to your Inbox, and supports Android/PWA share sheets and app shortcuts (`/?capture=1`).
- **Offline-First PWA & JSON Backups** — Requests persistent browser storage, caches assets for offline use, supports native app installation, and includes full JSON export/import.

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Installation & Development

```bash
git clone https://github.com/AkhdanRDR/memoir.git
cd memoir
npm install
npm run dev
```

Open the local URL shown in the terminal (typically `http://localhost:5173`).

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server with HMR |
| `npm run build` | Type-check with TypeScript and build the production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the repository |

## How to Use

### 1. Creating & Editing Notes
- Click **+ Note** in the sidebar to create a note in the current folder (or automatically flagged for the active view—Inbox, Pinned, or Favorites).
- Changes auto-save after a short pause; the header indicator displays `SYNC` while saving and `READY` when stored.
- Use the **Preview** button to render GitHub-Flavored Markdown. Clicking internal `note:` or `#Title` links jumps straight to the referenced note.
- On mobile or desktop, use the bottom `[[ ]]` and `# tag` buttons to quickly trigger link or tag autocomplete.

### 2. Quick Capture & Inbox Triage
- Press `Ctrl + K` (or `Cmd + K` on macOS) anywhere to open Quick Capture, or tap **New** in the mobile bottom bar.
- Type a thought, add `#tags`, or paste a URL—links are automatically tagged with `#link` and titled by domain.
- Use the **`- [ ]`** and **`# Tag`** helper buttons inside the modal to insert checklist items or tags at the cursor.
- Click **Full Editor** to save and expand directly into the Markdown editor, or press `Enter` to save to your **Inbox** (`Shift + Enter` inserts a newline).
- To triage an Inbox note, either click **Triaged** in the editor toolbar or assign it to a folder from the folder dropdown.

### 3. Connecting Notes & Using the Idea Board
- Open the board by clicking **Memoir** or the board icon in the sidebar (or **Board** on mobile).
- Hover over any card to highlight its connected edges and dim unrelated cards.
- Drag cards to arrange your layout—positions are persisted in `localStorage` under `memoir-board-positions-v1`.
- Click (without dragging) a card to open it in the editor.
- Use the toolbar to switch between **Global** and current folder/view scope, toggle **Links** and **Tags**, zoom (`55%–150%`), or click **Arrange** to reset cards into a grid.

### 4. Organizing with Folders & Search
- Click the folder-plus icon next to the breadcrumb bar to create a folder or subfolder in the current directory.
- Click folders to drill down, breadcrumbs to jump back, or `..` to go up one level.
- Search matches note titles, content, and tags across all folders.

### 5. Backup, Restore & Install
- Click **Export** in the sidebar footer to download a timestamped `memoir-backup-YYYY-MM-DD.json` snapshot containing all notes, folders, and tags.
- Click **Import** to restore from a backup file (note: importing replaces existing local data inside a single IndexedDB transaction).
- When supported by your browser, click **Install** in the sidebar footer to install Memoir as a standalone app.

## Keyboard Shortcuts

| Shortcut | Context | Action |
| --- | --- | --- |
| `Ctrl/Cmd + K` | Global | Toggle Quick Capture modal |
| `Escape` | Quick Capture | Close modal |
| `Enter` / `Shift + Enter` | Quick Capture | Save note / insert newline |
| `↑` / `↓` | Editor autocomplete | Move through suggestions |
| `Enter` / `Tab` | Editor autocomplete | Insert highlighted link or tag |
| `Escape` | Editor autocomplete | Dismiss suggestions |

## Tech Stack

- **UI & Build**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Markdown**: `react-markdown`, `remark-gfm`
- **Storage & Offline**: Dexie (IndexedDB), `dexie-react-hooks`, `vite-plugin-pwa` (Workbox)

## Project Structure

```text
src/
├── main.tsx                     # App entry point & persistent storage request
├── App.tsx                      # Top-level layout shell
├── index.css                    # Design tokens, Tailwind layers & Markdown styles
├── types/                       # Shared domain models & navigation types
├── db/
│   ├── memoirDb.ts              # Dexie schema & versioned migrations
│   └── repositories.ts          # Data-access helpers for notes, folders & tags
├── utils/                       # Pure helpers (backup, connections, folders, parsing, text insertion)
├── hooks/                       # Shared hooks (useMemoirData, useFolderNavigation, useNoteAutosave, useInstallPrompt)
└── features/
    ├── sidebar/                 # Search, quick access strip, breadcrumbs, directory list & footer
    ├── layout/                  # Mobile bottom navigation bar
    ├── board/                   # Spatial Idea Board, toolbar, SVG connections, cards & drag hook
    ├── editor/                  # Markdown editor, toolbar, autocomplete, preview & quick-insert bar
    └── capture/                 # Quick Capture modal
```
