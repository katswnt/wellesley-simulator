# WIP notes: path widths, surfaces and parking (branch `wip/paths`)

Working notes for whoever continues this branch. Delete before merging.

## Done (committed)

- `tools/build-path-facts.py` → `dist/path-facts.js`. Rows `[index in geo.paths, first x, first z, width or 0, surface or '', sources]`. 241 paths carry a fact, 135 a measured width.
- `tools/build-parking.py` → `dist/parking-sites.js`. 26 surface car parks from OpenStreetMap (Overpass), 47,418 m², buildings and water cut out.
- `dist/path-look.js` (hand-written): `pathFactsFor`, `pathLook` (width, tone, edge, soft, lift; the special cases keep priority), `clearHalfWidth`, `postInWalk`, `surfaceLooks`.
- `dist/parking.js` (hand-written): `parkingAt`, `parkingFaces(height, covered)` drapes each lot over the ground by halving the longest side wherever an edge midpoint leaves the straight line by more than 3 cm (no grid step assumed).
- `dist/campus-grounds.js`: the path loop uses `pathLook`; soft (unpaved) walks get a wandering verge with no lip; a widened walk narrows to its mapped width where its extra band meets a stair, doorstep or wall, and keeps the mapped width wholly if a lamp post would stand in it; lots are drawn into `highways` and added to the walking surface; `nearPath` is also true inside a lot (keeps tufts, planting and unmapped trees out); `narrowedPaths` is returned from `makeGrounds`.

## State: finished

`npm run check` passes (441 tests, build, release check). Nothing is half-done. The server on port 4316 is stopped.

- Tests: `tests/path-facts.test.mjs` (10 tests).
- Docs: `DATA-SOURCES.md` sections "Path widths and surfaces" and "Parking areas"; two entries in `NOTICES.md`.
- Final bench, before → after: calls unchanged (97/81/64/81/81); triangles galen 402,914 → 411,678, tower-court 241,058 → 243,176, lake 158,670 → 158,580, davis 243,675 → 249,507, science 250,386 → 256,199; trees 5,002 → 4,967.
- Kept at the mapped width because a lamp post stands in the added pavement: path 187 (2.2 → 4.9 m, at 527.5, −275) and path 254 (Quad walk, 2.2 → 3.8 m, at 8.5, −45.5). Narrow locally at a wall or doorstep: 47, 257, 263, 264, 336, 426, 430, 573. Listed by `…/scratchpad/paths2/scripts/narrowed.mjs`, which runs `makeGrounds` with the world's own collision and prints `narrowedPaths`.
- Screenshots looked at (scratch `paths2/shots/`): Founders Lot on foot by day and dusk and from above; a town lot from above; asphalt walk 246; unpaved lakeside walk 273 by day and dusk and its junction with 231 from above and on foot; lake trail 319; grass path 356; the Academic Quad junction on foot and from above; Clapp forecourt on foot and from above; walk 336 from above.

## For the integrator

- The 2D maps (`minimap.js`, `drawn-map.js`, `walk-map.js`) and `tools/build-lamp-sites.mjs` still read `path.width` from the map, not the measured width. Rerunning the lamp builder with measured widths would free paths 187 and 254.
- `nearPath` in `campus-grounds.js` is now also true inside a car park. That drops 35 unmapped survey trees.
- Not checked: the two OSM lots the Town does not confirm against an aerial; the look under the 2 m terrain (the lot draping samples the height function and assumes no grid step, but was only run on the 15 m grid); night; phones.
- A torn edge where a walk crosses a road near (−174, −9) is there with and without these changes.
- The overhead shots came from a scratch script (`paths2/scripts/above.mjs`) that swaps the camera in the page. It is not in the repo.

## Facts a successor could not re-derive

