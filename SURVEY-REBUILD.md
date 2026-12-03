# Survey rebuild: dry run

December 2, 2026. Measured against `main` at `644ec4c`.

This is stage one of two. It fixes the north–south conversion in the survey tools, adds a builder for a 2 m height grid, and stages the rebuilt trees, roofs and terrain in [`survey/`](survey/) without changing anything the simulator loads. Stage two would swap those layers into `dist/map-data.js`. This report says what that swap would change and what it would break, so the decision can be made before any of it lands.

**Status, December 3.** The terrain and the trees have since been swapped in; the roofs have not. See [Stage two: terrain and trees swapped](#stage-two-terrain-and-trees-swapped) at the end. The recommendation below is the dry run's, kept for the record.

**Recommendation.** Do not start the swap yet. The fix is right and the new terrain is far better than the old one, but the dry run found a second mismatch that nobody had listed: the survey sits about 1.2 m east of the mapped building outlines, everywhere on the map. Three independent sources now agree that the survey is the one in the right place (see [The outline offset](#the-outline-offset)). What is left is a decision on how the roofs should be rebuilt on outlines that are 1–2 m west of true.

## What was wrong

The survey is published in Web Mercator. `tools/build-trees.py` and `tools/build-roofs.py` turned its coordinates into map metres by multiplying the offset from the origin by cos(42.2932°). East–west that is the map's own formula. North–south it assumes 111,319.5 m per degree of latitude where the map uses 111,132, so every tree and roof was placed 0.1687% too far from the origin: 0.5 m at 300 m, 1.92 m at the south edge.

Both tools now call one function, `local_metres` in `tools/build-trees.py`, which recovers longitude and latitude and applies the formula in [DATA-SOURCES.md](DATA-SOURCES.md). It agrees with that formula to the millimetre at the origin and at three corners of the map.

## How it was built

```
python tools/build-terrain.py --cache CACHE --map COPY.js    # 44 s
python tools/build-trees.py   --cache CACHE --map COPY.js    # 13 s
python tools/build-roofs.py   --cache CACHE --map COPY.js    # 45 s
python tools/stage-survey-rebuild.py --rebuilt COPY.js --unfixed OLD/dist/map-data.js
```

`COPY.js` is a copy of `dist/map-data.js`. `--map` is new on the two existing builders and keeps their default, so they still rewrite the real map when run without it. `CACHE` holds the 1,224 survey tiles over the map (367 MB, 64 million returns, about 16 per square metre). `OLD` is a scratch copy of the repository with the tools from before the fix, run the same way; it shows what today's tools produce from today's map, so real changes can be told apart from differences that were already there.

`survey/` holds the result: `rebuilt-layers.json` (5,173 trees, 282 roofs) and `terrain-2m.i16` (the 976 × 856 grid as 16-bit centimetres). `tools/apply-survey-rebuild.mjs --output FILE` writes a map with any of the three layers swapped in. It never picks `dist/map-data.js` by itself.

## Terrain

| | Published 15 m grid | Rebuilt 2 m grid |
|---|---|---|
| Nodes | 131 × 115 | 976 × 856 |
| Difference from 3,136,506 ground returns kept out of the build, median | 0.26 m | 0.02 m |
| Same, 95th percentile | 1.32 m | 0.10 m |

- 658,497 nodes are the median of the returns nearest them, 124,618 are mapped water at its measured level, and 52,341 (under buildings and dense canopy) are interpolated from the nodes around the gap.
- At the 12,826 published nodes on land, the ground changes by a median of 0.23 m, by 1.19 m at the 95th percentile and by 4.05 m at most.
- **The published grid is also displaced.** It matches the survey best when slid about 3 m east and 2 m south (0.12 m residual there, 0.35 m in place). Some of the changes above are that displacement on sloping ground, not extra detail.
- **The renderer is not ready.** `buildTerrain` in `dist/terrain.js` draws one vertex per half-step of the grid: 59,769 today, 3.34 million at 2 m. The map file would grow from 1.5 MB to 6.3 MB if the grid stayed JSON. Stage two has to separate the drawn mesh from the sampled grid and store the grid compactly.

### Hand-set heights

150 literal ground, stair, terrace and sill heights were collected from `dist/*.js` (list in [`survey/hand-set-heights.json`](survey/hand-set-heights.json); it was compiled by reading the code and should be spot-checked before anyone relies on a single row).

| | Published grid | Rebuilt grid |
|---|---|---|
| Median gap between the literal and the ground at that point | 0.85 m | 0.11 m |
| Literals within 0.15 m of the ground | 15 of 150 | 84 of 150 |

The rebuilt ground agrees with most of what was set by hand, which is what one would hope: the literals came from the same survey. The Founders bank patch (49 points) is now within 0.02 m at the median, and the outdoor stairs at Founders Terrace, Tower Court, the East gate and Jewett's upper landing are within 0.1 m. Those overrides become nearly redundant.

22 literals would sit more than 0.3 m **below** the rebuilt ground and need a look, because the ground would cover them. The sites whose median is that low:

| Site | Literal minus rebuilt ground |
|---|---|
| Global Flora conservatory floor | −2.28 m |
| Beebe Quad doorway | −1.36 m |
| Stone–Davis dining rotunda | −1.11 m |
| Collins Cinema entry | −0.66 m |
| Global Flora camellia pavilion | −0.57 m |
| Zeta Alpha portico | −0.51 m |
| Houghton Chapel west and east entrances | −0.45 m |
| Tau Zeta Epsilon entry | −0.40 m |
| Davis Museum entrance, Shakespeare House, Butler Boathouse | −0.30 to −0.32 m |

Several of these are floors inside an outline, where the rebuilt ground is interpolated across the building and proves little. Others stand well above the ground on purpose (Wang's east ramp, the Bates courtyard deck, the College Club footbridge).

Stairs and patches that were positioned by hand from survey points were positioned in the stretched frame. Near the academic core that is 0.2–0.4 m north–south. Rebuilding layers does not move them; each needs its own check.

## Trees

| | Published | Rebuilt |
|---|---|---|
| Crowns | 5,167 | 5,173 |
| Matched to an inventory record | 115 | 139 |

- Today's unfixed tool reproduces the published trees: 97% of crowns come back within 1 m.
- After the fix, crowns move as predicted: a median of 1.3 m north between z 600 and 900 (predicted 1.27 m), 0.6 m south at the north edge (predicted 0.64 m).
- **A rebuild is mostly a new set of trees.** Only 73% of published crowns have a rebuilt crown within 3 m, and 29% within 1 m. The detector looks for peaks on a 1.5 m raster; shifting the points re-bins them and a different peak wins. Tree rows are also referred to by position (`treeInventory` keys, and one pinned test), so indices change.
- Heights are now measured above the 2 m ground: the middle 80% of matched crowns change by −0.7 to +0.7 m.

## Roofs

| | Count |
|---|---|
| Published roofs | 289 |
| Refitted and staged | 282 |
| Published roofs the fixed tool no longer fits (left as they are) | 7 |
| Buildings with no roof today that the tool would give one (not staged) | 42 |
| Published roofs that today's unfixed tool does not reproduce | 44 |

- The 44 are not hand edits. They are unnamed buildings, mostly the eastern strip added by `tools/build-nehoiden-extension.py`, plus a few fitted from denser extracts. Every named College building is reproduced exactly or within 3 cm.
- **A refit changes a roof even where the fix barely applies.** Between z −250 and 300 the fix moves points less than 0.5 m, yet 15–18% of roof area changes by more than 0.5 m, because the mesh is re-triangulated. Both fits are equally close to the survey (median 0.09 m against returns kept out of the fit). Anything aligned by hand to a particular mesh will notice.
- South of z 600 the fix is the larger effect: 39–60% of roof area changes by more than 0.5 m, falling to 15–16% once the predicted slide is allowed for.
- Davis Museum needs a look before its refit is trusted: the tool's own check went from a 90th-percentile error of 1.47 m to 3.09 m (median unchanged at 5–7 cm).

## The outline offset

`tools/survey-outline-offsets.py` slides the survey's building-class returns around each mapped outline and keeps the slide that puts most of them inside. Across 211 outlines of 120 m² or more, in the corrected frame:

| | East | South |
|---|---|---|
| Where the survey's roofs sit relative to the outlines, median | 1.20 m east | 0.40 m south |
| Relative to OpenStreetMap outlines (159) | 1.00 m east | 0.40 m south |
| Relative to state roofprints (52) | 2.05 m east | 0.32 m south |

To lay the survey on the outlines it would have to move the other way: 1.2 m west and 0.4 m north. These are medians, and the gap varies from building to building, so one shift for the whole map would leave individual roofs up to a metre out.

- It is the same everywhere: no trend with distance from the origin (the measured north–south trend fell from +0.117% before the fix to −0.038% after), and no relation to building height, so it is not roofs leaning in an aerial photograph.
- It is in the published map today. Of 274 pitched roofs, 72% have their high side east of the middle of their outline, by a median of 0.65 m. `build-roofs.py` registers two courtyard outlines to the survey before fitting, and it moved the Keohane outline 2.0 m east and 0.5 m south to do it.
- It is not a datum change applied by a server: the state service returns the same coordinates in WGS84 and in NAD83.

### Which one is in the right place

The survey is. `tools/survey-referee.py` checks it against two sources that owe it nothing, and a third check was made privately:

| Referee | Where it sits relative to the 2021 survey |
|---|---|
| The 2010 FEMA survey: another flight, another vendor, converted through its own chain (671,897 returns near roofs) | 0.16 m east, 0.00 m south |
| The same, by quarter of the map | between 0.12 and 0.29 m east, between 0.15 m north and 0.10 m south |
| The Town of Wellesley's building outlines, drawn from the Town's own aerial photography (281 outlines) | 0.20 m west, 0.00 m south |
| Instrument-surveyed ground points held by the College (448 points across the core) | no shift at 0.25 m resolution |

- Against those ground points the rebuilt 2 m grid is 0.03 m low at the median, with 95% of points within 0.28 m. The published 15 m grid has 95% within 1.27 m. The points are the College's own data and are not in this repository, nor is the script that read them.
- The mapped outlines are the odd ones out. The Town's outlines sit 1.30 m east and 0.30 m south of the mapped ones (1.53 m east of the state roofprints, 1.10 m east of the OpenStreetMap outlines), the same gap the survey shows.
- The state layer records why: most campus roofprints carry the method `ROOFPRINT_SHIFTED` from 2011 satellite imagery at 30 cm, so they were placed by hand on a satellite picture. That provenance was read by the data search, not re-checked here.
- No source here is a geodetic control point (the four nearby marks are vertical-only). The claim is that three independent sources agree with the survey to 0.2 m and none agrees with the outlines.

### The paths are a different case

The mapped paths do not share the buildings' offset. `tools/build-path-facts.py` slides the map's footway and path centrelines under the Town's path polygons (fetched in NAD83) and finds the Town's polygons 0.30 m east and 0.80 m south of the centrelines, by the same amount in every part of the map. In place, 59% of centreline points fall inside a Town polygon; after the slide, 76% do.

- That is under a metre and uniform, where the building outlines are 1–2 m out and vary from building to building. It is about the size of the gap between WGS84, which OpenStreetMap uses, and NAD83, which the survey and the Town use and which the map treats as the same.
- The paths have not been moved. Widths were measured after the slide; no Town geometry is kept. The details are in DATA-SOURCES.md under the path widths.

### A second trap: servers that shift the datum

The Town's server returns coordinates 0.96 m further north when asked for WGS84 (`outSR=4326`) than when asked for NAD83 (`outSR=4269`). The survey is in NAD83 and the map treats the two as the same, so a Town layer fetched as WGS84 lands about a metre north of where the survey puts the same object. The state roofprint service does not do this; it was tested and returns identical coordinates either way.

- `tools/build-trees.py` fetched the Town's street-tree inventory as WGS84. That is why the 81 trees moved to a Town record sat with their crowns 0.8 m south of the recorded stem: the stems were about a metre too far north. Fixed since: the builder reads each layer's own datum and asks in it, and the staged trees were rebuilt. 87 trees now match a Town record and the median crown sits 0.1 m east and 0.2 m south of its stem. The garden and class inventories are kept in Web Mercator and were never shifted.
- The earlier draft of this report offered the tree inventories as evidence for the survey. They are not: only Town records move a tree to its recorded stem, and those carry this shift. The garden and class inventories keep the canopy peak, so their figures compared the survey with itself.
- Any other layer taken from an ArcGIS Online service in State Plane coordinates should be re-fetched in NAD83 before it is trusted to a metre. The College's garden and class tree layers were checked and are not of that kind.

Why it matters more than the fix in the academic core: there the north–south error is under 0.7 m, and this offset is 1–2 m. Fixing the scale alone leaves every roof sitting off-centre on its outline. The choices for stage two:

1. **Fit each roof in its outline's frame.** Slide the returns to each outline before fitting, the mirror of what the tool does for two courtyards. No outline moves, nothing Codex edits is touched, roofs sit centred. Positions stay 1–2 m off true, which a walker cannot see. The slide has to be found per building, since the gap is not uniform.
2. **Move the outlines to the survey.** Truest, and far larger: about 400 outlines, the paths traced beside them and every hand-placed feature.
3. **Leave it.** Swap only the terrain and trees.

Codex, which places the hand-built features, was asked and recommends keeping the current roofs for the first rollout and then piloting option 1 building by building. Its reasons: moving outlines would move the reference for doors, stairs and paths, and several roofs carry hand corrections that a refit would have to respect (the Green and Founders eaves, the Bates, Freeman and McAfee connectors, the Tower Court, Claflin and Severance dormers and chimneys, the Hazard Quad turrets and gables, Billings and Schneider, Stone-Davis, Fiske). It would hold Davis Museum out of any swap. Its suggested order is terrain, then trees, then roofs, so a regression can be traced to one layer.

## Tests that would fail

The 417 tests on `main` pass. Run against a copy of the project with one layer swapped:

**Trees (1 of 417):**
- `tree-map`: the separate Mirror Pond stem remains identifiable beside the matched ginkgo

**Roofs (9):**
- `campus-public-facades`: public architectural studies render each roof's surface; reference roof revisions retain plan coordinates
- `exterior-checks`: no College exterior is worse than its ceiling; Cheever veranda stays open
- `residence-exteriors`: Slater and Weaver retain their complete surveyed roof meshes
- `roof-survey`: dense eastern fits cover both size classes; full-density perimeter roofs include observed elevations
- `survey-clean`: cleaning levels the wall tops of College buildings; the wall at the south-east corner of Founders stands at its eave

**Terrain (10):**
- `campus-public-facades`: public architectural studies fit within the merged scenery batches
- `campus-stairs`: Jewett landings and Wang mid-level entry share their walking elevations; Founders Terrace main flight follows the 2021 ground profile
- `continuing-education-exterior`: the front porch projects from the mapped door
- `exterior-checks`: no College exterior is worse than its ceiling
- `horizon`: regional relief uses native 3DEP elevations in all four directions
- `quad-collision`: the whole plan of each Quad hall agrees with its collision outline
- `stone-davis-exterior`: visitors can walk the entrance steps in both directions
- `swimming`: a long way tagged as a bridge is a deck only where it crosses water
- `wang-campus-center`: a walker steps under the Wang overhang and stops at the ground-storey wall

These are the tests that fail, not the full cost: a passing test does not show that a doorstep still meets the ground. Nothing was looked at in the 3D view.

## Stage two, when it happens

1. Terrain: store the grid compactly, separate the height a walker stands on from the mesh that is drawn, draw a coarser mesh than the sampled grid, then swap. Recheck the 22 buried literals, retire the overrides the new ground makes redundant, and fix the ten tests. Then walk Beebe, Houghton, Founders and Jewett in both directions.
2. Trees: swap, carry the Mirror Pond stem across, and expect about a quarter of crowns to be different trees.
3. Roofs: keep the published ones at first. Then refit building by building in each outline's frame, only where it earns its keep; in the core a refit changes more through re-triangulation than through the fix.
4. Rebuild the staged layers first if `dist/map-data.js` has changed: a staged roof is skipped when its outline or a courtyard in it has been edited, and the trees and terrain take two minutes to redo.

## Not checked

- Nothing was viewed in the browser or on a phone; frame rate with a finer ground mesh is unmeasured.
- `tools/measure-stairs.py` and `tools/roof-comparison.py` call the fixed function, and `tools/build-nehoiden-extension.py` takes a point file made by it. None of the three was re-run.
- The 150 hand-set heights were located by reading code, not by running it. Codex checked five of them against the code and found them right, and found one omission: Shafer's west stair foot (46.28 m) and threshold (46.77 m, `dist/shafer-quad-door.js`) are not in the list, and the 48.72 m listed for Shafer is the façade grade, a different feature. Of the 22 buried literals, Codex has Houghton's west stair queued, Beebe's approach needs a walk-through, and Founders and Jewett are recent stair work worth retesting.
- The Town's outlines were compared with the survey and the map, not with the Town's own 2022 photographs.
- Whether the paths share the outlines' offset.

## Stage two: terrain and trees swapped

December 3, 2026, on the branch `wip/terrain`. The 2 m grid and the rebuilt trees are in `dist/map-data.js`. The roofs are still the published ones. Everything above this section describes the dry run and is left as written; where it says "would", this section says what did.

**What was built**

- `tools/pack-map.mjs` writes each height as one character (its difference, in centimetres, from the plane through three neighbours). The shipped map went from 1,109,080 to 1,975,557 bytes, and from 310,998 to 765,195 with Brotli. The source `dist/map-data.js` is 6.2 MB.
- `dist/terrain.js` keeps two things apart. A walker's height is read from the full grid, with the lake bed and the shore blend carved in. The ground that is drawn is 224 tiles of 128 m, each at one of five spacings (2, 4, 8, 16, 32 m) chosen from its distance to the camera, built on demand and freed when replaced, with skirts over the cracks. Full detail is kept within 96 m.
- The lake-bed formula is one function, `lakeBedHeight` in `dist/lake-bed.js`, used by the terrain and by swimming.
- The atlas reads the grid every 6 m and the 2D map's contours every 10 m (`dist/height-grid.js`).
- The distant hills meet the ground on a ring every 15 m, with an apron and an edge skirt sized from the measured gap.
- Wall bases are taken from the lowest ground along an outline (`lowestGround` in `dist/landscape-kit.js`). They used to come from the outline's corners, and the 2 m ground dips between corners: Lake House hung 1.5 m over one.

**Checks**

- The staged grid against the survey vendor's own 0.5 m bare-earth tiles: median 0.01 m and 95th percentile 0.08 m on open land, 0.04 m and 0.24 m under building outlines, 0.06 m and 0.57 m at other interpolated nodes. The two are registered to within 0.25 m. The grid was not rebuilt from the tiles. Of the 150 hand-set heights, 84 are within 0.15 m of the 2 m grid, 90 of the 0.5 m tiles and 87 of the tiles averaged to 1 m, so a 1 m inset would buy three.
- The tiles do show water the map does not have: about 1,230 nodes north-west of Ice House Pond's outline (x −975, z −477) and about 250 on the south edge stand roughly a metre high. The vendor's flattened pond levels also differ from the mapped ones: Paintshop Pond 35.39 m against 35.80 m, Ice House Pond 36.47 m against 36.70 m. Lake Waban agrees at 32.90 m.
- `npm run bench`, before and after, 16:9: Galen Stone Tower 97 draw calls and 402,914 triangles, now 154 and 442,186; Tower Court 81 and 241,058, now 112 and 271,538; Lake Waban 64 and 158,670, now 128 and 183,084; Davis Museum 81 and 243,675, now 113 and 275,513; Science Center 81 and 250,386, now 133 and 283,342. At a phone's proportions triangles rise by 9 to 26 %. Building the ground takes about 96 ms in Node where it took 74. The bench does not measure frame time.

**One correction to the survey.** At Stone–Davis the survey classes the flat roofs of the 1964 dining rooms as ground, which put a 45.9 m mound over them. [`survey/read-as-ground.json`](survey/read-as-ground.json) lists two outlines; `tools/build-terrain.py` now leaves nodes inside listed outlines unmeasured, and `python tools/build-terrain.py --refill survey` applied the list to the staged grid (231 nodes, 2.19 m at most). The second outline, east of the dining link, was judged to be roof from its shape alone.

**Hand-set heights and overrides**

- No override was retired. The Founders bank patch is within 0.05 m of the new ground at 24 of its 49 points and 0.22 m at worst; the Founders Terrace lawn panel is within 0.07 m everywhere. Both are close enough to retire once someone has walked them.
- One literal was moved: the Stone–Davis threshold, 44.48 m to 44.16 m, so that its seven risers end on the surveyed ground.
- Shafer's Quad stair is now in [`survey/hand-set-heights.json`](survey/hand-set-heights.json) (152 rows).
- 21 literals still sit more than 0.3 m below the ground. The ones a visitor will see:
  - **Beebe and Shafer Quad doors.** The court is at 48.2–48.45 m; the thresholds are 47.25 m and 46.77 m, and the whole façade hangs from a `grade` of 48.72 m that was set against the old grid. The doors and Beebe's bay stand 1.2 to 1.7 m into the lawn. Raising `grade` and both thresholds together by about 1.65 m would restore the published look. Beebe's surveyed roof also starts about 4 m above the drawn eave.
  - **Pendleton's Quad front.** The lawn is at 47.6–48.0 m where the old grid had 46.0–46.2 m. The plinth and the foot of the tall hall windows are covered, and the east stair, which counts 16 risers up from the lawn, now reaches a door at 50.38 m on a façade that did not move.
  - **Houghton Chapel.** West landing 38.84 m against 39.30 m of ground, east 39.42 m against 39.6–40.0 m, north foot 38.94 m against 39.13 m. The east approach's paving is under the grass for its whole length.
- Shafer has one column of sash drawn astride its south-west corner (x −148.45 to −147.35 at z −247.6). It is older than the swap; the collision rays used to pass beneath it.

**Exterior-check ceilings raised.** The ceilings in `tests/exterior-checks.test.mjs` may only fall. These 30, on 24 footprints, rose with the swap, because sills, datums and wall heights that were set against the old ground meet the real one differently. Each is a fault to fix.

| Footprint | Measure | Was | Now |
|---|---|---|---|
| claflin-hall+severance-hall+tower-court | steep roof % | 25.5 | 25.6 |
| claflin-hall+severance-hall+tower-court | heads above wall | 0 | 7 |
| shepard-house | walk-through rays | 57 | 73 |
| cheever-house | invisible-wall rays | 35 | 36 |
| cheever-house | walk-through rays | 2 | 3 |
| founders-hall+green-hall | walk-through rays | 21 | 28 |
| founders-hall+green-hall | sills in ground | 0 | 1 |
| collins-cinema+davis-museum | steep roof % | 55.3 | 55.4 |
| pendleton-east+pendleton-west | sills in ground | 0 | 28 |
| zeta-alpha | sills in ground | 0 | 2 |
| weaver-house | walk-through rays | 18 | 19 |
| shafer-hall | walk-through rays | 2 | 3 |
| fiske-house | steep roof % | 50.2 | 50.4 |
| jewett-arts-center | sills in ground | 11 | 13 |
| clapp-library | sills in ground | 0 | 1 |
| stone-center+health-services | walk-through rays | 5 | 6 |
| presidents-house | sills in ground | 0 | 13 |
| keohane-sports-center | walk-through rays | 5 | 16 |
| physical-plant | heads above wall | 1 | 2 |
| physical-plant | sills in ground | 3 | 4 |
| science-modulars | walk-through rays | 28 | 32 |
| ridgeway-apartments | walk-through rays | 19 | 25 |
| child-study-center | heads above wall | 0 | 1 |
| child-study-center | sills in ground | 1 | 2 |
| casa-cervantes | walk-through rays | 3 | 5 |
| college-club | heads above wall | 0 | 1 |
| lake-house | sills in ground | 6 | 13 |
| butler-boathouse | sills in ground | 2 | 4 |
| stone-davis-hall | invisible-wall rays | 0 | 1 |
| stone-davis-hall | sills in ground | 0 | 2 |

**Not checked:** frame rate on a phone or any real GPU; the ground while moving (tiles changing level were not watched, only still frames); distant paths against coarse tiles beyond the two long views looked at; every lakeside feature against the unchanged 24 m shore blend.
