# Wonder Farm · Cloud Town

Wonder Farm is a pixel-art farming game set on four floating islands. Grow crops, breed hybrid seeds, and turn your harvest into goods for Sky Port orders. The game supports English and Simplified Chinese.

## Features

- Tend up to 16 plots per island. Crops keep growing while you're away and stay fresh once ripe.
- Combine pollen from two different crops to breed a hybrid. Special weather can give crops valuable traits.
- Sell your harvest or store it for recipes and orders. Spend stamps on decorations and permanent upgrades.
- Save progress automatically in your browser. Use **Manage save** to export an HTML copy with your progress included.

## Run locally

Serve the repository with a static web server. No build step or package installation is required. With Python 3, run this command from the repository root.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Choose **EN** or **中文** on the title screen, then select **Start game**.

## Saves

Autosaves use `localStorage`. Return with the same browser profile, protocol, hostname, and port to continue an existing game. Progress from a directly opened file stays separate from the local server.

Keep the server running while exporting through **Manage save**. The game bundles its scripts, styles, and current progress into one HTML file. You can open that copy offline and export it again.

## Project layout

- [index.html](index.html) contains the page markup and lists the stylesheets and scripts in load order.
- [styles/](styles/) contains shared and screen-specific CSS.
- [src/main.js](src/main.js) starts the game and runs the update and rendering loops.
- [src/core/](src/core/) handles shared state, saves, exports, audio, motion settings, and common UI controls.
- [src/art/](src/art/) draws the pixel artwork. [src/render/](src/render/) combines scenes and creates postcards.
- [src/](src/) groups gameplay by feature in `farm/`, `islands/`, `ranch/`, `port/`, `town/`, and `market/`. The title screen and rewards live in `welcome/`, and English translations live in `i18n/`.

The game uses deferred classic scripts that share state and functions with the HTML event handlers. When adding a script or stylesheet, link it from `index.html` under `src/` or `styles/` so [the exporter](src/core/export.js) includes it automatically. Load startup code last.
