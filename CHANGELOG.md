# Changelog

## 1.15.0

**New**
- *Live backgrounds* (Skin tab, off by default): 43 moving scenes that react to your match: damage you receive, attacks you
  send, line clears, combos, all clears, a high stack and, if you like, every piece you drop. Each kind can be turned off;
  strength, brightness, accent color and quality can be set. Six of them bring your own background picture to life.
- 10 new skins drawn for the add-on, and 25 new community skins.
- 30 cute grid patterns (hearts, paws, cats, bunnies, strawberries ...) with size, every other cell, thin lines, a tilt, two colors
  or a pastel mix.
- 10 ready wallpapers, under *Background*, and your own moving wallpaper: upload an MP4, WebM or GIF (up to 60 MB, no sound).
- Two new ghost types: *Frame* (only the outline, in the piece's color) and *The skin's frame*, taken from the border of the
  skin you use.

**Performance**
- The settings window opens faster: pictures are small and only loaded when you see them.
- Only the scene you picked is loaded into the game, in the background.

## 1.14.2

- Translation inside a match: texts with letters such as Ş or İ left their old versions on the graphics card each time they changed.
  Memory went up by several GB during long matches. Texts are now updated in place, and old versions are let go.
- Desktop: closing the game with the settings window open no longer leaves TETR.IO running in the background.

## 1.14.1

Performance only; nothing looks or sounds different.

- *Color by height* costs almost nothing in frames where no block has moved, and creates no garbage for the engine to clean up.
- Translation: no forced page layouts and no search through the whole page during a match any more; new letters are drawn
  2.5 times faster and sent to the graphics card together.
- Desktop: settings are saved in the background, and a change only rewrites what changed. Before, every change stopped the
  process that passes your keys on to the game.
- Desktop: *Prevent cursor freeze in fullscreen* adds an extra copy to every frame, also in a window, where it isn't needed. It is
  now only used if you play in fullscreen (within the last two weeks), or if you switch it on by hand.
- Desktop: the Alt+Tab helper starts with low priority and closes a minute after you leave fullscreen.
- Less memory: files are let go once they are loaded, and the same sound under two names is kept once.
- An FPS limit equal to the game's own limit no longer halves the frame rate on some monitors.

## 1.14.0

New name: **RA Kit for TETR.IO** (formerly TETR.IO Kit). Your settings stay.

**New**
- *Translate TETR.IO* (Game tab, off by default): the game's menus and in-match labels in Türkçe, Deutsch, Русский, 中文, 日本語 or 한국어.
  Applies without a reload. Unofficial; chat, names and the game's warnings are left alone.
- Ghost opacity slider, and "Your ghosts": a ghost uploaded on its own is kept, works with any skin and stays when you change
  the skin.
- F5 / Ctrl+R need a second press during a match.
- *What's working now* (More tab) shows which features are active in the open game, each counted on its own.
- *Undo last import* (More tab). Before an import you see which of your saved things aren't in the file.
- 10 new skins. Drawn for the add-on: *Arcade Gloss*, *16-bit*, *Pixel Jelly*. Community: *Pixel Ruby*, *Pixel Plate*,
  *Arcade Gem*, *Puzzle Panel*, *Crystal*, *Gloss Button*, *Soft Fold*.
- *Designs* (Board tab): the HOLD / NEXT panels, the board's frame, background and grid in one style, like the winter event
  does it. *Neon*, *Sakura*, *Royal*, *Pixel*, or your own: pick colors, add a picture, or paint over a template.
- Four new grid styles: *Columns*, *Carbon*, *Diamonds*, *Rivets*.
- *Color by height* for garbage (Skin tab, off by default): it fades from one color to another as it rises. Pick your own
  two colors, a ready pair or the rainbow. Works with every garbage block and on every board you see.
- Garbage made from your skin can have any color. *From skin* replaces the separate black, gray and red options; what
  you had picked stays.
- New built-in skin with color-blind friendly colors (not yet tried by a color-blind player; feedback welcome).
- Desktop: the frozen-cursor and Alt+Tab fixes are asked about on new installs and can be turned off separately.

**Changed**
- *Skip end-of-game banners* is off by default. If you never touched the switch, turn it on again in the Game tab.
- Ad blocking was removed.
- Importing a backup only takes valid settings; links to other servers are dropped. Your music stays.

**Fixed**
- Desktop: a settings file in Downloads no longer replaces your settings without asking; the old ones are kept.
- Desktop: a damaged `settings.json` is kept as `settings.broken.json` instead of being overwritten, and the two
  Windows fixes stay off until you're asked again.
- Desktop: the settings window shows the new settings (and language) right after an import.
- An empty file can no longer be imported over your settings.
- The "Reload game" light goes out only when the game itself has really reloaded with your settings (not when another
  tetr.io page opens), and warns if you're in a match.
- Your own music starts with far less stutter: songs are stored in small pieces (older ones are converted when you open
  the panel). If the game fades a song in, yours can't get too loud any more.
- The Russian panel no longer pushes the "large window" button out of view.
- Skin type is detected from the size and can be corrected by hand.
- Two open panels no longer overwrite each other's changes.
- The first custom sound after opening the game is played; code waiting for a replaced sound to end keeps working.

Older versions: see [Releases](../../releases).
