# Sound work (branch `wip/sound`): finished, ready to integrate

Delete this file when the branch is merged. It is a handover note, not documentation.

## State

Everything in the brief is built and committed. `npm run check` passes (489 tests, build, release check). The 58 new tests are in `tests/sound-engine.test.mjs` (7), `tests/sound-plan.test.mjs` (20), `tests/sound-places.test.mjs` (7), `tests/sound-voices.test.mjs` (13) and `tests/soundscape.test.mjs` (11). `tools/dev/sound-check.mjs` passed for all 21 voices and 3 scenes in headless Chromium.

Scratch folder (outside the repository): `/private/tmp/claude-501/-Users-kathrynswint-wellesley-simulator/4cf7ce38-e23f-435a-9d09-63c3d12eb98c/scratchpad/sound2/`
(`wav/` holds the WAV files to listen to, `noise/` and `mbta/` the cached downloads, `scripts/` the smoke tests).
Playwright is not installed in the repository. One that works: `PLAYWRIGHT_MODULE=/Users/kathrynswint/wellesley-sim-shots/node_modules/playwright/index.js`.

## To wire at integration

- Season: `ambience.setSeason(name, early)` in `dist/app.js` (name is spring, summer, autumn or winter; `early` is the season's first six weeks and only matters for autumn crickets; `setSeason(null)` returns to today's date). Until it is called the season comes from today's date in Wellesley.
- Animals: `import {soundscape} from './sound-engine.js'` then `soundscape.voice('goose', x, z)`. It answers false until the visitor has turned sound on. Kinds: robin, chickadee, cardinal, dove, goose, hawk, owl, bullfrog, peeper, horn and the five `step-*` footfalls.
- Indoor footsteps are not wired. The voice (`step-indoors`) and `ambience.setIndoors(true)` exist, but interiors run their own loop in `dist/interiors.js`; that loop would need to call `ambience.hear({x,z,yaw,speed,move:'ground'})` and `ambience.update(dt)`.
- `dist/app.js` edits outside the audio block: one import, two lines by the carillon declaration, the `skyAndSound` wrapper passed to `createCampusClock`, one line in `paint()` and one in `stateUpdate()`.

## Decisions a successor could not re-derive

- Levels: the old wind peaks near 0.07 of full scale, so every layer is set quiet to sit with it (`bedLevel`, `callLevel` in `dist/soundscape.js`). Scenes peak near 0.15. There is no limiter, because Web Audio's compressor adds make-up gain and would change the wind and carillon.
- Voices are buffers worked out in JavaScript and played with Web Audio, not oscillator graphs, so `npm test` can measure pitch and rhythm without a browser.
- Footstep pace needs no hook in `dist/game.js`: `stepsPerSecond` repeats the stride formula in `dist/explorer.js`, and the app feeds the walker's state through the existing `onState` callback.
- The horn is the five-note chord of a K5LA-style horn (311, 370, 415, 494, 622 Hz) blown twice. Its source is Wellesley Square station at map (933,-481); it sounds at real Eastern clock times whatever light is chosen.
- Pitches and rhythms were set from memory of published descriptions of each species, not checked against a recording or a cited source.
- The noise survey layer is natively Web Mercator, so it was asked for WGS84. It is publicly writable; the build script only queries it.
- The MBTA lists each weekend train twice; times are de-duplicated. The December 2026 weekday timetable may be a temporary one.
