# Wonder Farm · Cloud Town

Wonder Farm is a pixel-art farming game set on four floating islands. Grow crops, breed hybrid seeds, and turn your harvest into goods for Sky Port orders. The game supports English and Simplified Chinese.

## Features

- Tend up to 16 plots per island. Crops keep growing while you're away and stay fresh once ripe.
- Combine pollen from two different crops to breed a hybrid. Special weather can give crops valuable traits.
- Sell your harvest or store it for recipes and orders. Spend stamps on decorations and permanent upgrades.
- Save progress automatically in your browser. Use **Manage save** to export an HTML copy with your progress included.
- Compare the weight of your biggest harvest and your album progress with friends. Choose a nickname and an animal portrait in **Ranks** or **Pals**.

## Run locally

For live rankings and friend requests, run the bundled server with Node.js 24 or later. No build step or package installation is required.

```sh
node server.cjs
```

For a static site with manual scorecards, you can also run Python 3 from the repository root.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Choose **EN** or **中文** on the title screen, then select **Start game**.

## Rankings and friends

- **Ranks → Heaviest** uses each player's heaviest individual crop in kilograms. Selling and storing both count. **My top 10** keeps your previous harvest records.
- **Album** counts unique fruit and quality combinations on the four islands, up to 144. Zero scores stay off the board. Ties share the same place. The server shows the first 50 players and your own place even outside that list.
- **Pals → Share scorecard** copies a snapshot of your name, portrait, card ID, timestamp and scores. Each friend can paste it into **Add friend**. Import a newer card to refresh a snapshot. Cards work offline and on static hosts.
- **Ranks → Server → Agree and join** enables automatic score updates. Both friends must join the same server. Copy the eight-character code in **Pals**, send a request and accept it in the other browser. Live scores take precedence over a matching card. Test both players locally with separate browser profiles.
- Enrolled players share their nickname, portrait, code, heaviest crop and per-island counts with other participants. Only accepted contacts receive a matching card ID. Browser storage holds the private credential separately from game exports. Clearing site data loses access. **Edit profile → Leave server** removes the server profile and friendships while retaining the farm.

The server listens on `127.0.0.1:8000` by default. Configure `HOST`, `PORT` and `FARM_DB` as needed. The default SQLite file is in a sibling directory named after the checkout, e.g. `../.Wonder-Farm-Web-data/farm.sqlite`. Keep this data outside the web root. For shared play run the Node service behind HTTPS on a common origin with a persistent database and preserve the original Host header. Static hosting alone supports scorecards. Scores are reported by the game client and are intended for friendly play.

Run the test suite with `node --test`.

## Saves

Autosaves use `localStorage`. Return with the same browser profile, protocol, hostname, and port to continue an existing game. Progress from a directly opened file stays separate from the local server.

Keep the server running while exporting through **Manage save**. The game bundles its scripts, styles, and current progress into one HTML file. You can open that copy offline and export it again.

## Project layout

- [index.html](index.html) contains the page markup and lists the stylesheets and scripts in load order.
- [styles/](styles/) contains shared and screen-specific CSS.
- [src/main.js](src/main.js) starts the game and runs the update and rendering loops.
- [src/core/](src/core/) handles shared state, saves, exports, audio, motion settings, and common UI controls.
- [src/art/](src/art/) draws the pixel artwork. [src/render/](src/render/) combines scenes and creates postcards.
- [src/social/](src/social/) handles profiles, scorecards, rankings and contacts. [server.cjs](server.cjs) serves the game and its optional same-origin API.
- [src/](src/) groups gameplay by feature in `farm/`, `islands/`, `ranch/`, `port/`, `town/`, and `market/`. The title screen and rewards live in `welcome/`, and English translations live in `i18n/`.

The game uses deferred classic scripts that share state and functions with the HTML event handlers. When adding a script or stylesheet, link it from `index.html` under `src/` or `styles/` so [the exporter](src/core/export.js) includes it automatically. Load startup code last.
