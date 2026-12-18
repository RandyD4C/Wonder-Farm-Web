# Sky Port Sling implementation plan

**Goal** — Play nine launches on Windbell from the Sky Port balloon.

**Design** — Each of three courses gives the player three tries to collect fruit, drop the heaviest into a basket and land with the rest. Offer one power after each of the first two courses. Keep powers for the run. Replay the same layouts or start a fresh run without spending farm goods.

**Architecture** — Use the existing classic scripts, Canvas 2D, pointer events and Node test runner. Keep the simulation independent of the DOM. Use the game's frame loop and native dialogs.

## Global constraints

Keep English and Simplified Chinese, offline export, touch and mouse play. Do not commit.

## Review focus

Check missed drops, cargo still falling at landing, accidental launches on cancelled drags, background tabs and short mobile screens.

## Tasks

- [x] Exercise flight and delivery outcomes in `tests/sling.test.cjs` with `node --test tests/sling.test.cjs`. Implement fixed steps, collisions and run progression in `src/port/sling.js`. Check delivery paths on each course.
- [x] Draw the playfield using `src/art/sling-sky.js`, `src/art/sling.js`, `src/port/sling-view.js` and the existing fruit atlas. Wire `src/port/sling-ui.js` and `styles/sling.css` through `index.html`, `src/main.js`, `src/port/trading.js` and `src/core/export.js`.
- [x] Play through all nine launches, choose both powers, replay and exit. Verify small viewports, cancelled input, paused flight, language, farm state and export. Document controls in `README.md` and run `node --test`.
