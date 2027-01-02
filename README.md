# returnal-tools

Fan-made tools for Returnal on PC, in the browser: https://0-vortex.github.io/returnal-tools/

- **[Save editor](https://0-vortex.github.io/returnal-tools/save-editor/):** open a save, edit it, download the result. Saves never leave the browser.
- **[Story layouts](https://0-vortex.github.io/returnal-tools/story-layouts/):** the layouts of the six story biomes, filtered by route and drawn as maps. New Game+ has the shortest layouts for collecting the sunface fragments, the ones SpeedrunKit 0.18.0 draws from.
- **[Tower layouts](https://0-vortex.github.io/returnal-tools/tower-layouts/):** the climbs of the Tower of Sisyphus, with room ratings.
- **[Session cost](https://0-vortex.github.io/returnal-tools/session-cost/):** what the AI sessions behind these tools and the mods would have cost at API prices.

Not affiliated with Housemarque or Sony Interactive Entertainment. No game files are included. The logo and pictures in `src/press/` belong to Housemarque and Sony Interactive Entertainment and come from the Returnal press kit.

## Development

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. `npm run build` prerenders a static site into `dist/client`. Releases and GitHub Pages deploys run from `.github/workflows`, as in perfect-dmj: a push to `main` with a `feat:` or `fix:` commit makes a semantic release, and a release publishes the site.

## Save editor

The aim is a full-unlock save with the pre-order suit on PS5. The PC build is the proving ground: each capability is a single-change experiment, confirmed in game before anything builds on it.

1. **Your save:** upload the `.sav` files. They are read in the browser and never sent anywhere. The first upload becomes the baseline.
2. **Browse and edit:** the whole save as a tree. Values are editable in place, missing fields can be added from the schema, and removing a field restores the game default. Download the edited `SaveProfile.sav`.
3. **Experiments:** each one is the baseline plus one change, as a download. After playing, upload the save again and the card shows what the game changed. Record the result there.
4. **History:** every upload and download, kept in IndexedDB. Open, diff or download any version again.
5. **Reference save:** upload a finished save, such as [Nexus mod 77](https://www.nexusmods.com/returnal/mods/77), to list every name the game writes for unlocks, flags, traits and abilities, and diff it against yours. Click a value, or pick a whole field, to make a one-change experiment (R1, R2…) on your baseline. Identities, online records and statistics are never copied.

The site never touches the game's save folder. Where downloaded files go is up to the person using it.

## Status

Five edited saves have been loaded in game so far (see Experiments). The following is checked against real save files:

- The save is UE 4.25 GVAS with magic `SAVE`. All three files of a slot (`SaveProfile.sav`, `.susres.sav`, `.susresvalid.sav`) read and write back byte for byte, directly and through JSON.
- The schema in `src/lib/save/schema.json` covers 3 save classes, 69 structs and 25 enums.

Confirmed in game: FOV past the slider's top (T01b), starting offline (T09), and the pre-order suits on PC from the save alone, with the PSN link marked as linked (placeholder IDs) and story progress past the big dog (T10).

Still open:

- Whether the game honours each confirmed field on its own: Ether (T04) and the grapnel on a first run (T06).

Confirmed from a finished save (Nexus mod 77): unlocks are Blueprint class names in `InventoryData.UnlockedItems`, permanent suit items are abilities such as `GA_HookShot_C` in `InventoryData.GameplayAbilities`, story progress is `GameState.GameplayFlags` plus `BiomesCompleted`, and Ether is `SocialPlayerState.Clarity`. Shared saves also carry the uploader's PSN link and other players' account IDs, so only progress fields may be copied out of one.

## Experiments

| Id | Change | Files | Result |
|---|---|---|---|
| T01 | `FOVModifier` 15 → 25 | SaveProfile + suspend files | Game loaded it and kept the rest; FOV read 15 after opening Settings › Graphics |
| T01b | `FOVModifier` = 60, past the slider's top | SaveProfile + suspend files | Works: wider view, held through two restarts. Opening Settings › Graphics puts it back to 15 |
| T09 | `bStartOnline` = 0 (start offline) | SaveProfile + suspend files | Works: kept, and the game plays disconnected. The settings still show Start Online as on; going online again not tested |
| T10 | Past the big dog (mod 38's story flags, tutorials, ship intro, pistol) + PSN link with placeholder IDs + `PlayerSuitType` = `DLC_Prototype` | SaveProfile only, new cycle | Worked: Prototype suit worn (second in the locker), Tactical (third) could be picked, the game kept the link |
| T04 | `SocialPlayerState.Clarity` = 30 (Ether) | SaveProfile only | |
| T06 | `InventoryData.GameplayAbilities` += `GA_HookShot_C` (grapnel, first run) | SaveProfile only | |

The earlier `Keys[Fragment]` (Ether) and `GA_HookShot` (grapnel) candidates were dropped: the finished save shows Ether in `Clarity` and the grapnel as `GA_HookShot_C`.

The site keeps results per browser. Copy them here once they're confirmed.

## Layout

- `src/routes/`: `_site` (the index with the three buttons, `save-editor`, `session-cost`, `404`), `story-layouts` and `tower-layouts` (each a list and a `map`)
- `src/story-layouts/`: the story visualiser: list, map, styles and its data
- `src/tower-layouts/`: the Tower visualiser: list, climb, ratings, styles and its data
- `src/session-cost/`: the session cost page, and the record it adds up (`data/cost.json`)
- `vite.finish.ts`: the build's last step: each page's Content-Security-Policy, `404.html` and the sitemap
- `src/theme.css`: the look every page shares: colours, type, the top bar. `src/press/`: web versions of the press kit's logo and screenshots
- `src/layout-viewer/`: what the two share: room drawing, list controls, table, nicknames
- `src/lib/save/`: lossless save format (`gvas`, `bytes`, `json`), schema-aware editor, diff, name finder, schema
- `src/lib/`: `workspace` (loaded files, edits, snapshots, baseline), `idb`, `store` (`usePersisted`), `format`
- `src/content/`: `experiments`, `facts`, the layout catalogs
- `src/components/`: the save editor's sections
