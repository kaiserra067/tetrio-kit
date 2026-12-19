# Privacy

TETR.IO Kit does not collect, send or sell any data.

- **Where your settings live:** in your browser's extension storage (`chrome.storage.local`) or, in
  TETR.IO Desktop, in `%APPDATA%\tetrio-desktop\tetrio-skin\settings.json`. They never leave your computer.
- **Images and sounds you upload** (skins, backgrounds, garbage blocks, sound files) are stored in the same
  place and are only used to draw the game on your screen.
- **No analytics, no tracking, no remote servers.** The add-on makes no network requests of its own. It only
  runs on `tetr.io`.
- **Ad blocking (off by default):** when you turn it on, a fixed list of ad-server domains
  (`adblock-rules.json`) is blocked for pages opened by tetr.io. Nothing is logged or sent anywhere.
- **Log (off by default):** when you turn on "Keep a log", messages are written to the browser console and,
  on desktop, to a local `log.txt`. They stay on your computer.

## Permissions

| Permission | Why |
|---|---|
| `storage`, `unlimitedStorage` | Keep your settings and the skins, backgrounds and sounds you upload. |
| `declarativeNetRequest` | Optional ad blocking on tetr.io (off by default). |
| Host access to `tetr.io` | Replace skin, board and sound files inside the game. |
