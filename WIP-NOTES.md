# Lake helper: work in progress (branch `wip/lake`)

Remove this file before the branch is merged. It is a handover note, not documentation.

## Done and committed

- `tools/build-lake-bed.py` builds `dist/lake-bed.js` from the saved news story PDF (path outside the repository, required). Run:
  `…/scratchpad/venv/bin/python -B -I tools/build-lake-bed.py …/scratchpad/lake2/src/templeton_2013.pdf [--debug DIR-outside-repo]`
  It prints a JSON report. Latest copy: `…/scratchpad/lake2/work/report.json`.
- `dist/lake-bed.js` (22 KB): 6 m grid, `lakeDepth(x,z)` returns metres or `null`.
- `dist/swimming.js`: `waterBed(lake,x,z,shoreDistance)` is the ONE bed function, also reachable as `waterSample.bed`. `dist/terrain.js` line 145 calls `waterSample.bed(...)` and nothing else in that file changed.
- Diving in `dist/swimming.js` (`state.under`, `sink` argument to `step`, `headUnder`) and `dist/game.js` (drop key Z dives, jump key Space rises, touch keys Dive and Surface, camera goes under with the head).
- `dist/underwater.js`: murk fog, surface seen from below, dimming veil. Called from `game.js` update.
- HUD: `#waterDepth` span in `dist/index.html`, `showWaterDepth` in `dist/app.js`, two CSS lines appended to `dist/styles.css`.
- `tests/touch-input.test.mjs`: key list now ends with `Dive` (a fourth touch key was added).
- `dist/movement-settings.js`: label "Drop from ledge, or dive". `dist/water-trail.js`: no rings from a deep diver.

## Measurements a successor cannot re-derive quickly

- The published map is NOT a similarity of the mapped shoreline. It is drawn in unprojected degrees: east-west 1.8955 m/px, north-south 2.5098 m/px, rotation -0.06 degrees. Shoreline residual: median 2.6 m, 90% within 7.0 m (RMS 11.5 m, dominated by two creeks the survey map does not draw). A single-scale similarity leaves a 19.9 m median, so the tool fits two scales. Say this plainly in the report.
- Checks: scale bar reads 2.5585 m/px, 1.9% longer than the fitted north-south scale. East-west stretch 1.324 against 1.352 expected for unprojected degrees at this latitude. North arrow leans -0.8 degrees (upright). Boathouse marker lands inside the mapped Boat House footprint (0 m).
- Depth: surveyed area 385,119 m2 of 455,013 m2 mapped. Deepest 12.06 m (south basin, about x -270, z 760). North basin 11.1 m (about x -201, z 535). Mean depth of the SURVEYED area is 5.4 m, straight from the class areas, not the 2 to 4.5 m the brief expected. The two basins are ONE region below 9 m and 10 m and separate only below 11 m. Tests must say 11 m, and the report must state both differences from the brief.
- Depth at the edge of the grey unsurveyed areas: median 1.06 m, max 4.88 m (north-east cove mouth). The formula gives at most 2.4 m there, so there is a step of up to about 2.5 m across one terrain cell at that cove mouth. Left as is.
- `lakeDepth` on the mapped shoreline: median 0, 90% under 0.15 m, worst 1.6 m on the steep south-east bank. `waterBed` also caps depth at 0.30 + 0.6 x shore distance.
- Screenshots: playwright lives at `~/wellesley-sim-shots/node_modules/playwright`. Use `…/scratchpad/lake2/lake-shoot.mjs` (teleports the swimmer into the water; see its header). Server: `python3 -m http.server 4312 --bind 127.0.0.1 --directory dist` (stop it at the end).

## Since the first notes

- Underwater view fixed and looked at in screenshots (desktop, phone portrait and landscape, dusk, 2 m and both basins): murk, surface from below, silt bed patch, sky hidden under water. `world.waterSample` is a plain function in world.js (no `.waterBody`), so `underwater.js` calls it.
- The slow dive in screenshots was the headless frame rate (game time is capped at 0.06 s a frame), not a bug. The rate is 1.5 m/s down, 1.9 m/s up.
- `tests/lake-bed.test.mjs` written, 10 tests, all pass.
- Short screens: the Dive touch key sits beside the top key (one media rule at the end of `dist/styles.css`).

## State: finished

Docs are written, `npm run check` passes (441 tests, build, release check), and the builder reproduces `dist/lake-bed.js` byte for byte. Nothing is left to do on this branch. The integrator should delete this file when merging.

For the merge: keep the one-line call `waterSample.bed(lake,x,z,shoreDistance)` in the rewritten `dist/terrain.js`. The game state carries `underwater`, `diveDepth` and `waterDepth` for whoever adds underwater sound.
