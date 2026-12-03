# WIP notes: golf course, courts and building history (branch `wip/details`)

Remove this file before the branch is merged. It is for a successor who has to pick the work up.

## Task

Three details for the simulator: the Nehoiden golf course, courts and pitch markings, and Massachusetts Historical Commission (MHC) facts in the field guide. Tests, docs (DATA-SOURCES.md, NOTICES.md), `npm run check` green, bench before and after, screenshots, then a report under 500 words. Never push, never edit `dist/map-data.js`, `dist/terrain.js`, ROADMAP.md.

## Done

- `tools/build-sport-grounds.mjs` writes `dist/golf-course.js` and `dist/sport-grounds.js` from one Overpass reply (pass a saved reply path, or it fetches). Run and output committed.
- `dist/draped-surface.js`: `drape`, `stripe`, `arc`, `band`, `block`, `lettering` (stroke numerals, no texture). Sheets sample the ground only through the height function and split where they would stand off it.
- `dist/golf-course-3d.js` `addGolfCourse(scene,height)` and `dist/sport-courts.js` `addSportGrounds(scene,height)`, wired in `dist/world.js` (two imports, two calls after `addLongfellowFountain`).
- `tools/build-building-history.mjs` written and run once; writes `tools/building-history.mjs`.

- History: builder fixed (outer ring, one-metre reach, most-shared-words rule), 45 facts for 45 buildings from 43 records, wired into `tools/field-guide.mjs` (`historyNote`), pages regenerated and committed.

## Half-done

- Nothing half-done at this commit.

## Left to do

1. (done) History builder and field guide.
2. (done, 17 tests in three files, all passing) Tests in `tests/` (lowercase behaviour sentences): every golf and court feature inside `geo.bounds`, outside `geo.buildings` and `geo.water`; each hole green has a flag inside it; generated modules hold only the intended keys; each history fact's `at` lies inside its building's footprint outer ring.
3. Docs: DATA-SOURCES.md paragraphs (golf, courts, MHC); NOTICES.md row for the MHC/MassGIS data and the two new OSM-derived modules (ODbL).
4. Colour tuning and screenshots: flag and tee sign close up, tennis from inside the fence, dusk views, two field-guide pages.
5. `npm run bench` after (the bench does not build these modules, so also count their own draw calls and triangles), `npm run check`, final report.
6. Stop the local server on port 4317. Delete this file.

## Decisions and measurements a successor could not re-derive

- Saved replies (not in the repo): scratch folder `…/scratchpad/details2/osm/raw.json` (Overpass, OSM base 2026-12-03) and `…/details2/mhc/points.json` (MHC points, `outSR=4269`). The MHC layer's native system is State Plane NAD83 (wkid 26986), hence 4269.
- Overpass: `overpass.private.coffee` answered; the main server timed out.
- `mhc-macris.net` sits behind a bot wall, so the record link format `https://mhc-macris.net/#!/details?mhcid=WEL.450` is from memory and unverified. Say so in the report.
- Bench before any change (calls / triangles): galen-stone-tower 97 / 402914, tower-court 81 / 241058, lake-waban 64 / 158670, davis-museum 81 / 243675, science-center 81 / 250386.
- New meshes on the 15 m terrain: golf 38,159 triangles in 1 draw call; court surfaces 12,614 in 1; fences and nets 350 in 1 (transparent).
- OSM in the map: 9 holes, 10 fairways, 9 greens (8 end a hole; `way/1265668914` by the Golf House ends none, so it has no flag), 17 tees (the first tee, `way/852275215`, lies east of the map and is dropped; hole 9's green is also off the map), 19 bunkers, 10 tennis courts, 2 fenced yards, 1 soccer pitch, 1 diamond, 1 track. Pitches `way/43840582` and `way/43840583` have no sport tag and are left alone.
- Tennis polygons measure 23.2–23.8 by 10.8–11.2 m, so they are the court lines themselves. The fenced yard is drawn surfaced: an inference, not mapped.
- The diamond is tagged `sport=baseball` but its foul lines are 67 m, softball size. It is drawn with softball measures (18.29 m bases). To be confirmed by the owner.
- The track is drawn as mapped: the ring between `way/43360032` and the pitch inside it, `way/43360033`. The ring is 9 to 26 m wide with a corner at the south-east, so no lanes are drawn.
- Fence height 3.05 m is an assumption. Fences have no collision because OSM maps no gate.
- History matches withheld on review: WEL.457 (Ferguson Greenhouses and Sage Hall, replaced), WEL.441 (Claflin Annex or Crawford House, inside Casa Cervantes, no name evidence), WEL.135 (The Pines, inside Cheever House, no shared name), WEL.473 (Gray House, inside the modulars). Accepted on review: WEL.479 Power House to `physical-plant`. WEL.15, 188, 191, 234 fall in footprints with no guide entry.
- Date differences to list in the report (do not overwrite either side): Houghton Chapel, inventory 1898, guide 1899; Shakespeare House, inventory 1899, guide cites an 1898 description; College Club, inventory 1963, guide cites 1962 specifications; Tower Court, inventory 1915, guide 1914–15 (consistent); Billings, inventory 1890, guide cites a 1904 account; Keohane, inventory 1938 for the Recreation Building, guide 1986 for the complex.
- Screenshots: `NODE_PATH=/Users/kathrynswint/wellesley-sim-shots/node_modules BASE=http://127.0.0.1:4317/ node tools/dev/shoot.mjs …`. Overhead views use the scratch script `…/details2/work/above.mjs`, which patches `world.js` in the browser only.
- The committed `dist/field-guide/structures/index.html` on `preview/next` was already stale: its checklist line (line 8 of the file) lacks a Cheever House text change that is in `tools/faculty-exterior-review.mjs`. Every build rewrites that line. It is not this branch's change, so after each build run the scratch script `…/details2/work/keep-mine.mjs` (restores that one line from 9bb48cd and asserts the pages differ from base only by history paragraphs) before committing. Tell the integrator.
- WEL.135 The Pines is accepted for `cheever-house` on the evidence in `tools/faculty-exterior-review.mjs` line 15. Beebe's inventory point is 3 cm outside its footprint, hence the one-metre reach.
- `mass.gov` and `mhc-macris.net` both refuse automated fetches. The per-record MassGIS query link (`inventoryCopy`) was fetched and returned 200.
