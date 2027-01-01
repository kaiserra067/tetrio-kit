# RA Kit for TETR.IO

Custom skins, ghost styles, board colors, live backgrounds, garbage blocks, music, sound effects and translated menus for
[TETR.IO](https://tetr.io) — in your browser **and** in TETR.IO Desktop. (Formerly *TETR.IO Kit*.)

Visual and audio changes only: the game's mechanics are not touched, and other players don't see your skin.
Languages: English · Türkçe · Deutsch · Русский · 中文 · 日本語 · 한국어 (asked on first run). **[Türkçe ↓](#türkçe)**

💬 **Contact / İletişim:** Discord **`kaiser.ra`**

> **Please don't report bugs to TETR.IO while this add-on is on.** Turn it off with the switch at the top of the
> panel, reload the game and check whether the problem is still there. If it's gone, report it [here](../../issues).

<p>
  <img src="docs/screenshots/skin-tab.png" width="240" alt="Skin tab with favorites">
  <img src="docs/screenshots/live-tab.png" width="240" alt="Wallpapers and live backgrounds">
  <img src="docs/screenshots/board-tab.png" width="240" alt="Board tab">
  <img src="docs/screenshots/grid-tab.png" width="240" alt="Cute grid patterns">
  <img src="docs/screenshots/sounds-tab.png" width="240" alt="Sounds tab">
  <img src="docs/screenshots/game-tab.png" width="240" alt="Game tab">
  <img src="docs/screenshots/profiles-tab.png" width="240" alt="Profiles tab">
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

**Skin** (the tab has three parts: *Skin*, *Garbage* and *Wallpaper*)
- 24 built-in skins drawn by the add-on: Default, Clean Pro, Flat Color, Mono (any color), Glass, Neon,
  Pixel, Candy, Metal, Pastel, Arcade Gloss, 16-bit, Pixel Jelly, Color-blind friendly, Lava Crust,
  Stained Glass, Wood Inlay, Origami, Circuit Board, Galaxy, Embroidery, Paper Lantern, Holo Foil, Ink Brush.
- 44 community skins from openly licensed art (below).
- Your own skin file: TETR.IO's square format, connected skins, or the old 12-block strip. Save several and
  switch between them.
- Favorites: star a skin or a wallpaper, your own uploads too, and it is shown at the top.
- Ghost: framed ghost in white or in the piece's color, only the outline, a frame taken from your skin, the skin's own
  piece, or any single color; opacity is
  adjustable. Your own ghost files work with every skin and stay when you change it.
- Garbage blocks: made from *your* skin in any color, TETR.IO black/gray/red, flat colors, or your own image.
- Garbage color by height: fades from one color to another as garbage rises, e.g. black to red, or a full rainbow.

**Backgrounds** (Skin tab, *Wallpaper*)
- **Live backgrounds** (off by default): 52 moving scenes that react to your match: damage you receive, attacks you send, line
  clears, combos, all clears and a high stack. Each reaction can be turned off; strength, brightness, accent color and quality
  can be set. Six of them bring your own picture to life (water, rain, embers …).
- **Easy on the eyes:** one press makes a live background calmer (motion, flashes, brightness, color). *Game effects* in the Game
  tab holds back the game's own shaking, glow, flashes and particles.
- Your own moving wallpaper: MP4, WebM or GIF, up to 60 MB, always without sound.
- **Special wallpapers:** a `.rakbg` file holds one picture or video and effects made just for it. Load one in the Skin tab under
  *Wallpaper*; it stays on your computer. Making one: see `tools/wallpaper.js`.
- 40 ready wallpapers (20 sweet, 10 atmospheric, 10 about war) and 9 moving ones (part of the 52 scenes), or your own
  picture instead of the game's backgrounds.

![Live background scenes](docs/screenshots/live-scenes.jpg)

![Ready wallpapers](docs/screenshots/wallpapers.jpg)

**Profiles**
- Save your whole setup under a name and switch with one click; the last switch can be undone.
- A wallpaper you pick while a profile is in use is saved in that profile right away.
- Separate profiles for sounds only, on the Sounds tab.
- Three ready profiles: Sweet, Atmosphere, War.

**Board**
- Board size from 50% to 150%, with a live preview beside the slider.
- Designs: the HOLD / NEXT panels, the board's frame, background and grid in one style: Neon, Sakura, Royal, Pixel, or your
  own colors and picture (or draw the whole panels from a template). They also replace the winter event's look.
- Grid visibility, inverted colors (white board, black lines).
- Grid style: the game's lines or a built-in look (lines, dots, crosses, boxes, checker, columns, carbon, diamonds,
  rivets, and 30 cute patterns such as hearts, cats, bunnies and strawberries) in any color, two colors or a pastel mix, or your own grid image (one cell repeated, or a 1024×1024 sheet in TETR.IO's layout).
- One-color board background, with colors picked from your current skin.
- Black frame.
- Placed pieces in one color, or looking exactly like garbage.

**Music**
- Play your own music instead of the game's: a playlist (in order or shuffled, menus can keep the game's
  music) or song by song. Each track is leveled to the game's music loudness.

**Sounds**
- Replace any of the game's sound effects with your own file, or just change its volume.
- Pitch rise with combo; a full combo set (16 steps + power combos) generated from one short sound.
- Mute the game's "thud" sounds on the piece that clears lines.

**Game**
- **Your board always in the center** in Tetra League and custom rooms, opponents small at the sides.
- **The game in your language** (off by default): turn on *Translate TETR.IO* and pick Türkçe, Deutsch, Русский, 中文,
  日本語 or 한국어 next to it. Menus, settings and in-match labels (ATTACK, PIECES, COMBO…); applies without a reload. An unofficial translation; chat, names and the game's own
  warnings are left alone (rare exception: in a match, a player named exactly like a label, e.g. COMBO).
- Skip end-of-game banners (VICTORY, DEFEAT, …; off by default).
- Ask before F5 reloads the page during a match.
- FPS limit.


**More**
- Export / import all settings, with undo — the same file works in the browser and on desktop.
- "What's working now": see which features are active in the open game, e.g. after a TETR.IO update.
- Optional log for troubleshooting (off by default).
- Desktop only: two optional Windows fixes (frozen cursor in fullscreen, duplicate windows in Alt+Tab) and
  auto-reinstall after TETR.IO updates.

### Designs

![Neon, Sakura, Royal and Pixel](docs/screenshots/designs.png)

### Community skins

| | | | |
|---|---|---|---|
| ![Bevel](docs/skins/bevel.png)<br>Bevel — Kenney, CC0 | ![Glossy Square](docs/skins/glossy.png)<br>Glossy Square — Kenney, CC0 | ![Sticker](docs/skins/sticker.png)<br>Sticker — Kenney, CC0 | ![Cute](docs/skins/cute.png)<br>Cute — antony_morar, CC BY 4.0 |
| ![Watercolor](docs/skins/watercolor.png)<br>Watercolor — TinyWorlds, CC0 | ![Marble](docs/skins/marble.png)<br>Marble — Kenney, CC0 | ![Stone Wall](docs/skins/stone-wall.png)<br>Stone Wall — Kenney, CC0 | ![Retro Console](docs/skins/retro-console.png)<br>Retro Console — devurandom, CC0 |
| ![Cracked](docs/skins/cracked.png)<br>Cracked — Color Optimist, CC0 | ![Classic Shine](docs/skins/classic-shine.png)<br>Classic Shine — Color Optimist, CC0 | ![Symbols](docs/skins/symbols.png)<br>Symbols — Iwan Gabovitch, CC0 | ![Pixel Arcade](docs/skins/pixel-arcade.png)<br>Pixel Arcade — Buch, CC0 |
| ![Pixel Ruby](docs/skins/pixel-ruby.png)<br>Pixel Ruby — Kutejnikov, CC0 | ![Pixel Plate](docs/skins/pixel-plate.png)<br>Pixel Plate — Kutejnikov, CC0 | ![Arcade Gem](docs/skins/arcade-gem.png)<br>Arcade Gem — R3tr0BoiDX, CC0 | ![Puzzle Panel](docs/skins/puzzle-panel.png)<br>Puzzle Panel — Haley Halcyon, CC0 |
| ![Crystal](docs/skins/crystal.png)<br>Crystal — Matriax, CC0 | ![Gloss Button](docs/skins/gloss-button.png)<br>Gloss Button — Kenney, CC0 | ![Soft Fold](docs/skins/soft-fold.png)<br>Soft Fold — PunyGames, CC0 | ![Googly Eyes](docs/skins/googly-eyes.png)<br>Googly Eyes — GameArtForge, CC BY 3.0 |
| ![Letter Tiles](docs/skins/letter-tiles.png)<br>Letter Tiles — Kenney, CC0 | ![Dice](docs/skins/dice.png)<br>Dice — JamesWhite, CC0 | ![Rune Stone](docs/skins/rune-stone.png)<br>Rune Stone — ztn, CC0 | ![Pebble Signs](docs/skins/pebble-signs.png)<br>Pebble Signs — Buch, CC0 |
| ![Hazard Plate](docs/skins/hazard-plate.png)<br>Hazard Plate — qubodup, CC0 | ![Candy Swirl](docs/skins/candy-swirl.png)<br>Candy Swirl — pzUH, CC0 | ![Cut Gem](docs/skins/cut-gem.png)<br>Cut Gem — Sylly, CC0 | ![Painted Crate](docs/skins/painted-crate.png)<br>Painted Crate — Cpt_Flash, CC0 |
| ![Truffle Box](docs/skins/truffle-box.png)<br>Truffle Box — Darkvinter, CC BY 4.0 | ![Temple Carving](docs/skins/temple-carving.png)<br>Temple Carving — etqws3, CC0 | ![Folk Tile](docs/skins/folk-tile.png)<br>Folk Tile — second, CC0 | ![Kaomoji](docs/skins/kaomoji.png)<br>Kaomoji — Epic Runes, CC0 |
| ![Candy Cane](docs/skins/candy-cane.png)<br>Candy Cane — ambientCG, CC0 | ![Ice Block](docs/skins/ice-block.png)<br>Ice Block — ambientCG, CC0 | ![Snowflake Ornament](docs/skins/ornament.png)<br>Snowflake Ornament — ambientCG, CC0 | ![Agate](docs/skins/agate.png)<br>Agate — ambientCG, CC0 |
| ![Terrazzo](docs/skins/terrazzo.png)<br>Terrazzo — ambientCG, CC0 | ![Peeling Paint](docs/skins/old-paint.png)<br>Peeling Paint — ambientCG, CC0 | ![Dark Marble](docs/skins/dark-marble.png)<br>Dark Marble — ambientCG, CC0 | ![Tufted Leather](docs/skins/tufted-leather.png)<br>Tufted Leather — ambientCG, CC0 |
| ![Tread Plate](docs/skins/tread-plate.png)<br>Tread Plate — Rob Tuytel (Poly Haven), CC0 | ![Picnic Cloth](docs/skins/picnic.png)<br>Picnic Cloth — colormass, Rico Cilliers (Poly Haven), CC0 | ![Denim Patch](docs/skins/denim-patch.png)<br>Denim Patch — colormass, Rico Cilliers (Poly Haven), CC0 | ![Waffle Cotton](docs/skins/waffle-knit.png)<br>Waffle Cotton — colormass, Rico Cilliers (Poly Haven), CC0 |

Sources and changes: [CREDITS.txt](extension/presets/skins/CREDITS.txt).

## Full guide

Every setting is explained in [README.txt](extension/README.txt) ([Türkçe](extension/README.tr.txt)); the
same files are inside both zips.

## FAQ

- **Do other players see my skin?** No. Everything happens on your screen only.
- **Does it change gameplay?** It doesn't touch the rules, handling, timing or anything sent to the server, and it
  gives no hints. Besides images and sounds, some options (all off by default) change what you see around the
  game: where the boards are placed, how many frames are drawn (FPS limit) and whether you wait for the
  end-of-game banners.
- **Is it allowed?** It is unofficial and not approved by TETR.IO. TETR.IO shows its own "client modified" notice;
  the add-on leaves it alone. Use it at your own discretion.
- **Does it collect data?** No. No analytics, no servers; settings stay on your computer. See [PRIVACY.md](PRIVACY.md).
- **Why can't the Zenith tower music be replaced?** It's left alone on purpose, following the game's requests about
  that soundtrack.
- **What about holiday events?** The add-on works with TETR.IO's winter event (its festive skin, board,
  backgrounds and sounds are replaced by yours). Snow on the stack is the game's own: turn it off in the game's
  CONFIG with "add salt to the board", or turn the whole event look off with "i'm a grinch".
