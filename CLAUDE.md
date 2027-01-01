# RA Kit for TETR.IO

Browser extension (MV3) and desktop mod with the same code. Plain JS, no build step, no packages.

## Working here

- Edit only `extension/`. Most of `desktop/app/panel` and `desktop/app/tskin` are copies. Desktop's own files: `main.js`, `panel-preload.js`, `tskin-preload.js` in `desktop/app/`.
- Find code with the identifiers below (grep), then read only that part. Don't read `inject.js`, `popup.js`, `popup.html` or `main.js` from start to end.
- Never read `i18n-data.js` or `gamelang-data.js` in full (over 200 KB each). Grep for the text.
- After a change, from the root:
  ```
  python tools/build.py sync
  python tools/build.py check
  node --test tests/*.test.js
  ```
- Release: `version` in `extension/manifest.json`, an entry in `CHANGELOG.md`, then `python tools/build.py zip`.
- A new shared file must be added to `PANEL` or `TSKIN` in `tools/build.py`.

## Game side (`extension/`)

`inject.js` runs in the page at document_start. `payload.js` turns storage into the game payload, `bridge.js` hands it over, `gamelang.js` translates the menus, `clean.js` checks imported settings, `background.js` only opens the panel on install.

| inject.js area | grep |
|---|---|
| Image swap: skin, background, board | `replacementFor`, `assign`, `boardProcessed`, `gridProcessed` |
| Designs | `themeBoard`, `themeZenith`, `themeQueue`, `noSnow` |
| Connected skin | `maybeEnableConnected` |
| Garbage look / recolor | `garbageSheet`, `garbageTextureFor`, `installStackHook`, `recolor` |
| Garbage color by height | `paintFade`, `watchLayer`, `buildFade`, `fadeSheet` |
| Text on inverted board | `installTextHook`, `patchTextProto` |
| In-match translation | `patchHudProto`, `hudFor`, `prepareHud`, `redrawHud` |
| Sounds | `installAudioHooks`, `decodeAllSfx`, `atlasSoundName` |
| Music | `installMusic`, `requestMusic`, `musicFor` |
| Colored ghost, video config | `installGhostTintHook`, `hookedParse`, `patchVideoConfig` |
| Skip end screens | `installEndSkip`, `endRule` |
| Center board / FPS cap / F5 question | `installLayoutHook` / `installFpsCapHook` / `installReloadGuard` |
| Settings arrive, teardown | `tskin:data`, `flush`, `uninstall` |

## Settings panel (`extension/`)

| Feature | File | grep |
|---|---|---|
| Parts of the Skin tab; favorites (`favs`) | popup.js, live.js | `showSub`, `data-sub`, `fillPart`; `favItems`, `starButton`, `renderFavs` |
| Skins | popup.js | `PRESETS`, `STYLED`, `COMMUNITY`, `applyPreset` |
| Mono and ghost color | popup.js | `setMonoColor`, `setGhostColor`, `GHOST_STYLES` |
| Uploads | popup.js | `handleFile`, `renderSkinLib`, `renderGhostLib`, `renderBgLib` |
| Garbage | popup.js | `renderGarbage`, `setGarbage`, `setFade` |
| Tabs, status, sync between panels | popup.js | `showTab`, `renderStatus`, `GAME_KEYS`, `PanelSync` |
| Drawing blocks | skinlib.js | `CELL_STYLES`, `styledSheet`, `garbageTiles` |
| Live backgrounds | live.js (panel), livebg.js (engine and `LIST`), scenes/<id>.js (one shader each) | `play`, `LIST`, `create`, `add` |
| Easy on the eyes | live.js, livebg.js; the game's own effects: general.js, inject.js | `EASE`, `uE`, `o.speed`; `calmFx`, `FX_CAPS` |
| Moving wallpapers in the ready list | live.js | `MOVING` |
| Special wallpaper files (.rakbg) | popup.js, clean.js, live.js, livebg.js | `handleSpecialFile`, `wallpaper`, `OWN`, `opts.fx` |
| B2B tension in a scene (`uS`) | livebg.js, inject.js, live.js | `chain`, `chained`; `readChain`, `noteBoard`; `liveTryChain` |
| Board | board.js | `GRID_STYLES`, `setGridStyle`, `renderPreview` |
| Board size and its preview | board.js | `setZoom`, `drawZoom`; in game `boardZoom`, `besideZoom` (inject.js) |
| Profiles, sound profiles, ready profiles | profiles.js | `put`, `keepUndo`, `READY`, `keepWall` (the wallpaper goes into the profile in use); checks in clean.js `PROFILE_KEYS`, `mergeProfiles`; desktop files `PROF_KEY` |
| Designs | theme.js | `THEMES`, `drawScene`, `drawCard` |
| Sounds, combo maker | sfx.js, combogen.js | `applySoundPreset`, `makeRow`, `makeSet` |
| Music | music.js | `renderMap`, `addFiles`, `integratedLufs` |
| Game tab, export/import, language | general.js | `renderMaster`, `adoptGame`, `replaceSettings`, `gameTr` |

