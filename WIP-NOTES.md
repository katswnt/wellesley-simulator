# Sound work in progress (branch `wip/sound`)

Delete this file before the branch is merged. It is a handover note, not documentation.

Scratch folder (outside the repository): `/private/tmp/claude-501/-Users-kathrynswint-wellesley-simulator/4cf7ce38-e23f-435a-9d09-63c3d12eb98c/scratchpad/sound2/`
(`noise/` and `mbta/` hold the cached downloads, `scripts/try-voices.mjs` renders and judges every voice, `wav/` is for the WAV files).
Playwright is not installed in the repository. One that works: `PLAYWRIGHT_MODULE=/Users/kathrynswint/wellesley-sim-shots/node_modules/playwright/index.js` (version 1.56, Chromium found by itself; OfflineAudioContext confirmed working in headless Chromium).

## Done and committed

- `dist/sound-engine.js`: one AudioContext made on the first gesture, master gain, wind (same buffer and .28 level as before), volume (`wellesley.volume`, gain is the square of the slider) and mute (`wellesley.muted`) kept in localStorage, suspend while the page is hidden. Also exports the `soundscape` handle (`soundscape.voice(kind,x,z)`, answers false until the real soundscape is attached).
- `dist/sound-voices.js`: every voice as plain arithmetic returning Float32Arrays (so they can be measured in node): robin, chickadee, cardinal, dove, goose, hawk, owl, bullfrog, peeper, horn, five footsteps (`step-path|grass|boards|snow|indoors`) and six looping beds (peepers, crickets, water, rain, leaves, traffic). Each has `facts` that the tests measure.
- `dist/sound-plan.js`: pure selection logic (`soundPlan`, `footing`, `stepsPerSecond`, `seasonOf`, `trainsBetween`).
- `dist/sound-places.js`: shore, water, lake, road distance, woods and measured loudness at a point (40 m grid measured lazily), and the surface underfoot.
- `dist/soundscape.js`: the runtime (beds, random calls, footsteps, train horn, 12-voice cap, `voice`, `setTime`, `setSeason`, `setIndoors`, `rest`).
- `dist/sound-map.js` from `tools/build-sound-map.mjs` (layer is natively Web Mercator 3857, so it was asked for 4326; 181 outdoor readings in 59 squares of 100 m; 10 indoor and 5 readings under 25 dB left out; scale 35 dB to 70 dB).
- `dist/train-times.js` from `tools/build-train-times.mjs` (stop `place-WML-0147`, dates 2026-12-09, 2026-12-05, 2026-12-06; the API lists weekend trains twice, so times are de-duplicated; weekday 43, Saturday 20, Sunday 20).
- `dist/carillon.js` takes an optional `output`; `dist/app.js`, `dist/index.html`, `dist/styles.css` wired (Menu: "Campus sounds On/Off", a Volume slider with a real label, "Mute all sound").
- `tools/sound-analysis.mjs`: peak, notes, strongest frequency, centre, repeats, `judge`, WAV writer.
- Tests: `tests/sound-engine.test.mjs` (7), `tests/sound-plan.test.mjs` (20), `tests/sound-places.test.mjs` (7, one failing, see below), `tests/sound-voices.test.mjs` (13).

## Half done

Nothing. All 61 sound tests pass (`node --test tests/sound-*.test.mjs tests/soundscape.test.mjs tests/carillon.test.mjs`).

## Left to do, in order

1. (Done) `tests/soundscape.test.mjs`, 11 tests. It caught a real fault: the train horn sounded twice because the clock was read to the whole second; `campusDate` now counts milliseconds.
2. (Done) `tools/dev/sound-check.mjs` and a section in `tools/dev/README.md`. Last run: all 21 voices and 3 scenes passed; WAV files are in the scratch `wav/` folder. `createSoundscape` gained an `onSound(kind, when)` option so the check can list what each scene played.
3. Docs: DATA-SOURCES.md sections for the noise survey and the timetable; NOTICES.md rows for both. Do not edit ROADMAP.md.
4. `npm run check`, then `git checkout -- dist/field-guide/structures/index.html`. Check the built bundle still keeps Three.js out of the walking-map bundles (the soundscape is loaded by dynamic import only).
5. Load the page once in headless Chromium (port 4313) to confirm no script error and that the Menu controls work; stop the server.
6. Delete this file, final commit, report.

## Decisions a successor could not re-derive

- Levels: the old wind peaks near 0.07 of full scale, so every layer is set quiet to sit with it (`bedLevel`, `callLevel` in `dist/soundscape.js`). There is no limiter, because Web Audio's compressor adds make-up gain and would change the wind and carillon.
- Voices are buffers worked out in JavaScript and played with Web Audio, not oscillator graphs, so `npm test` can measure pitch and rhythm without a browser.
- Indoor footsteps exist (`step-indoors`, `setIndoors`) but are not wired: interiors run their own loop in `dist/interiors.js`, which is not this branch's file, and `interiorsOpen` is false in the release.
- Footstep pace needs no hook in `dist/game.js`: `stepsPerSecond` repeats the stride formula in `dist/explorer.js` line 254, and the app feeds the walker's state through the existing `onState` callback (about 8 times a second).
- The horn is the five-note chord of a K5LA-style horn (311, 370, 415, 494, 622 Hz) blown twice. The source is Wellesley Square station at map (933,-481); it sounds at real Eastern clock times whatever light is chosen.
- Great horned owl pitch was set at 305 to 345 Hz from memory of published figures; not checked against a source.
- The survey layer is publicly writable (Create, Update, Delete). The build script only ever queries it.
