# Wildlife helper: work in progress

Branch `wip/wildlife`, cut from `preview/next`. Never push, open a pull request or merge. Delete this file before the branch is merged.

Scratch folder (not in the repository): `/private/tmp/claude-501/-Users-kathrynswint-wellesley-simulator/4cf7ce38-e23f-435a-9d09-63c3d12eb98c/scratchpad/wildlife2/`
- `dl/` raw layer downloads (contain usernames: never commit). `dl/sites-cache/` is the builder's cache, fetched with only the needed columns.
- `scripts/` scratch node scripts: `place.mjs` (placement counts and an SVG map), `smoke.mjs` (walk at a goose flock in node), `sites-check.mjs`, `svg2png.mjs`.
- `shots/` screenshots.
- Playwright is not installed in the worktree. Use the install at `/Users/kathrynswint/wellesley-sim-shots/node_modules` (`NODE_PATH=/Users/kathrynswint/wellesley-sim-shots/node_modules node tools/dev/shoot.mjs …`).

## Done (written, smoke-tested in node only)

- `dist/wildlife-rules.js`: kinds, phases, seasons, alarm/flee/flush/view distances, `seasonOf(date)`, `wildlifeActive(kind,{season,phase,hour,weather})`, quality levels.
- `dist/wildlife-habitat.js`: `wildlifeHabitat(env)` (lawn, afloat, quiet, cover, nearPath) and `placeWildlife(env)`. On the real map: 7 goose flocks (38), 3 swan pairs, 10 mallard groups (38), 1 heron with 3 perches, 130 squirrels, 64 robin groups (131), 19 cottontail groups (29), 2 turkey parties (7), 2 hawks, 5 frog sites (voice only), about 900 firefly points. Placement takes about 90 ms.
- `dist/wildlife-models.js`: nine animals built from triangles (70 to 170 each), one shared Lambert material whose vertex shader turns parts (neck, head, wings, legs, tail, wake) from per-instance `pose` and `aux`.
- `dist/wildlife.js`: `addWildlife(scene,env)` returns `{setTime, update(dt,t,camera,walker,level), setSeason, onVoice, animals, groups, sites, active(kind)}`. One instanced pool per kind, refilled each frame with the animals in view; behaviour state machines; budget of animal steps per frame; fireflies as one `Points`; reduced motion settles everything and stops fleeing.
- `tools/build-wildlife-sites.mjs` and generated `dist/wildlife-sites.js`: 139 beaver-cut trees, 7 bird houses, 10 benches. Only x, z, kind and a bench's own name.
- `dist/wildlife-site-models.js`: stumps, gnawed trees, felled logs, bird houses on posts, four kinds of seat. Two static meshes.
- Wiring: `dist/world.js` (import, `addWildlife` after the fountain, `wildlife.setTime` in `setTime`, `wildlife.update` in `update(dt,t,walker)`, `wildlife` on the returned world). `dist/app.js` line 175 passes `game.state` as the walker: `world.update(dt,clock,game.state)`. That one line is outside the files I own; the integrator may drop it, and wildlife then measures from the camera.

Node smoke test (`scripts/smoke.mjs`): geese go idle, alert at about 15 m, walk off at about 10 m; update costs about 0.06 ms a frame; voices fire.

## Decisions a successor could not re-derive

- All three layers are natively Web Mercator or WGS84, so they are asked for `outSR=4326`.
- Beaver lodge: left out. The layer is named "East of Beaver Lodge and West of Boathouse" and its 139 points run from x -435 (just west of the boathouse) to x -608, z 16 to 80, thickest at the west end. The lodge is therefore somewhere at or beyond the west end, but no row gives its position. Say so in the report and DATA-SOURCES.md.
- Bird houses: 13 rows, 1 marked "Does not exist" (dropped), 12 real rows at only 7 distinct points, because the form recorded where the surveyor stood. Kept 7 points; positions are approximate. One point (-359, 6.7) falls inside a building footprint and is moved to the nearest free ground at model time.
- Benches: 21 rows. The 11 "Stone Seating" rows within 9 m of Betsy's Garden Classroom are dropped because `garden-classroom.js` already models that seating. Nearest procedural bench to any kept bench is 9.9 m (Lower and Uphill Bench); I did not edit `campus-grounds.js`.
- No black squirrels, no simulated people, no beaver, deer or muskrat models (not asked for).
- Frogs are voice-only (`onVoice('frog',x,z)`), no model.
- Under reduced motion the hawk still circles and waterfowl still paddle slowly; nothing flees, flies up or darts.
- Today's date gives winter, so by default only geese, squirrels, hawks, cottontails (dusk) and turkeys show. For screenshots of other seasons, fake the date in the page (Playwright init script overriding `Date`), not a code hook.

## Left to do, in order

1. Finish looking at the animals in screenshots. Seen so far on a summer day (`scripts/shot.mjs`, `scripts/vantage.mjs`, `QUALITY=high`, `DATE=2026-07-10T15:00:00-04:00`): goose, mallard, squirrel, robin, heron and turkey read; the shader compiles with no page errors. Also seen: swans (white after a colour lift was added to the material), hawk (a small bird shape at 80 m up), cottontail, goose, heron, turkey and fireflies at dusk, stumps, bird house, bench. Still to look at: stone seats and logs, the default winter view, fleeing without reduced motion.
2. DONE: `tests/wildlife.test.mjs`, 27 tests, all passing. Writing them found and fixed three bugs: the goose `near` point clashed with the flock's `near` distance (renamed `wade`), swimming geese stuck within a metre of the bank, and rabbits and robins setting off towards the walker. The tower-view cap is tested over every season and hour. Baseline bench before wildlife: tower 97 calls, 402,914 triangles.
3. DONE: bench. `tools/bench-scene.mjs` now builds wildlife (summer day, high level) and prints its share. Tower view before: 97 calls, 402,914 triangles. After: 99 calls, 403,783 triangles (wildlife 2 calls, 869 triangles). Lake view: wildlife 3 calls, 1,823 triangles.
4. DONE: DATA-SOURCES.md "Wildlife" and the NOTICES.md row.
5. `npm run check`, then `git checkout -- dist/field-guide/structures/index.html`.
6. Delete this file, final commit, report.
