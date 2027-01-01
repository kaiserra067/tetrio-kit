RA Kit for TETR.IO (formerly TETR.IO Kit) — Install (Brave / Chrome / Edge)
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
  white board). The add-on also draws 20 more skins: "Glass", "Neon", "Pixel", "Candy", "Metal", "Pastel",
  "Arcade Gloss" (beveled, strong shine), "16-bit" and "Pixel Jelly" (pixel art), "Color-blind friendly", "Lava Crust",
  "Stained Glass", "Wood Inlay", "Origami", "Circuit Board", "Galaxy", "Embroidery", "Paper Lantern", "Holo Foil"
  and "Ink Brush".
  Built-in skins are drawn inside the add-on; the shared ghost is in presets\.
- Community skins: Skin tab > "Community skins" has 44 more, among them "Bevel", "Glossy Square", "Sticker", "Cute"
  (smiling blocks), "Watercolor", "Marble", "Stone Wall", "Retro Console", "Cracked", "Classic Shine",
  "Symbols", "Pixel Arcade", "Pixel Ruby", "Pixel Plate", "Arcade Gem", "Puzzle Panel", "Crystal",
  "Gloss Button" and "Soft Fold". They were made from openly licensed (CC0 / CC BY) block art shared online
  (Kenney, antony_morar, TinyWorlds, devurandom, Color Optimist, Iwan Gabovitch, Buch, Kutejnikov,
  R3tr0BoiDX, Haley Halcyon, Matriax, PunyGames — OpenGameArt)
  and arranged in TETR.IO's layout. Hover a skin to see its author and license; details and links are in
  presets\skins\CREDITS.txt.
