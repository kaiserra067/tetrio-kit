# Privacy

RA Kit for TETR.IO does not collect, send or sell any data.

- **Where your settings live:** in your browser's extension storage (`chrome.storage.local`) or, in
  TETR.IO Desktop, in `%APPDATA%\tetrio-desktop\tetrio-skin\settings.json`. They never leave your computer.
- **Images, videos, sounds and music you upload** are stored in the same place (on desktop, music and videos are in the `music` folder
  next to `settings.json`) and are only used in the game on your screen. Music and videos are not included in backups.
- **No analytics, no tracking, no servers of ours.** The add-on only runs on `tetr.io` and only makes two
  requests itself, both for the game's own sound file on `tetr.io`: when the game loads that file, the add-on reads its
  first few KB too (the list of sound names, normally from your browser's cache), and listening to a game sound on the
  Sounds tab downloads it, like the game does.
- **Translation** is done on your computer from a list inside the add-on; nothing is sent to a translation service.
  Texts without a translation are remembered until the game closes, so you can copy them for a report; they are not sent.
- **Undo:** when you import a backup, the settings from before are kept in the same place for "Undo last import".
- **Copies on desktop:** `app-backup` (a copy of the add-on, to put it back after a TETR.IO update),
  `settings.backup.json` (your settings from before the last import or accepted settings file from Downloads) and
  `settings.broken.json` (a settings file that couldn't be read), all in `%APPDATA%\tetrio-desktop\tetrio-skin`.
- **Downloads folder (desktop):** at startup the add-on looks for `tetrio-kit-settings*.json` there and asks before
  using it. It reads no other files.
- **Log (off by default):** when you turn on "Keep a log", messages are written to the browser console and,
  on desktop, to a local `log.txt`. They stay on your computer.

## Permissions

| Permission | Why |
|---|---|
| `storage`, `unlimitedStorage` | Keep your settings and the skins, backgrounds and sounds you upload. |
| Host access to `tetr.io` | Replace skin, board and sound files inside the game, and translate its menus. |
