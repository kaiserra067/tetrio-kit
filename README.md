# TETR.IO Kit

Custom skins, ghost styles, board colors, backgrounds, garbage blocks, music and sound effects for
[TETR.IO](https://tetr.io) — in your browser **and** in TETR.IO Desktop.

Visual and audio changes only: the game's mechanics are not touched, and other players don't see your skin.
Languages: English · Türkçe · Deutsch · Русский · 中文 · 日本語 · 한국어 (asked on first run). **[Türkçe ↓](#türkçe)**

<p>
  <img src="docs/screenshots/skin-tab.png" width="240" alt="Skin tab">
  <img src="docs/screenshots/board-tab.png" width="240" alt="Board tab">
  <img src="docs/screenshots/sounds-tab.png" width="240" alt="Sounds tab">
</p>

## Download

Pick the one for where you play. Both have the same features and the same settings panel.

| Where you play | Download | Folder in this repo |
|---|---|---|
| **Browser** — Brave, Chrome, Edge (tetr.io) | [`tetrio-kit-extension.zip`](../../releases/latest/download/tetrio-kit-extension.zip) | [`extension/`](extension) |
| **TETR.IO Desktop** (Windows app) | [`tetrio-kit-desktop.zip`](../../releases/latest/download/tetrio-kit-desktop.zip) | [`desktop/app/`](desktop/app) |

All versions: [Releases](../../releases). No program, installer or script is included — just files you place
yourself.

## Install — Brave / Chrome / Edge

1. Download **`tetrio-kit-extension.zip`** and extract it to a folder you'll keep (e.g. `Documents\tetrio-kit`).
   The extension runs from that folder, so don't delete it.
2. Open `brave://extensions` (or `chrome://extensions`, `edge://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the extracted folder (the one that contains `manifest.json`).
5. Pin it to the toolbar (puzzle icon → pin). The panel opens and asks for your language.
6. Open or reload [tetr.io](https://tetr.io).

**Update:** extract the new zip over the same folder, then press the reload ↻ button on the extension's card
in `brave://extensions`. Your settings are kept.

## Install — TETR.IO Desktop (Windows)

Close TETR.IO Desktop first. If you use **TETR.IO PLUS**, uninstall it and reinstall TETR.IO from
[tetr.io/about/desktop](https://tetr.io/about/desktop/) first (your account and game settings are kept).

1. Download **`tetrio-kit-desktop.zip`** and extract it.
2. Press **Win+R**, paste `%LOCALAPPDATA%\Programs\tetrio-desktop\resources` and press Enter.
3. In that folder rename (F2):
   - `app.asar` → `tetrio.asar`
   - `app.asar.unpacked` → `tetrio.asar.unpacked`

   (If you can't see `.asar`, turn on View → Show → File name extensions.)
4. Drag the **`app`** folder from the zip into `resources`. It should now contain `app`, `tetrio.asar` and
   `tetrio.asar.unpacked`.
5. Start TETR.IO. The settings window opens once to ask your language; after that press **F9** in game.

**Update:** close TETR.IO, drag the new `app` folder into `resources` again and choose *Replace the files*.

**TETR.IO updates:** an update normally removes the add-on, so the add-on keeps a backup of itself and
puts itself back after TETR.IO updates (can be turned off in F9 → More).

**Uninstall:** F9 → More → *Uninstall add-on* (TETR.IO restarts in its original state). By hand: delete
`resources\app` and rename the two files back.

Why the renaming: TETR.IO opens `app.asar` first and, if it's missing, the `app` folder. Our `app` folder
loads the add-on and then starts the real game (`tetrio.asar`) unchanged. None of TETR.IO's files are
modified.

## What's inside

**Skin**
- 10 built-in skins drawn by the add-on: Default, Clean Pro, Flat Color, Mono (any color), Glass, Neon,
  Pixel, Candy, Metal, Pastel.
- 12 community skins from openly licensed art (below).
- Your own skin file: TETR.IO's square format, connected skins, or the old 12-block strip. Save several and
  switch between them.
- Ghost: framed ghost in white or in the piece's color, the skin's own piece at 50%, or any single color.
- Garbage blocks: TETR.IO black/gray/red, black/gray/red made from *your* skin, flat colors, or your own image.

**Board**
- Grid visibility, inverted colors (white board, black lines).
- Grid style: the game's lines or a built-in look (lines, dots, crosses, boxes, checker) in any color, or your
  own grid image (one cell repeated, or a 1024×1024 sheet in TETR.IO's layout).
- One-color board background, with colors picked from your current skin.
- Black frame.
- Placed pieces in one color, or looking exactly like garbage.
- Your own background image instead of the game's.

**Music**
- Play your own music instead of the game's: a playlist (in order or shuffled, menus can keep the game's
  music) or song by song. Each track is leveled to the game's music loudness.

**Sounds**
- Replace any of the game's sound effects with your own file, or just change its volume.
- Pitch rise with combo; a full combo set (16 steps + power combos) generated from one short sound.
- Mute the game's "thud" sounds on the piece that clears lines.

**Game**
- Skip end-of-game banners (VICTORY, DEFEAT, …).
- Your board always in the center in Tetra League and custom rooms.
- FPS limit.
- Optional ad blocking on tetr.io (off by default).

**More**
- Export / import all settings — the same file works in the browser and on desktop.
- Optional log for troubleshooting (off by default).
- Desktop only: fix for the frozen cursor in fullscreen on some GPUs, auto-reinstall after TETR.IO updates.

### Community skins

| | | | |
|---|---|---|---|
| ![Bevel](docs/skins/bevel.png)<br>Bevel — Kenney, CC0 | ![Glossy Square](docs/skins/glossy.png)<br>Glossy Square — Kenney, CC0 | ![Sticker](docs/skins/sticker.png)<br>Sticker — Kenney, CC0 | ![Cute](docs/skins/cute.png)<br>Cute — antony_morar, CC BY 4.0 |
| ![Watercolor](docs/skins/watercolor.png)<br>Watercolor — TinyWorlds, CC0 | ![Marble](docs/skins/marble.png)<br>Marble — Kenney, CC0 | ![Stone Wall](docs/skins/stone-wall.png)<br>Stone Wall — Kenney, CC0 | ![Retro Console](docs/skins/retro-console.png)<br>Retro Console — devurandom, CC0 |
| ![Cracked](docs/skins/cracked.png)<br>Cracked — Color Optimist, CC0 | ![Classic Shine](docs/skins/classic-shine.png)<br>Classic Shine — Color Optimist, CC0 | ![Symbols](docs/skins/symbols.png)<br>Symbols — Iwan Gabovitch, CC0 | ![Pixel Arcade](docs/skins/pixel-arcade.png)<br>Pixel Arcade — Buch, CC0 |

Sources and changes: [CREDITS.txt](extension/presets/skins/CREDITS.txt).

## Full guide

Every setting is explained in [README.txt](extension/README.txt) ([Türkçe](extension/README.tr.txt)); the
same files are inside both zips.

## FAQ

- **Do other players see my skin?** No. Everything happens on your screen only.
- **Does it change gameplay?** No. It only swaps images and sounds and hides end-of-game banners.
- **Does it collect data?** No. No analytics, no servers; settings stay on your computer. See [PRIVACY.md](PRIVACY.md).
- **What about holiday events?** The add-on works with TETR.IO's winter event (its festive skin, board,
  backgrounds and sounds are replaced by yours). Snow on the stack is the game's own: turn it off in the game's
  CONFIG with "add salt to the board", or turn the whole event look off with "i'm a grinch".
- **Alt+Tab fills up with copies of TETR.IO (Desktop, fullscreen)?** Fixed in 1.12.1: update the add-on, then
  restart Explorer once (or sign out) to clear the copies that are already there.
- **Something broke after a TETR.IO update?** Turn the add-on off with the switch at the top (or "Back to
  default") and open an [issue](../../issues).

## Repository layout

```
extension/      the browser extension (manifest.json is here) → tetrio-kit-extension.zip
desktop/app/    the TETR.IO Desktop add-on                    → tetrio-kit-desktop.zip
                (panel/ and tskin/ are copies of the extension's files)
docs/           screenshots and skin previews for this page
```

## Credits and license

- Code: [MIT](LICENSE).
- Community skins: Kenney, antony_morar, TinyWorlds, devurandom, Color Optimist, Iwan Gabovitch, Buch via OpenGameArt (CC0 / CC BY 4.0).

Unofficial fan project — not affiliated with or endorsed by TETR.IO or osk. "Tetris" is a trademark of
The Tetris Company; this project has no connection to it.

---

## Türkçe

TETR.IO için özel skin, ghost, tahta renkleri, arka plan, garbage blokları, müzik ve ses efektleri — hem tarayıcıda
hem TETR.IO Desktop'ta. Sadece görüntü ve ses değişir; oyunun mekaniğine dokunulmaz, rakipler senin
skin'ini görmez.

**İndir**
- Tarayıcı (Brave / Chrome / Edge): [`tetrio-kit-extension.zip`](../../releases/latest/download/tetrio-kit-extension.zip)
- TETR.IO Desktop: [`tetrio-kit-desktop.zip`](../../releases/latest/download/tetrio-kit-desktop.zip)

**Tarayıcıya kurulum**
1. `tetrio-kit-extension.zip`'i silmeyeceğin bir klasöre çıkar (ör. `Belgeler\tetrio-kit`).
2. `brave://extensions` (ya da `chrome://extensions`) sayfasını aç, sağ üstten **Geliştirici modu**'nu aç.
3. **Paketlenmemiş öğe yükle**'ye bas, çıkardığın klasörü seç (içinde `manifest.json` olan).
4. Eklentiyi araç çubuğuna sabitle; panel açılıp dilini sorar. tetr.io'yu aç ya da yenile.

**TETR.IO Desktop'a kurulum** (TETR.IO kapalıyken; TETR.IO PLUS varsa önce onu kaldır)
1. `tetrio-kit-desktop.zip`'i çıkar.
2. Win+R → `%LOCALAPPDATA%\Programs\tetrio-desktop\resources` → Enter.
3. `app.asar` → `tetrio.asar` ve `app.asar.unpacked` → `tetrio.asar.unpacked` olarak adlarını değiştir.
4. Zip'teki **`app`** klasörünü `resources`'a sürükle.
5. TETR.IO'yu aç; ilk açılışta dil sorulur, sonra ayarlar için oyunda **F9**.

Kaldırmak için: F9 → Diğer → *Eklentiyi kaldır*. Bütün ayarların açıklaması
[README.tr.txt](extension/README.tr.txt) dosyasında.