- Garbage blocks: Skin tab > "Garbage blocks". Changes how incoming garbage lines look, on top of whatever
  skin you use (including the game's own).
  * Default (first button): no change; the skin's own garbage stays.
  * From skin: the selected skin's piece (your uploaded skins and the built-in ones) in the color you pick
    from the row below: black, gray, red, blue, green, purple, orange or "Custom". With no skin selected the
    game's piece is used.
  * TETR.IO black / gray / red: the game's own piece (same edge texture), black, in the game's normal
    garbage gray or deep red. These and "From skin" are made when the game loads.
  * Flat black, Hatched, Light gray (for a light board), Dark red.
  * Your image: "+ Upload your own garbage block" and pick one block image (the center is used if it isn't
    square). The image is kept in the list even if you switch to another option.
  * Color by height: garbage changes color as it rises. Pick "Rainbow", one of the ready pairs (Lava = black to
    red) or your own bottom and top color; "Reverse" turns it upside down. The slider sets the row where the top
    color is reached. The texture still comes from the block picked above. Also works with connected skins.
  Turn it on/off with the switch at the top right. Connected skins keep their own garbage blocks.
- Ghost type (the buttons below the ghost color; works with every skin, even with no skin selected):
  * Our ghost (colorless): framed, hatched white ghost.
  * Our ghost (in the piece's color): the same ghost in the falling piece's color, see-through. With
    Clean Pro / Flat Color / Mono or your own skin, the colors are that skin's colors.
  * The skin's piece: the ghost becomes your skin's piece itself, see-through and in the piece's color.
    With no skin selected TETR.IO's own piece is used.
  * Frame: only the outline, in the piece's color.
  * The skin's frame: an outline taken from the border of the skin you use.
  Colored ghosts use the opacity you pick with the slider below them (50% by default), not TETR.IO's SHADOW
  VISIBILITY setting (if that is at 100%, colored ghosts don't kick in). These options only show the game's "COLORED SHADOW PIECE" setting as on
  while the add-on is on; your saved TETR.IO setting doesn't change. Picking a single ghost color turns the
  ghost type off.
- Your own skin: click the add-on icon > choose a block skin file > "Save skin".
  Every skin you save stays in "Your skins": click to select, × at the top right deletes (click twice: the
  first click asks "Delete?"). Deleting the skin in use goes back to the default. "Back to default" doesn't
  clear the list.
- Your own ghost: a ghost file uploaded on its own goes to "Your ghosts" and works with any skin. The one you pick
  stays when you change the skin, until you pick a ghost color or type; a saved skin with a ghost of its own uses that.
  If a square skin file looks wrong in the preview, change "Type" under it (simple or connected).
- Live backgrounds (Skin tab, off by default): 52 moving scenes instead of the game's backgrounds. They react to your own board:
  damage you receive, attacks you send, line clears, combos, all clears, a high stack and, if you like, every piece
  you drop. Each kind can be turned off; strength, brightness, accent color and quality can be set. The "Your
  picture" scenes use the picture or video from the "Background" card. Try the reactions with the buttons below the preview.
- Easy on the eyes: "Softer" or "Very calm" below the live background; "Game effects" in the Game tab for the game's own effects.
- Moving wallpaper: "Background" card > "+ Upload moving wallpaper". MP4, WebM or GIF, up to 60 MB, always without
  sound. It turns "Live backgrounds" on. If a video can't be played, its first picture is shown. If the game gets
  slower, use a smaller video or set the quality to "Low".
- Special wallpaper: "Background" card > "+ Load special wallpaper". A .rakbg file holds a picture or video together
  with effects made just for it. It turns "Live backgrounds" on and stays on this computer.
- Ready wallpapers: "Background" card > "Ready wallpapers" has 40 pictures in three groups: Sweet, Atmosphere
  and War.
- Background: in the "Background" card choose an image from your computer. It replaces the game's own
  backgrounds (Quick Play floors included). Every image you upload stays in the list below the card; click
  to select, × (two clicks) deletes. "Custom background on" turns it on/off, "Remove" turns it off (the image
  stays in the list). How strong it looks is set by "background visibility" in TETR.IO's CONFIG. If "use
  custom background image" is on in the game, the game uses its own links and the add-on's image is ignored.
- Profiles tab: "Save current settings" keeps your whole setup under a name; "Use" switches to it, "Update" saves your
  current settings into it. "Undo the last switch" brings back what you had before. "Ready profiles" set a finished look
  (skin, background, design, grid). Profiles for sounds only are at the top of the Sounds tab. Songs aren't copied into
  profiles. Profiles are part of "Back up settings"; importing a backup adds its profiles to yours.
- Board tab:
  * "Board size" makes your board smaller or larger (50% to 150%), with a preview beside it. It takes the place of
    "board zoom" in the game's CONFIG; 100% leaves that setting alone.
  * Grid: fade the checkered squares with the slider (0% = gone). The outer frame isn't affected.
  * Grid style: the game's own lines, or a built-in look (lines, dots, crosses, boxes, checker), in any color.
    You can also upload your own grid: one square image repeated in every cell, or a 1024x1024 sheet in
    TETR.IO's grid layout. Brightness still follows "grid visibility" in the game's CONFIG (10% by default).
  * Design (top of the tab): the HOLD and NEXT panels, the board's frame, its background and the grid in one style: "Neon",
    "Sakura", "Royal" or "Pixel". "Your own": pick the colors and upload a picture for the titles, or press "Download the
    template" (512x512, TETR.IO's own queue.png layout), paint over it and upload it. A design also replaces the winter
    event's look, including the snow on the stack. In Quick Play only the colors of the frame and background change.
  * Grid styles: Lines, Dots, Crosses, Boxes, Checker, Columns, Carbon, Diamonds, Rivets, or your own picture.
  * Cute patterns: 30 more, such as hearts, paws, cats, bunnies, strawberries and ice creams. Below them: size, in every
    cell or every other one, a slight tilt, thin lines around the cells, and one color, two colors or a pastel mix.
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
- Game tab > "Translate TETR.IO" (off by default): turn the switch on and pick a language on its right
  (Türkçe, Deutsch, Русский, 中文, 日本語, 한국어); the game's menus, settings, buttons and in-match labels
  (ATTACK, PIECES, COMBO...) change right away, no reload needed. Turn it off and everything is English again. This is an unofficial translation: chat, player
  and room names, the game's own warnings and legal texts are left as they are, and text without a
  translation stays in English. The languages of the game and of this panel are separate.
  In a match, a player whose name is exactly a label (such as "Attack") may be shown translated, only to you.
  Something still in English? "Copy untranslated texts" under Details lists what the game showed; it stays
  on your computer unless you send it.
- Game tab > "Ask before F5 reloads during a match" (on by default): while you're playing, F5 and Ctrl+R only
  work when pressed twice within 3 seconds.
- Game tab > "Skip end-of-game banners" (off by default): the results screen opens without waiting for the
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
- The "Reload game" button at the top is on every tab. It turns amber when a setting that affects the game
  changes; click it to reload open TETR.IO tabs and it goes back to normal.
- More tab > "Back up settings": "Export" saves all your settings (saved skins, backgrounds, sounds, board,
  game) to one file (tetrio-kit-backup-DATE.json). "Import" lets you pick that file; it shows what's inside,
  and "Apply" replaces your current settings with the backup (your music stays as it is; anything in the file that
  isn't a valid setting, such as a link to another server, is left out). It tells you first which of your saved things
  aren't in the file and would go. "Undo last import" brings the settings from before back; pressing it again swaps
  them once more. A backup file also moves between the Brave add-on and TETR.IO Desktop.
- More tab > "What's working now" > "Check": asks the open game which features are doing something. Skin, ghost,
  garbage, background and board are counted separately, so you can see which one a TETR.IO update has broken.
- More tab > "Log" > "Keep a log" (off by default): only for troubleshooting. When on, the add-on writes what
  it does to the browser console (F12) and, on desktop, to resources\app\log.txt. When off nothing is
  written and an old log.txt is deleted on the next start.
- If the popup closes while you pick a file, use "Open in a large window".

TETR.IO Desktop (desktop app) — the add-on for the desktop app
Every feature (skin, ghost, background, board, sounds, skipping end banners, centered board, FPS limit,
game translation) also works in TETR.IO Desktop. TETR.IO PLUS is not needed.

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
  cursor moves invisibly, clicks work, Alt+Tab fixes it). The add-on can run TETR.IO without the fullscreen mode
  that causes this (Chromium: --disable-direct-composition); on some PCs that adds a little latency. New
  installs are asked on the first start. It can be changed under
  F9 > More > Desktop > "Prevent cursor freeze in fullscreen" (takes effect after restarting TETR.IO).
  Since 1.14.1 it is only used if you played in fullscreen within the last two weeks: in a window the cursor
  doesn't freeze and frames reach the screen faster without it. Switch it off and on again to use it always.
  Copies of TETR.IO in Alt+Tab: in fullscreen Windows 11's Alt+Tab could fill up with copies of the game
  window (one more each time you switched back to the game, and when the title changed at match start/end or
  while queueing; they only went away when Explorer restarted). The add-on can prevent this (asked on
  the first start; F9 > More > Desktop > "No duplicate game windows in Alt+Tab"): while TETR.IO is
  fullscreen it puts back the window's caption style (no title bar appears; windowed mode is unchanged).
  Electron can't change a window style itself, so a small hidden helper does it: the file
  %APPDATA%\tetrio-desktop\tetrio-skin\win-fix.ps1 is written and run with a hidden PowerShell
  (-ExecutionPolicy Bypass, for that one file only) the first time the game goes fullscreen, until TETR.IO
  closes. It only changes that one style bit of TETR.IO's own window. With the option off it is never run. It also
  tells the taskbar that the window is fullscreen, so the taskbar stays hidden behind the game.
F9 > More > "Desktop" (desktop only): TETR.IO and add-on versions, buttons that open the log file, the
  settings folder and TETR.IO's install folder, and the auto-reinstall switch.
F9 > More > "Uninstall add-on": TETR.IO closes, the add-on is deleted (the names are changed back) and
  TETR.IO starts again in its original state. Your settings are kept; they come back if you install again.
To bring over your Brave settings: in Brave, add-on > More > "Back up settings" > "Export", then in TETR.IO
  Desktop F9 > More > "Import". (The old way works too: "Save settings for desktop" in Brave saves
  tetrio-kit-settings.json to Downloads; TETR.IO Desktop asks once whether to use it. If you say yes, your old
  settings are kept as settings.backup.json; "Undo last import" brings them back.)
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
  - FPS: on desktop you can go above a 180 Hz monitor. In TETR.IO > CONFIG turn VSYNC off and set
    "maximum framerate" to 240 (the game's own setting). The add-on's FPS limit is only for lowering it.
  - To see whether it works: turn on F9 > More > "Keep a log", restart TETR.IO and look at
    resources\app\log.txt (lines like "settings loaded", "add-on loaded").
  - If the app says "TETR.IO not found (resources\tetrio.asar)", the renaming in B-2 hasn't been done.
  - Tested with TETR.IO Desktop 11 (Electron 44).

Supported formats
- TETR.IO's new format (square, 5x2 blocks — the game's tetrio.png layout)
- Connected skins (square, large sheet)
- Old 12-block strip (e.g. 372x30): Z L O S I J T, ghost, hold, garbage, dark garbage, topout
- Convert other formats first with https://you.have.fail/ed/at/tetrio/omniskin/

Notes
- The skin only shows on your screen; opponents see their own skins.
- Visual and audio changes only; the game's mechanics are not touched.
- Please don't report bugs to TETR.IO while the add-on is on. Turn it off, reload the game and check whether the
  problem is still there first.
- A big TETR.IO update may break the add-on; then use "Back to default" or turn the add-on off.
