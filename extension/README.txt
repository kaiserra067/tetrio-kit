TETR.IO Kit (formerly TETR.IO Skin Yükleyici) — Install (Brave / Chrome / Edge)
(Türkçe: README.tr.txt)

1. Extract tetrio-kit-extension zip into a folder (e.g. Documents\tetrio-kit). Don't delete the folder; the add-on runs from it.
2. In Brave, type brave://extensions in the address bar.
3. Turn on "Developer mode" at the top right.
4. Click "Load unpacked" and choose the extracted folder (the one that contains manifest.json).
5. Pin the add-on to the toolbar (puzzle icon > pin).

On first install the panel opens in a large window and asks for your language first (English, Türkçe,
Deutsch, Русский, 中文, 日本語, 한국어; your browser's language is marked "suggested", Esc = Auto). You can change it any
time under More > "Language". "Auto" uses the browser's language (Windows' language on desktop) and falls
back to English.

Usage
- Built-in skins: click the add-on icon > "Built-in skins":
  "Default" (the game's own skin), "Clean Pro" (flat blocks, thin edge), "Flat Color" (each piece in its own
  color, no edge) or "Mono" (one color; pick it with the color buttons below or "Custom").
  They all use the same clear, hatched ghost; set its color in the ghost color row (e.g. a black ghost on a
  white board). The add-on also draws 6 more skins: "Glass", "Neon", "Pixel", "Candy", "Metal" and "Pastel".
  Built-in skins are drawn inside the add-on; the shared ghost is in presets\.
- Community skins: Skin tab > "Community skins" has 12 more: "Bevel", "Glossy Square", "Sticker", "Cute"
  (smiling blocks), "Watercolor", "Marble", "Stone Wall", "Retro Console", "Cracked", "Classic Shine",
  "Symbols" and "Pixel Arcade". They were made from openly licensed (CC0 / CC BY) block art shared online
  (Kenney, antony_morar, TinyWorlds, devurandom, Color Optimist, Iwan Gabovitch, Buch — OpenGameArt)
  and arranged in TETR.IO's layout. Hover a skin to see its author and license; details and links are in
  presets\skins\CREDITS.txt.
