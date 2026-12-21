# MopiMopi

[한국어](./README.md) | **English**

<img alt="image" src="https://github.com/user-attachments/assets/ed545e52-baf8-4f54-8e8b-d6e92f4cd976" />

A meter skin for ACT OverlayPlugin in Final Fantasy XIV.
Almost everything can be changed in the settings, so you can style the DPS and HPS tables the way you like.

> 🚀 Need more features? Try Haeru's **[HaeruBoard](https://github.com/HAERUHAERU/HaeruBoard)** overlay skin.

## Features

- **Data**: which columns to show and in what order, role filters, number format (integer, decimals, units), name display, short skill names for MaxHit
- **Design**: fonts, colors, opacity, sizes, per-column alignment, padding and width, corners, bar style and animation
- **Raid mode**: switches to a 24-player table when there are many people
- **History, capture and end encounter** buttons
- **Overlay**: resolution, standby mode (auto hide), hide notice, background image
- **Tools**: backup, restore and reset, and sharing your settings with others as text
- 8 languages: 한국어 · 日本語 · English · Deutsch · Français · 简体中文 · 繁體中文 · Español
- Settings are saved in the browser (`localStorage`)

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

## Using it with WebSocket

### In OverlayPlugin: when `?HOST_PORT=ws://127.0.0.1/fake/` is added to the URL

When **This is an overlay that requires ACTWebSocket** is checked in the OverlayPlugin overlay settings (the MopiMopi preset checks it for you), OverlayPlugin adds this to the URL by itself. It's how OverlayPlugin passes the data, so this is normal.

- You don't need to do anything. Leave it as it is.
- Don't replace it with an address from "Outside OverlayPlugin" below. That part is for people who use the skin outside ACT.

### Outside OverlayPlugin: add a WebSocket address yourself

This only applies when you open the skin somewhere other than an ACT OverlayPlugin overlay (Browsingway, OBS, a regular browser and so on). Add the WebSocket address of the program that sends the data to the end of the skin's URL.

| Program sending the data | Add to the URL |
| --- | --- |
| ACT OverlayPlugin's **WSServer** | Copy the address shown after you start the server in the WSServer tab (e.g. `?HOST_PORT=ws://127.0.0.1:10501/`) |
| IINACT | `?HOST_PORT=ws://127.0.0.1:10501` |

```
https://haeruhaeru.github.io/mopimopi/?HOST_PORT=ws://127.0.0.1:10501
```

- Both address forms work: `?HOST_PORT=ws://…` (old ACTWebSocket protocol) and `?OVERLAY_WS=ws://…/ws` (OverlayPlugin protocol). If you already use one, keep it.
- Change the port (`10501`) to match your server. If SSL is on in WSServer, use `wss://` instead of `ws://`.
- The data stays on your own PC (`127.0.0.1`).

## If the screen looks wrong after an update

If the overlay looks blank or broken right after an update, press **Reload overlay** in the OverlayPlugin overlay settings or restart ACT. Your saved settings are kept.

## Maintenance

- Jobs, colors, icons, the calculation code and fonts (`shared/`) are generated in HaeruBoard and copied here. Don't edit them here; run `pnpm skins:sync` in HaeruBoard.
- When deploying, change every `?v=` date (`YYYY-MM-DD`) in `index.html` to that day. The version shown in the skin comes from this value, and it keeps old cached files from mixing with new ones.
- Plain HTML and JavaScript deployed as-is, with no build step (no jQuery). Only syntax that runs in OverlayPlugin's built-in browser (Chromium 95) is used.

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
