# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**returnal-tools**: a static site with an index page and three tools: the save editor (`/save-editor/`), the story layouts (`/story-layouts/`) and the Tower layouts (`/tower-layouts/`), plus a page on what the AI sessions behind them cost (`/session-cost/`). Every page links back to the index as "Returnal tools". The save editor's target is a full-unlock save with the pre-order suit on PS5, with the PC build as the testbed. Statically prerendered TanStack Start app on GitHub Pages.

## Repository

- **Stack**: TanStack Start (React 19) + Tailwind CSS v4 (theme and utilities, no preflight) + TypeScript + Vite
- **Dev**: `npm run dev` (port 3000) · `npm run build` · `npm run preview`
- **Hosting**: GitHub Pages; `release.yml` (semantic release) calls `deploy.yml` (peaceiris → `gh-pages`), so only a release publishes the site
- **Build output**: `dist/client/`; `BASE_PATH=/returnal-tools/` while there is no custom domain

## Layout

- `src/lib/save/`: save format and editing. Keep it free of Node and DOM-only APIs beyond `Uint8Array`/`DataView`.
- `src/routes/`: one folder per tool. `_site` holds the index, the save editor, the session cost and the 404 page with their stylesheet; the visualisers load only their own.
- `src/story-layouts/`, `src/tower-layouts/`: the two visualisers, each with its pages, model, styles and data. Keep them apart: what both need (room drawing, list controls, table) is in `src/layout-viewer/`.
- The visualisers' data is generated JSON in each one's `data/`, fetched by a `?url` import, so its address changes with its content. Their filters and layout live in the address after `#`; the pages are drawn in the browser (`ssr: false`).
- New Game+ in the story list is SpeedrunKit 0.18.0's sunface run: the 50 shortest layouts of each of its 20 lists (`srk_sunface_layouts.lua`), with their ranks, metres and rooms per trip in `sun`. When SpeedrunKit's lists change, these change with them. Say that the map marks the fragment's room and spot, never that the fragment is there: the game can remove it.
- `src/session-cost/`: the session cost page. `data/cost.json` is its only source: a row per day, session, category, model and rate, written by the user's `/returnal-cost` skill, never by hand. Days before its last update stay as they were counted. It is public: no folders, ids or names in it, and only the titles the page lists.
- `src/theme.css`: colours, type and the top bar (`src/components/SiteBar.tsx`) of every page. `styles.css` and `viewer.css` build on it: use its variables, not new colours.
- `src/lib/seo.ts`: each page's title, description and embed, with its 1200x630 card from `src/press/`. `src/lib/site.ts` holds the site's address: change it there if a domain is added.
- `vite.finish.ts`: the build's last step: each page's Content-Security-Policy (a `<meta>` tag, since GitHub Pages can't send headers), `404.html` and the sitemap. A new outside host (fonts, images, requests) has to be allowed there, and only a build shows a violation: the dev server has no policy.
- `src/press/`: web versions of the Returnal press kit's logo and screenshots, the only game art on the site. Pages that show them credit Housemarque and Sony Interactive Entertainment and say the site is fan-made.
- `idb.ts`, `store.ts` and the visualisers' `srv-…` keys keep their old storage names on purpose: visitors' saved data is stored under them.
- `src/lib/workspace.tsx`: the uploaded save, edits, history (uploads and downloads) and baseline. `download.ts` hands files to the browser, `idb.ts` is IndexedDB, `store.ts` is `usePersisted` (localStorage, read after mount).
- `src/content/experiments.ts`: the experiment recipes. `src/content/facts.ts`: claims with confidence and sources.
- `saves/`: the user's own save files for local testing. Git-ignored; never commit it.

## Save format facts

- UE 4.25 GVAS with magic `SAVE`. `SaveProfile.sav` is `TouristSaveGame` (progress and settings), `.susres.sav` is the suspended cycle, `.susresvalid.sav` is its validity.
- Delta-serialized: fields equal to their defaults are absent. Create them with `Editor.ensure` so the tag layout matches the schema.
- FNames compare case-insensitively. Class references are tagged `ObjectProperty`. Enums are stored as `"EType::Value"`. C++ struct GUIDs are zero.

## Conventions

- The site reads uploads and offers downloads, nothing else. It never reaches into the user's game folder, and it doesn't tell people what to do with their files.
- Every capability is a single-change experiment from the pinned baseline. Rely on it only once the user confirms it in game.
- Ask the user how the game plays (story gates, where things unlock, how to reach a test spot) instead of inferring it from save data. They know Returnal in depth.
- The user's in-game testing is only for what cannot be settled without it: ask for the fewest launches that settle what is left, each with the reason it needs a person.
- This repository holds the site only. Never commit game files or anyone's save files.
- Names not confirmed by a save the game wrote are labelled as candidates. Facts carry a confidence and a source link.
- Never edit `Stats`, challenge submissions or achievements. Changes inside `SocialPlayerState` are tested with Steam offline.
- Nothing may move while people switch tabs, sort, filter, pick or copy, at any desktop width. A table has the same columns, as wide, in every tab (`columnWidths` over the whole list); spare width goes after the last one. Panels and controls that don't apply keep their place; counts keep their largest value's width (`Tally`).
- Every control works by keyboard and has a name that says what it acts on; nothing is only on hover. No button inside another button, link or `<summary>`.
- Format changes must keep the baseline saves byte-exact. The Your save table shows this for any loaded file.