- Garbage blocks: Skin tab > "Garbage blocks". Changes how incoming garbage lines look, on top of whatever
  skin you use (including the game's own).
  * Default (first button): no change; the skin's own garbage stays.
  * TETR.IO black / gray / red: the game's own piece (same edge texture), black, in the game's normal
    garbage gray or deep red.
  * Black / Gray / Red from skin: the same, from the selected skin's piece (your uploaded skins and the
    built-in ones; with no skin selected the game's piece is used). These are made when the game loads.
  * Flat black, Hatched, Light gray (for a light board), Dark red.
  * Your image: "+ Upload your own garbage block" and pick one block image (the center is used if it isn't
    square). The image is kept in the list even if you switch to another option.
  Turn it on/off with the switch at the top right. Connected skins keep their own garbage.
- Ghost type (the 3 buttons below the ghost color; works with every skin, even with no skin selected):
  * Our ghost (colorless): framed, hatched white ghost.
  * Our ghost (in the piece's color): the same ghost in the falling piece's color, 50% transparent. With
    Clean Pro / Flat Color / Mono or your own skin, the colors are that skin's colors.
  * The skin's piece: the ghost becomes your skin's piece itself, 50% transparent and in the piece's color.
    With no skin selected TETR.IO's own piece is used.
  Colored ghosts are drawn at 50% regardless of TETR.IO's SHADOW VISIBILITY setting (if that is at 100%,
  colored ghosts don't kick in). These options only show the game's "COLORED SHADOW PIECE" setting as on
  while the add-on is on; your saved TETR.IO setting doesn't change. Picking a single ghost color turns the
  ghost type off.
- Your own skin: click the add-on icon > choose a block skin file > "Save skin".
  Every skin you save stays in "Your skins": click to select, × at the top right deletes (click twice: the
  first click asks "Delete?"). Deleting the skin in use goes back to the default. "Back to default" doesn't
  clear the list.
- Background: in the "Background" card choose an image from your computer. It replaces the game's own
  backgrounds (Quick Play floors included). Every image you upload stays in the list below the card; click
  to select, × (two clicks) deletes. "Custom background on" turns it on/off, "Remove" turns it off (the image
  stays in the list). How strong it looks is set by "background visibility" in TETR.IO's CONFIG. If "use
  custom background image" is on in the game, the game uses its own links and the add-on's image is ignored.
- Board tab:
  * Grid: fade the checkered squares with the slider (0% = gone). The outer frame isn't affected.
  * Grid style: the game's own lines, or a built-in look (lines, dots, crosses, boxes, checker), in any color.
    You can also upload your own grid: one square image repeated in every cell, or a 1024x1024 sheet in
    TETR.IO's grid layout. Brightness still follows "grid visibility" in the game's CONFIG (10% by default).
  * Invert colors: the board background turns white and the grid lines black; opacities stay the same.
    The game's text (countdown, GO!, QUAD, COMBO…) gets a black outline so it reads on white.
  * Background color: paints the board's background in one color. The swatches are the colors of the skin
    you use (its Z L O S I J T pieces, hold and garbage) plus black and white; "Custom" picks any color and
    the crossed-out swatch goes back to the game's own. Opacity still follows "board visibility" in the
    game's CONFIG.
  * Outer frame: "Make the frame black" turns the board's edge lines and the side bars' frame black.
  * Placed pieces > "Look exactly like garbage": every piece that lands becomes the same block as garbage
    lines (your skin's garbage, or the one picked under Skin > Garbage blocks), so the stack and incoming
    garbage look identical. It can't be on together with "Paint in one color".
  * Placed pieces > "Paint in one color": paints every block that lands on the board one color (black or any color you like).
    The falling piece, ghost, hold and next keep their colors. With "Keep garbage lines in their own color"
    incoming garbage stays easy to tell apart.
- Sounds tab: for each sound (move, rotate, hold, hard drop, line clears, combo, B2B, garbage…) pick your own
  file (MP3/OGG/WAV, max 3 MB) or just change the volume (0% = mute).
  "Orig ▶" plays the game's own sound, "New ▶" plays yours. Picking a sound from "Other sounds" plays the
  game's version right away.
  Quad (4 lines) is "clearquad"; 4 lines while a B2B chain is going is "B2B Quad" (clearbtb).
  Big spikes play "Spike thunder" (thunder1-6); breaking a long B2B chain plays "Surge".
  "Rise with combo": line clear sounds get higher as the combo grows (+1 octave at combo 16) and ~3 dB louder
  on power combos (7+). The game's own combo tones keep playing.
- "Mute the game's "thud" sounds when clearing lines" (on by default): when a piece lands the game plays
  hard drop + hit + floor. If you replaced the line clear sound, those three are muted on the piece that
  clears lines, so only your sound is heard. On pieces that don't clear lines they play as usual.
- Combo set from one sound: on the Sounds tab load a short sound with "Choose sound" and press "Make combo
  set". The add-on makes all 16 combo steps and their power versions: it cuts leading silence, raises the
  pitch a little on each step (adjustable), lengthens the sound as the combo rises like in the game (can be
  turned off) and matches loudness to the game's combo sounds. Making a new set deletes the old one.
  "Other sounds" lists all of the game's sounds (the list fills after opening TETR.IO once with the add-on on).
- Music (Sounds tab): add your own songs with "Add music" (MP3, OGG, WAV, M4A; up to 25 MB each, several at
  once). "Playlist" plays your songs instead of all of the game's music (random or list order; menus can keep
  the game's music); "Song by song" lets you pick which of the game's songs each of yours replaces, one by one
  or a whole group (menu, calm, battle, special) at once. Each song's loudness is measured when you add it and
  it plays as loud as the game's music; the game's own music volume still applies, and each song has its own
  volume slider. Your songs loop from start to end. The "zenith tower" music can't be replaced.
  Music files aren't included in backups or in "Save for desktop"; add them on each device. On TETR.IO Desktop
  they are kept in %APPDATA%\tetrio-desktop\tetrio-skin\music.
- Turning the add-on on/off: the "Add-on on" switch at the very top. Turn it off and press "Reload game" and
  the game runs as if the add-on weren't installed; your settings are kept and come back when you turn it on.
- Game tab > "Skip end-of-game banners" (on by default): the results screen opens without waiting for the
  VICTORY, DEFEAT, WINNER!, FINISH and GAME OVER banners (Tetra League, custom rooms, Quick Play, solo).
- Game tab > "My board always in the center" (off by default): in Tetra League and custom rooms your board
  stays big in the center and the opponents' boards are small, spread left and right in turn. In 1v1 the
  opponent shows small on the right (normally the two boards are side by side at the same size). While
  spectating and in Quick Play the game's own layout stays.
- Game tab > "FPS limit" (unlimited by default): limits how many frames per second the game draws.
  Type a number (10–1000) and press Enter, or use a quick button (Unlimited / 240 / 144 / 90 / 60). Empty or
  0 = unlimited. The browser never gives more frames than the monitor's refresh rate, so the limit can only
  lower it: on a 180 Hz monitor unlimited = 180 FPS, and 240 also stays 180 (it then acts as unlimited, no
  frames are skipped). Exact divisors of the monitor rate look smoothest (90 and 60 for 180 Hz); other values
  give uneven frame spacing. The game's speed doesn't change. While the tab is in the background the game's
  own 10 FPS applies. Press F8 in game to check.
- Game tab > "Block ads" (off by default): cuts tetr.io's connections to ad servers (Freestar, Google ads,
  Amazon and bidding servers; 44 domains in total, listed in adblock-rules.json). When ads fail to load the
  game hides the ad boxes itself and switches to its ad-free layout. Only connections made by the tetr.io page
  are blocked; other sites are not touched. The game's own servers, error reports, payment page and reCAPTCHA
  are left alone. Reload the game after changing it. It works fine together with Brave Shields.
- The "Reload game" button at the top is on every tab. It turns amber when a setting that affects the game
  changes; click it to reload open TETR.IO tabs and it goes back to normal.
- More tab > "Back up settings": "Export" saves all your settings (saved skins, backgrounds, sounds, board,
  game) to one file (tetrio-kit-backup-DATE.json). "Import" lets you pick that file; it shows what's inside,
  and "Apply" replaces your current settings with the backup. A backup file also moves between the Brave
  add-on and TETR.IO Desktop.
- More tab > "Log" > "Keep a log" (off by default): only for troubleshooting. When on, the add-on writes what
  it does to the browser console (F12) and, on desktop, to resources\app\log.txt. When off nothing is
  written and an old log.txt is deleted on the next start.
- If the popup closes while you pick a file, use "Open in a large window".

TETR.IO Desktop (desktop app) — the add-on for the desktop app
Every feature (skin, ghost, background, board, sounds, skipping end banners, centered board, FPS limit,
ad blocking) also works in TETR.IO Desktop. TETR.IO PLUS is not needed.

A) If TETR.IO PLUS is installed, remove it first (TETR.IO PLUS modifies the app's app.asar; the cleanest
   way is to reinstall TETR.IO):
   1. Windows Settings > Apps > Installed apps > TETR.IO > Uninstall.
      (Your account and game settings live in %APPDATA%\tetrio-desktop and are not deleted.)
   2. Optionally delete TETR.IO PLUS's own data too: the %APPDATA%\tetrio-desktop\tetrioplus folder.
   3. Download and install TETR.IO Desktop from the official site: https://tetr.io/about/desktop/
      Close it if it opens after installing.

B) Install (once; with TETR.IO Desktop closed). You don't run any program or script:
   1. Press Win+R, paste this and press Enter:  %LOCALAPPDATA%\Programs\tetrio-desktop\resources
   2. In that folder rename two things (F2):
        app.asar           ->  tetrio.asar
        app.asar.unpacked  ->  tetrio.asar.unpacked
      (If Windows hides file extensions app.asar may show as "app"; turn on View > Show > File name
      extensions.)
   3. Drag the app folder from the tetrio-kit-desktop zip into this resources folder.
      In the end resources should contain: app (folder), tetrio.asar, tetrio.asar.unpacked.
   4. Start TETR.IO Desktop. The first time, the settings window opens by itself and asks for your
      language. After that press F9 in game for settings (see below).
   To install a new version of the add-on: close TETR.IO, drag the new app folder from the desktop zip into resources
   again and choose "Replace the files" (no renaming needed, that's already done).

Why the renaming: on startup the app looks for app.asar first, and if it's missing, the app folder.
With app.asar renamed our app folder is opened; it prepares the add-on and starts the real app (tetrio.asar)
as is. None of the real app's files are changed.

Settings (F9): press F9 in game; the same panel as the Brave add-on opens in a separate window (Skin, Board,
  Sounds, Game, More). Changes are saved right away (%APPDATA%\tetrio-desktop\tetrio-skin\settings.json).
  To see them in game press the panel's reload button, or choose "Reload now" in the question that appears
  when you close the window ("Later" if you're in a match; they load on the next start). F9 also closes it.
  The panel is a separate window, independent of TETR.IO: it has its own taskbar button (Alt+Tab works too)
  and remembers its position/size. When you minimize or close it, the game comes to the front and the mouse
  goes back to the game.
  Cursor freeze in fullscreen: with some GPUs (AMD included) the cursor image gets stuck in fullscreen (the
  cursor moves invisibly, clicks work, Alt+Tab fixes it). The add-on runs TETR.IO without the fullscreen mode
  that causes this (Chromium: --disable-direct-composition); FPS doesn't change. It can be turned off under
  F9 > More > Desktop > "Prevent cursor freeze in fullscreen" (takes effect after restarting TETR.IO).
  Copies of TETR.IO in Alt+Tab: in fullscreen Windows 11's Alt+Tab could fill up with copies of the game
  window (one more each time you switched back to the game, and when the title changed at match start/end or
  while queueing; they only went away when Explorer restarted). The add-on prevents this: while TETR.IO is
  fullscreen it puts back the window's caption style (no title bar appears; windowed mode is unchanged).
  Electron can't change a window style itself, so a small hidden helper does it: the file
  %APPDATA%\tetrio-desktop\tetrio-skin\win-fix.ps1 is written at startup and run with PowerShell while
  TETR.IO is open (no window opens; it only changes that one style bit of TETR.IO's own window). It also
  tells the taskbar that the window is fullscreen, so the taskbar stays hidden behind the game.
F9 > More > "Desktop" (desktop only): TETR.IO and add-on versions, buttons that open the log file, the
  settings folder and TETR.IO's install folder, and the auto-reinstall switch.
F9 > More > "Uninstall add-on": TETR.IO closes, the add-on is deleted (the names are changed back) and
  TETR.IO starts again in its original state. Your settings are kept; they come back if you install again.
To bring over your Brave settings: in Brave, add-on > More > "Back up settings" > "Export", then in TETR.IO
  Desktop F9 > More > "Import". (The old way works too: "Save settings for desktop" in Brave saves
  tetrio-kit-settings.json to Downloads; TETR.IO Desktop uses whichever is newer, that file or what was saved
  with F9.)
When TETR.IO Desktop updates: an update normally deletes the add-on. The add-on handles this itself: on every
  start it keeps a copy of itself in %APPDATA%\tetrio-desktop\tetrio-skin\app-backup; when TETR.IO starts
  installing an update the add-on closes TETR.IO, lets the update install silently the same way, then
  restores itself and starts TETR.IO (takes about half a minute, no window opens). For this a small command
  file named %APPDATA%\tetrio-desktop\tetrio-skin\task.cmd is written and run at that moment, and it deletes
  itself when done; what it did is written to repair-log.txt in the same folder. (TETR.IO itself also starts
  its update through cmd.) You can turn this off with F9 > More > "Reinstall the add-on after TETR.IO
  updates"; if it's off, repeat the install in B after an update.
  If something goes wrong TETR.IO starts without the add-on; repeat the install in B.
To uninstall by hand: delete the resources\app folder, rename tetrio.asar -> app.asar and
  tetrio.asar.unpacked -> app.asar.unpacked.
Upgrading from v1.8 or older: the settings file (ayarlar.json -> settings.json) and the backup folder
  (app-yedek -> app-backup) are renamed to English names automatically on first start; nothing is lost.

Notes:
  - Ad blocking on desktop cuts requests to ad servers with the same list as the browser; it doesn't touch
    the game's settings. It's off if F9 > Game > "Block ads" is off.
  - FPS: on desktop you can go above a 180 Hz monitor. In TETR.IO > CONFIG turn VSYNC off and set
    "maximum framerate" to 240 (the game's own setting). The add-on's FPS limit is only for lowering it.
  - To see whether it works: turn on F9 > More > "Keep a log", restart TETR.IO and look at
    resources\app\log.txt (lines like "settings loaded", "add-on loaded", "ad blocking is working").
  - If the app says "TETR.IO not found (resources\tetrio.asar)", the renaming in B-2 hasn't been done.
  - Tested with TETR.IO Desktop 11 (Electron 44).

Supported formats
- TETR.IO's new format (square, 5x2 blocks — the game's tetrio.png layout)
- Connected skins (square, large sheet)
- Old 12-block strip (e.g. 372x30): Z L O S I J T, ghost, hold, garbage, dark garbage, topout
- Convert other formats first with https://you.have.fail/ed/at/tetrio/omniskin/

Notes
- The skin only shows on your screen; opponents see their own skins.
- Visual changes only; the game's mechanics are not touched.
- A big TETR.IO update may break the add-on; then use "Back to default" or turn the add-on off.