- **Alt+Tab fills up with copies of TETR.IO (Desktop, fullscreen)?** Turn on
  F9 → More → Desktop → *No duplicate game windows in Alt+Tab*, then restart Explorer once (or sign out) to clear the copies that are already there.
- **Something broke after a TETR.IO update?** Turn the add-on off with the switch at the top (or "Back to
  default") and open an [issue](../../issues).

## Contact

Questions, ideas, or a skin you'd like to see added? Message me on Discord: **`kaiser.ra`**
(in Discord: *Friends → Add Friend*, then type the name).

For bugs, an [issue](../../issues) works too. Please say whether you use the browser or the Desktop version.

## What the desktop version runs on your computer

The zip contains no program or script, but the add-on creates two small files itself. Both are readable in
`%APPDATA%\tetrio-desktop\tetrio-skin` and their source is in [`main.js`](desktop/app/main.js):

| File | When | What it does | Turn it off |
|---|---|---|---|
| `win-fix.ps1` | Only with *No duplicate game windows in Alt+Tab* on, from fullscreen until a minute after you leave it | Runs in a hidden PowerShell with `-ExecutionPolicy Bypass` (for this file only) and corrects one style bit of TETR.IO's own window | F9 → More → Desktop, or say no on the first start |
| `task.cmd` | When TETR.IO updates itself, or when you press *Uninstall add-on* | Waits for TETR.IO to close, lets the update install, puts the add-on back (or removes it), starts TETR.IO, deletes itself | F9 → More → *Reinstall the add-on after TETR.IO updates* |

*Prevent cursor freeze in fullscreen* starts TETR.IO with Chromium's `--disable-direct-composition`, which can
add a little latency on some PCs. So it is only used if you played in fullscreen within the last two weeks (or switch it on
by hand). New installs are asked about both fixes on the first start.

## Repository layout

```
extension/      the browser extension (manifest.json is here) → tetrio-kit-extension.zip
desktop/app/    the TETR.IO Desktop add-on                    → tetrio-kit-desktop.zip
                (panel/ and tskin/ are copies of the extension's files)
docs/           screenshots and skin previews for this page
tools/, tests/  sync, checks and zip building — see CONTRIBUTING.md
```

## Credits and license

- Code: [MIT](LICENSE).
- Community skins: Kenney, antony_morar, TinyWorlds, devurandom, Color Optimist, Iwan Gabovitch, Buch, Kutejnikov,
  R3tr0BoiDX, Haley Halcyon, Matriax, PunyGames, GameArtForge, JamesWhite, ztn, qubodup, pzUH, Sylly, Cpt_Flash,
  Darkvinter, etqws3, second and Epic Runes via OpenGameArt; ambientCG; Rob Tuytel, colormass and Rico Cilliers via
  Poly Haven (CC0 / CC BY 3.0 / CC BY 4.0). Every skin: [CREDITS.txt](extension/presets/skins/CREDITS.txt).

Unofficial fan project — not affiliated with or endorsed by TETR.IO or osk. "Tetris" is a trademark of
The Tetris Company; this project has no connection to it.

---

## Türkçe

TETR.IO için özel skin, ghost, tahta renkleri, arka plan, garbage blokları, müzik, ses efektleri ve Türkçe menüler — hem
tarayıcıda hem TETR.IO Desktop'ta. (Eski adı: *TETR.IO Kit*.) Sadece görüntü ve ses değişir; oyunun mekaniğine dokunulmaz, rakipler senin
skin'ini görmez.

**Canlı arka planlar:** Skin sekmesinin *Duvar kağıdı* bölümünde, maça tepki veren 52 hareketli sahne var (varsayılan kapalı). Kendi videonu ya da GIF'ini de
yükleyebilirsin (MP4, WebM, GIF; en fazla 60 MB, sessiz). Kendi efektleriyle hazırlanmış özel duvar kağıdı dosyaları (`.rakbg`) da yüklenebilir; bilgisayarında kalır.
40 hazır duvar kağıdı ve bu sahnelerden 9 hareketli duvar kağıdı da var.

**Profiller ve favoriler:** Bütün ayarlarını bir adla kaydedip tek tıkla değiştir; yalnızca sesler için ayrı profiller de var. Profil kullanırken
seçtiğin duvar kağıdı o profile hemen kaydedilir. Yıldızladığın skin'ler ve duvar kağıtları en üstte durur. Grid boyutunu Tahta sekmesinden
%50 ile %150 arasında ayarlayabilirsin.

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

**Oyunu Türkçe yapmak:** Oyun sekmesi → *TETR.IO'yu çevir* anahtarını aç, sağından dili seç. Varsayılan kapalıdır;
kapatınca oyun yeniden İngilizce olur. Menüler, ayarlar ve maç içi yazılar (ATTACK, PIECES…) çevrilir. Resmi olmayan bir çeviridir; sohbete ve adlara dokunmaz.

**Lütfen eklenti açıkken TETR.IO'ya hata bildirme.** Önce eklentiyi kapatıp oyunu yenile; sorun kaybolduysa
[buraya](../../issues) yaz.

**İletişim:** Soru, öneri ya da eklenmesini istediğin bir skin için Discord'dan yaz: **`kaiser.ra`**
(Discord'da *Arkadaşlar → Arkadaş Ekle*, sonra adı yaz). Hatalar için [issue](../../issues) da açabilirsin.

**Masaüstünde çalıştırılan dosyalar:** zip'te program ya da betik yok, ama eklenti iki küçük dosyayı kendisi
oluşturur: `win-fix.ps1` (yalnızca *Alt+Tab'da oyun penceresi çoğalmasın* açıkken; gizli PowerShell,
`-ExecutionPolicy Bypass`) ve `task.cmd` (TETR.IO güncellenirken ya da eklentiyi kaldırırken). İkisi de
F9 → Diğer'den kapatılabilir; ayrıntılar yukarıdaki İngilizce tabloda.

Kaldırmak için: F9 → Diğer → *Eklentiyi kaldır*. Bütün ayarların açıklaması
[README.tr.txt](extension/README.tr.txt) dosyasında.
