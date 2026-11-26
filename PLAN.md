# EVE Info — app plan

A desktop app for quickly looking up anything about EVE Online. It holds my own notes and also pulls in real game data.

**Decisions made (2026-11-26)**
- **Hosting:** a desktop app on this PC, built with React inside Electron. It runs in its own window, launched from a desktop shortcut. During development it runs in the browser.
- **Scope:** my own knowledge base plus live game data (static item data and Jita prices).
- **Audience:** just me for now. If it's shared later, it'll be through the desktop installer (each person gets their own copy and data), not a hosted website. No logins or online database needed.
- **Seed content:** the 46 EVE topics from `chat-topic-index-EVE.csv`. Each becomes an entry with a link back to its chat. Topics with no summary get a short starter write-up marked **to verify**.

---

## 1. Goals

| Need | How the app meets it |
|---|---|
| Quick lookup | A search bar on the home page, plus `Ctrl+K` / `/` from any page. Fuzzy matching across titles, tags, text and game items. |
| Properly categorized | Each entry has one category and any number of tags. Categories appear as tiles on the home page and in the sidebar. |
| Searchable | One search covers notes and game data, with results grouped by type and filterable by category. |
| Adjustable | Add, edit, delete and pin entries in the app. Categories can be renamed, re-coloured, reordered or added. Everything can be exported and imported as JSON. |
| Home page | Search, category tiles, pinned entries, recently viewed, recently edited, and entries marked "to verify". |
| Look | Dark and space-themed but easy to read. Details in §6. |

## 2. Tech stack

- **Frontend:** Vite + React + TypeScript, with React Router.
- **Search:** MiniSearch, an in-memory index with fuzzy matching, prefix search and field boosts. Fast enough for tens of thousands of items.
- **Desktop shell:** Electron. Its main process does the file and network work, and the React UI talks to it through a small, typed API.
  - It reads and writes `entries.json` and `categories.json`.
  - It fetches and caches price requests, which avoids CORS problems and repeated API calls.
  - The UI calls a `dataApi` interface. During browser development, a small Vite dev-server plugin provides the same interface, so no UI code changes between the two.
- **Data location:**
  - In development, data lives in `data/` in this folder.
  - In the installed app, data goes to `%APPDATA%\EVE Info\`, and the seed and SDE files are copied there on first run.
  - Settings can point the app at another folder, such as this repo or a synced folder.
- **Markdown:** entry bodies are written in Markdown and rendered with `react-markdown`. That handles fits, tables and lists.
- **Run:**
  - `npm run dev` runs the app in the browser for quick development.
  - `npm run electron:dev` runs it in the desktop window.
  - `npm run dist` builds the Windows installer with **electron-builder**. The installer creates the desktop and Start-menu shortcuts.

## 3. Data model

```ts
Entry {
  id: string            // slug, e.g. "tengu-cloaky-probe-hunter"
  title: string
  category: string      // category id
  tags: string[]        // e.g. ["tengu", "covert ops", "probing"]
  summary: string       // one line, shown in lists and search results
  body: string          // markdown: details, fits, tables
  status: "ok" | "to-verify" | "stub"
  pinned: boolean
  links: { label: string, url: string }[]   // chat links, wiki links
  relatedItems: number[]                      // EVE type IDs (ships, ores, modules)
  created: string; updated: string            // ISO dates
}

