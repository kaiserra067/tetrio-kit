# Contributing

No build step or packages. You need Node.js 20+ and Python 3.9+ only for the checks.

1. Edit files in `extension/`. Most files in `desktop/app/panel` and `desktop/app/tskin` are copies of them; only
   `main.js`, `panel-preload.js` and `tskin-preload.js` belong to the desktop version.
2. Run:

   ```
   python tools/build.py sync     copy extension/ to desktop/app/
   python tools/build.py check    copies, syntax, translations, element ids
   node --test tests/*.test.js
   python tools/build.py zip      writes dist/*.zip
   ```

**Texts:** panel texts are in `extension/i18n-data.js` (English, Turkish, German, Russian, Chinese, Japanese,
Korean); the English text is the key. The game's own menus and its in-match labels (second list) are in
`extension/gamelang-data.js` (`en|tr|de|ru|zh|ja|ko`, `#` = a number). Better translations are very welcome. Please write your own; don't copy
from other translation projects.

**Not accepted:** in-game advice, macros, changes to timing or handling, information about opponents the game
doesn't show, use of TETR.IO's main API, hiding the game's "client modified" notice, or art and sounds without an
open license.