Script order in popup.html matters: `popup.js` defines `$`, `setMsg` and `PanelSync` for the files after it.

## Desktop (`desktop/app/`)

`main.js` starts instead of the game's own app and loads it from `tetrio.asar`. F9 opens the panel. `panel-preload.js` imitates `chrome.*`; `tskin-preload.js` replaces `bridge.js`.

| main.js area | grep |
|---|---|
| Settings read / write | `readSettings`, `findSettings` / `storeBytes`, `flushStore`, `applyChanges` |
| Music files | `musicWrite`, `takeMusicOut` |
| Payload for the game | `boot`, `payloadLib`, `sigOf` |
| Panel window, first run | `openPanel`, `askOnce` |
| Cursor and Alt+Tab fixes | `CURSOR_FIX`, `usesFullscreen`, `WIN_FIX_PS`, `applyAltTabFix` |
| Surviving game updates, uninstall | `startUpdateWithRepair`, `repairSteps`, `backupSelf` |
| Reload | `reloadWindow` |
| Dialog texts | `TXT`, `TXT_JA_KO` |

## Recipes

**Settings flow:** panel -> `chrome.storage.local` -> `payload.js` `buildFrom` -> DOM event `tskin:data` -> `inject.js`. Changes need a game reload, except the translation (`gameTr`), which is live.

**New setting in the Game tab**
1. Control with an id in `popup.html`, `section[data-tab="game"]`, English text.
2. `general.js`: `adoptGame` and a change listener that calls `saveGame()`.
3. `payload.js` `buildFrom` with the default, `clean.js` `RULES.game`, then use `data.game.x` in `inject.js`.
4. One row per text in `i18n-data.js`.

A new top-level storage key also needs `KEYS` (payload.js), `GAME_KEYS` (popup.js), a `RULES` entry and, if profiles should keep it, `PROFILE_KEYS` (clean.js) and `PanelSync`.

**Texts:** `i18n-data.js` rows are `[en, tr, de, ru, zh, ja, ko]`; the exact English text is the key, `{0}` is a placeholder. `gamelang-data.js` is one line per text, `en|tr|de|ru|zh|ja|ko`, `#` = a number.

**New live scene:** `scenes/<id>.js` (copy a short one), a row in `LIST` (livebg.js), i18n rows for name and description, `node tools/stills.js` (needs Edge; makes the small pictures in `presets/live/` and `presets/thumbs/`), `build.py sync` (also writes the manifest's scene list). Ids starting with `resim-` draw the player's own picture (`image: true`). A moving wallpaper (MP4, WebM, GIF) is `bg.video` with a still in `bg.url`; its file goes through the music file store (`TSkinFiles`, ids `video-*`). Cute grid patterns: `MOTIFS` in board.js; ready wallpapers: `READY_BGS` in popup.js and `presets/bg/`.

**Special wallpaper (.rakbg):** a picture or video with its own `scene()` GLSL and up to 3 layers, made with `node tools/wallpaper.js <folder>` (format at the top of that file). In storage it is a background with `bg.fx`; the scene `resim-ozel` draws it. For private or copyrighted pictures: keep sources and the file outside the repo.

**New community skin:** only CC0 / CC BY art; 512x512 PNG in `presets/skins/`, a row in `COMMUNITY`, `CREDITS.txt`, preview in `docs/skins/`, `README.md`, i18n rows, the count in `tests/kit.test.js`, then `node tools/stills.js`.

## Traps

- `inject.js` hooks images and `JSON.parse` before the settings arrive. Settings later than 3 s are rejected as late.
- Matches must stay smooth: no per-frame allocation, no page searches, heavy work at load or idle. Release textures and finished blocks.
- Video config: build a new object. Changing a property of the existing one puts it in the engine's slow mode.
- Only `data:` URLs may reach the game, so imported files can't contact other servers.
- `gamelang.js` must never translate chat or player names (`SKIP`).
- The `// >>> garbage colors` block must be identical in `skinlib.js` and `inject.js`.
- Tests read `COMMUNITY`, `STYLED` and `THEMES` with regex: keep their formatting. Never rename preset ids; they are in saved settings.
- `clean.js` drops keys missing from `RULES` on import.
- Call `PanelSync.mine(key, value)` right before saving.
- Colored ghost images must stay white; the game tints them.
- Desktop: `main.js` also passes keys to the game, so it must never block. Reload with `reloadWindow`, quit with `app.exit`. The game preload is sandboxed and can't read files.
- `livebg.js` runs in the panel and in the game page. Scenes: no allocation in `frame()`, no fullscreen flashes, a calm center behind the board. The desktop game gets the engine and the chosen scene only.
- `payload.js` must work both in Node and as a content script.
