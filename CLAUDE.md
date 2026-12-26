# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**returnal-public-tools**: a static site with an index page and three tools: the save editor (`/save-editor/`), the story layouts (`/layouts/index.html`) and the Tower layouts (`/layouts/tower.html`). Every page links back to the index as "Returnal tools". The save editor's target is a full-unlock save with the pre-order suit on PS5, with the PC build as the testbed. Statically prerendered TanStack Start app on GitHub Pages.

## Repository

- **Stack**: TanStack Start (React 19) + Tailwind CSS v4 (theme and utilities, no preflight) + TypeScript + Vite
- **Dev**: `npm run dev` (port 3000) · `npm run build` · `npm run preview`
- **Hosting**: GitHub Pages; a push to `main` runs `deploy.yml`, which builds and publishes the site
- **Build output**: `dist/client/`; `BASE_PATH=/returnal-public-tools/` while there is no custom domain

## Layout

- `src/lib/save/`: save format and editing. Keep it free of Node and DOM-only APIs beyond `Uint8Array`/`DataView`.
- `public/layouts/`: the layout pages, plain HTML and scripts. Their `?v=` strings must change when a script, style or data file does.
- `idb.ts` and `store.ts` keep their old storage names on purpose: visitors' saved data is stored under them.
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
- Format changes must keep the baseline saves byte-exact. The Your save table shows this for any loaded file.
