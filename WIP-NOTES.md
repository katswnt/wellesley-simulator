# WIP notes: path widths, surfaces and parking (branch `wip/paths`)

Working notes for whoever continues this branch. Delete before merging.

## Done (committed)

- `tools/build-path-facts.py` → `dist/path-facts.js`. Rows `[index in geo.paths, first x, first z, width or 0, surface or '', sources]`. 241 paths carry a fact, 135 a measured width.
- `tools/build-parking.py` → `dist/parking-sites.js`. 26 surface car parks from OpenStreetMap (Overpass), 47,418 m², buildings and water cut out.
- `dist/path-look.js` (hand-written): `pathFactsFor`, `pathLook` (width, tone, edge, soft, lift; the special cases keep priority), `clearHalfWidth`, `postInWalk`, `surfaceLooks`.
- `dist/parking.js` (hand-written): `parkingAt`, `parkingFaces(height, covered)` drapes each lot over the ground by halving the longest side wherever an edge midpoint leaves the straight line by more than 3 cm (no grid step assumed).
- `dist/campus-grounds.js`: the path loop uses `pathLook`; soft (unpaved) walks get a wandering verge with no lip; a widened walk narrows to its mapped width where its extra band meets a stair, doorstep or wall, and keeps the mapped width wholly if a lamp post would stand in it; lots are drawn into `highways` and added to the walking surface; `nearPath` is also true inside a lot (keeps tufts, planting and unmapped trees out); `narrowedPaths` is returned from `makeGrounds`.
- `npm test` passed (431) after these changes. Bench before → after: calls unchanged (97/81/64/81/81); triangles galen 402,914 → 409,940, tower-court 241,058 → 243,227, lake 158,670 → 158,580, davis 243,675 → 248,577, science 250,386 → 255,277; trees 5,002 → 4,967 (35 unmapped trees stood inside lots).

## Half-done

- Visual checks. First six shots are in the scratch folder `…/scratchpad/paths2/shots/` (lot-founders, asphalt-246, unpaved-273, quad-junction, grass-356, lake-319) but NOT yet looked at. Still to shoot: dusk, a lot from above, Clapp forecourt (about x −40, z 160), the lakeside walk (paths 231 and 273, near x −290, z 146).

## Left

1. Look at the shots; tune tones in `surfaceLooks` if needed (grass `#a9ae72` and the soft edge colours are untested guesses).
2. Tests in `tests/` (new file, e.g. `tests/path-facts.test.mjs`): widths in 0.9–6 m; every fact's index and first point agree with `geo.paths`; surface decides tone; special cases (Quad walk, College Road, garden walk, Paintshop boardwalk, Spoonholder, aerial walks) keep priority; parking polygons outside buildings and water and walkable (faces reach `createPavementSurface`); no Town coordinates in shipped modules (path-facts holds exactly four numbers per row and the two coordinates equal the map's own first point; parking-sites names an OSM way per site).
3. List the paths left at the old width (see "How to list" below).
4. `DATA-SOURCES.md` paragraphs (path widths and surfaces; parking) and `NOTICES.md` rows. Do not edit ROADMAP.md or SURVEY-REBUILD.md.
5. `npm run check`, then `git checkout -- dist/field-guide/structures/index.html`; `npm run bench` once more; stop the server on port 4316.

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