- Offset: the Town's path polygons sit 0.30 m east and 0.80 m south of the map's footway and path centrelines, everywhere. The builder slides the polygons back by that (`SLIDE`). No path is moved.
- Always ask the Town server with `outSR=4269`; asked for 4326 it moves features 0.96 m north. The garden layer is natively Web Mercator, so 4326 is right for it. `survey_layer` picks the frame from the layer metadata.
- Licence position: Town layers are "general information", no open licence. Widths and surface classes ship as facts; no Town geometry ships. Parking geometry is OpenStreetMap's (ODbL). The Town parking layer is read only for a printed comparison.
- Width rule: 1 m stations, perpendicular chord through the nearest Town polygon within 1.0 m; at least 60% of stations must hit; at least half the hits must be closed chords (under 8 m each side); median must be 0.9–6.0 m; at least half the chords must lie within max(0.3 m, 20%) of the median. Only footway, path and track still at their class default (2.2, 1.8, 3.0) are measured; aerial walks, the green drive, bridges, tunnels and steps keep their own widths. 115 of the 135 pass with the strict "inside" test; the 1 m tolerance adds 20.
- Width results: median change −0.20 m, quartiles −0.40 to +0.20, extremes −0.90 to +2.70; 83 narrower, 37 wider, 15 within 0.1 m; mean absolute change 0.48 m. Left at default: 24 off the polygons, 8 open paving, 9 chords disagree, 4 out of range.
- Surface order of trust: Town material (sidewalk layer: asphalt, concrete; path layer: boardwalk, permeable) first; Town "Paved" refined by an OSM tag naming a material; Town "Unpaved" refined by the garden map (grass, mulch, gravel); then the OSM tag alone; then the garden map alone. Counts: paved 125, asphalt 52, concrete 32, unpaved 20, grass 7, gravel 1, pavers 1, boardwalk 1 (the Paintshop boardwalk, already a special case). Decided by: Town 188, OSM 41, garden 9, Town+OSM 1. Three disagreements: paths 553, 563, 564 are concrete to the Town and asphalt to OSM; the Town wins.
- Parking check against the Town: 85% of the OSM area is also Town parking; OSM maps only 34% of the Town's parking area in the play area (26 areas against 84 Town features). Two OSM lots mostly outside Town parking: way 43840543 at (377, 270), 1,997 m², 25% inside; way 43840550 at (249, −124), 111 m², 22%. Not checked against an aerial.
- Overpass: overpass.private.coffee and overpass-api.de were both failing for an hour, then one answered. A saved response is at `…/scratchpad/paths2/osm/parking.json` (pass it with `--osm`). No relations and no `parking_space` ways exist, so no bay lines are drawn (they would be invented).
- Running the builders: `…/scratchpad/venv/bin/python -I -B tools/build-path-facts.py --cache …/scratchpad/paths2/cache` and the same for `tools/build-parking.py --cache … --osm …/paths2/osm/parking.json`. The cache already holds the Town and garden layers.
- Screenshots: Playwright is not in the repo's node_modules. Use `NODE_PATH=/Users/kathrynswint/wellesley-sim-shots/node_modules BASE=http://127.0.0.1:4316/ WAIT=9000 node tools/dev/shoot.mjs <out> name=@x,z,tx,tz,pitch`. The script has no overhead camera.
- How to list narrowed paths: `…/scratchpad/paths2/scripts/overlap.mjs` rebuilds the world's collision in node and prints, per widened path, the stations blocked by a stair, paving, wall or lamp. Before the narrowing rule existed it listed: 47, 135, 248, 249, 250, 254 (85 stair stations), 257, 263, 264, 336 (half its length against a wall), 405, 426, 430 (half its length inside town building fronts), 573. Its lamp test is looser than the shipped one (`postInWalk`, 0.12 m clearance).
- Depth precision is why each surface class has a small lift offset (`lift` in `surfaceLooks`): coplanar ribbons of different tones fight where walks cross. The offset is dropped inside the Clapp forecourt so `joinPaving` still sees one height.