Category { id, name, icon, color, order, description }
```

**Starting categories** (from the CSV, with "Market & items" and "Trading" merged):
Mining · Gas · Ship fits · Ships & weapons · Combat sites · Exploration & travel · PvP & mechanics · Market & trading · Industry · Skills & training · Standings & missions · Strategy · Tools & apps · Cosmetics & media

## 4. Game data

| Source | What it provides | How it's used |
|---|---|---|
| **CCP's official Static Data Export (SDE)**, JSONL zip from developers.eveonline.com (~100 MB) | Every published item (about 27k), its group, category, tech level, description and attributes, plus every solar system (about 8.5k) | `npm run import-sde` downloads it if needed and trims it to `data/sde/` (~12 MB: `items.json`, `systems.json`, `meta.json`, `details.json`). Add `-- --refresh` after a game patch. `data/sde/download/` can be deleted afterwards. |
| **Fuzzwork market aggregates**, with **ESI** market orders as fallback | Jita 4-4 lowest sell, highest buy, order counts, volume | Price box on item pages, prices in search results and on notes. Cached for 30 minutes in `data/cache/prices.json`. The Refresh button skips the cache. |
| **Image server** (`images.evetech.net`) | Ship renders, item icons, blueprint images | Item pages and search results. There's a quiet fallback when offline. |

**Built (2026-11-26):**
- **Search:** notes, game items and systems appear together in search and in Ctrl+K. Cosmetic items (SKINs, emblems) rank lower.
- **Item pages:** description, prices, basics, required skills, attributes grouped and ordered, other items in the same group, and links to EVE Ref, zKillboard and the EVE University wiki.
- **System pages:** security in game colours, region and constellation, links to Dotlan and zKillboard (plus Anoik.is for wormholes), and an "Add to Dotlan tiles" button.
- **Notes ↔ items:**
  - An entry's `relatedItems`, a tag that's exactly an item name, or the item's name in the text all link an item and a note.
  - Item pages list "My notes on this", and notes list their game items with prices.
  - The editor has an item picker.

## 5. Pages

1. **Home:** a large search bar, then category tiles with entry counts. Below that, Pinned, Recently viewed, Recently edited, and the "To verify" queue.
2. **Search results:** sections for Notes and Game items, category filter chips, keyboard navigation.
3. **Category page:** a list or card view of its entries, sortable by updated date or title and filterable by tag.
4. **Entry page:** the rendered Markdown, tags, links, related items with live prices, and an Edit button.
5. **Entry editor:** form fields plus a Markdown editor with live preview. Pasted EVE fits are kept as copyable code blocks.
6. **Item page (game data):** image, group, attributes, Jita prices, my related notes, outside links.
7. **Settings:** manage categories, export and import JSON, rebuild the search index, re-import the SDE.

## 6. Look and feel

- **Background:** near-black navy (`#05070d`), a faint CSS starfield and one soft nebula gradient. No heavy animation.
- **Panels:** slightly translucent dark surfaces with a thin cool-grey border, a nod to EVE's UI.
- **Accents:** cyan (`#4fc3f7`) for interactive elements and amber (`#e8a33d`) for highlights and "to verify". Each category has its own muted colour.
- **Type:** Inter for body text. A narrow techy face (Rajdhani or Exo 2) for headings only.
- **Readability first:** high-contrast text, generous spacing, a max text width. Search is always visible at the top.
- Works on narrow windows, so it can sit beside the EVE client.

## 7. Folder layout

```
EVE info/
  PLAN.md
  chat-topic-index-EVE.csv
  package.json
  electron/          main process: file storage, price fetch and cache, window
    main.ts  preload.ts
  build/             app icon, installer settings
  src/               React app
    pages/  components/  lib/search.ts  styles/
  scripts/
    seed-from-csv.ts     builds data/entries.json from the CSV
    import-sde.ts        builds data/sde/types.json
  data/
    entries.json  categories.json
    sde/types.json
    cache/               price cache (git-ignored)
```

## 8. Build phases

1. **Skeleton and look:** set up the project, add the theme, layout, home page and routing.
2. **Notes:** data model, the `dataApi` (dev plugin first), seed the 46 entries from the CSV with starter write-ups, entry view and editor, category pages.
3. **Search:** MiniSearch index, `Ctrl+K` palette, search results page with filters.
4. **Game data:** SDE import, item pages, ESI and Fuzzwork prices with caching, images, related-item links.
5. **Polish:** settings, export and import, recently viewed, keyboard shortcuts, git init.
6. **Desktop app (built 2026-11-26).** `npm run dist` → `release/EVE Info Setup 0.1.0.exe` (~80 MB). The game data and a starter copy of the notes ship inside it. `npm run app` runs the desktop window without installing, and `npm run electron:dev` runs it with live reload. If `npm run dist` fails on "Cannot create symbolic link", copy the extracted folder under `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\` to `winCodeSign-2.6.0`. The original plan for this phase:
   - Wrap the app in Electron and move the data and price logic into the main process.
   - Add an app icon and remember the window size and position.
   - Build the installer with electron-builder, which adds the desktop and Start-menu shortcuts.
   - Optional: auto-start, and a global hotkey that brings the window forward while EVE is running.

## 9. Open items

- Project docs listed in the CSV (`claude/*.md`, e.g. the Tengu fit and the trade ledger) aren't in this folder. If you add them, they can be imported as full entries.
- The chat links point to claude.ai and open in the browser. The app can't read those chats, so starter write-ups come from general EVE knowledge and stay marked **to verify** until you check them.
