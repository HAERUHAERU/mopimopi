# MopiMopi

[한국어](./README.md) | **English**

A meter skin for ACT OverlayPlugin in Final Fantasy XIV.
Almost everything can be changed in the settings, so you can style the DPS and HPS tables the way you like.

> 🚀 Need more features? Try Haeru's **[HaeruBoard](https://github.com/HAERUHAERU/HaeruBoard)** overlay skin.

## Installation

You need [OverlayPlugin](https://github.com/OverlayPlugin/OverlayPlugin) installed in ACT. OverlayPlugin includes a MopiMopi preset, so you don't have to enter the address yourself.

1. ACT → **Plugins** tab → **OverlayPlugin.dll** tab → **New**
2. Enter `MopiMopi` in **Name**
3. Choose **MopiMopi** in **Preset**
4. **OK**

To add it without the preset, choose **Custom** as the preset and **MiniParse** as the type, then enter this address in **URL**:

```
https://haeruhaeru.github.io/mopimopi/
```

MopiMopi works with OverlayPlugin only. The standalone ACTWebSocket plugin is not supported.

## If the screen looks wrong after an update

If the overlay looks blank or broken right after an update, press **Reload overlay** in the OverlayPlugin overlay settings or restart ACT. Your saved settings are kept.

## Features

- **Data**: which columns to show and in what order, role filters, number format (integer, decimals, units), name display, short skill names for MaxHit
- **Design**: fonts, colors, opacity, sizes, per-column alignment, padding and width, corners, bar style and animation
- **Raid mode**: switches to a 24-player table when there are many people
- **History, capture and end encounter** buttons
- **Overlay**: resolution, standby mode (auto hide), hide notice, background image
- **Tools**: backup, restore and reset, and sharing your settings with others as text
- 8 languages: 한국어 · 日本語 · English · Deutsch · Français · 简体中文 · 繁體中文 · Español
- Settings are saved in the browser (`localStorage`)

## Maintenance

- Jobs, colors, icons, the calculation code and fonts (`shared/`) are generated in HaeruBoard and copied here. Don't edit them here; run `pnpm skins:sync` in HaeruBoard.
- When deploying, change every `?v=` date (`YYYY-MM-DD`) in `index.html` to that day. The version shown in the skin comes from this value, and it keeps old cached files from mixing with new ones.
- Plain HTML and JavaScript deployed as-is, with no build step (no jQuery). Only syntax that runs in OverlayPlugin's built-in browser (Chromium 95) is used.

| File | Purpose |
| --- | --- |
| `js/ui.js` | App frame: saving and loading settings, menus, screen switching, window size |
| `js/process.js` | Draws the combat table, 24-player table and history |
| `js/theme.js` | Turns your colors and sizes into one stylesheet |
| `js/settings.js` | Settings screen (lists, tabs, dropdowns, preview, sharing) |
| `js/dom.js` | Small screen helpers (select, show and hide) |
| `js/init.js` | Default settings |
| `js/lang.js` · `js/dic.js` | Menu definitions and text (8 languages) |
| `js/core.js` | Connection to the shared core, preview data |
| `css/mopimopi.css` | Styles |
| `shared/` | Job data, icons, shared core and fonts copied from HaeruBoard |

## License

[MIT](LICENSE). You may use, modify and redistribute it freely; please keep the copyright and license notice.

These bundled files keep their own licenses:

| File | License |
| --- | --- |
| `js/jscolor.js` | [jscolor](https://jscolor.com) — GPL-3.0 (or jscolor's commercial license) |
| `font/DS-DIGIB.*` | DS-Digital font by Dusit Supasawat — its author's license |
| `shared/fonts/material-icons.*` | Apache-2.0 (`shared/fonts/LICENSE-material-icons.txt`) |
| `shared/fonts/roboto-condensed*` | SIL Open Font License 1.1 (`shared/fonts/LICENSE-roboto-condensed.txt`) |

FINAL FANTASY XIV names, job icons and other game assets are © SQUARE ENIX CO., LTD. and are not covered by the MIT License.
