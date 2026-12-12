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
- The lake bed is one function, `waterBed` in `dist/swimming.js`, the lake piece's measured one; the terrain calls it through `waterSample.bed`.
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
- The literals that the swap left under the ground were audited and moved afterwards: see [After the merge](#after-the-merge-every-hand-built-height-against-the-ground).
- Shafer has one column of sash drawn astride its south-west corner (x −148.45 to −147.35 at z −247.6). It is older than the swap; the collision rays used to pass beneath it.

**Exterior-check ceilings.** The swap first raised 30 ceilings in `tests/exterior-checks.test.mjs`. They are back at their published values; what still stands over them is listed one by one. See [After the merge](#after-the-merge-every-hand-built-height-against-the-ground).

**Not checked:** frame rate on a phone or any real GPU; the ground while moving (tiles changing level were not watched, only still frames); distant paths against coarse tiles beyond the two long views looked at; every lakeside feature against the unchanged 24 m shore blend.

## After the merge: every hand-built height against the ground

December 3, 2026. `preview/next` (sound, golf and courts, the lake, paths and car parks, seasons, wildlife) is merged into `wip/terrain`, and every hand-built outdoor height has been checked against the surveyed ground by a tool rather than by eye.

**The merge.** One conflict mattered: the lake bed. The lake piece's measured `waterBed` is kept and the interim formula is gone. The pieces that drape on the ground were measured on the 2 m grid:

| Draped piece | Triangles on the 15 m grid | On the 2 m grid |
|---|---|---|
| Golf course (`dist/golf-course-3d.js`, one mesh) | 38,135 | 68,333 |
| Sport grounds (`dist/sport-courts.js`) | 13,216 | 13,684 |
| Car parks (`dist/parking.js`), faces and verges | 14,035 | 31,030 (28,789 before the change below) |

None is near the 309,000 a synthetic rough ground produced, so nothing was capped. The car park sheet did need one change: on the 2 m ground 393 of its faces let the ground through the asphalt, because a face was only ever cut along its edges. A face now also splits at a crest of the ground inside it, and a short edge is cut where the ground would come up through it. Edges are still judged alone, so the sheet has no seams.

`npm run bench`, `preview/next` alone and then merged with the fixes below (draw calls / triangles): Galen Stone Tower 98 / 416,231, now 156 / 465,903; Tower Court 85 / 247,889, now 116 / 279,224; Lake Waban 67 / 170,507, now 132 / 188,661; Davis Museum 84 / 253,747, now 115 / 290,775; Science Center 82 / 258,374, now 134 / 301,401. At a phone's proportions: 74 / 289,725, now 102 / 323,370; 56 / 174,715, now 70 / 211,219; 44 / 120,705, now 81 / 133,111; 52 / 145,437, now 64 / 171,623; 62 / 162,356, now 86 / 209,147. The bench does not build the golf course or the sport grounds, and does not measure frame time.

**The audit.** [`tools/audit-feature-heights.mjs`](tools/audit-feature-heights.mjs) walks four things: the 152 literals in `survey/hand-set-heights.json`; the walker's footing wherever it leaves the ground (the whole `hAt` chain in `dist/world.js`, sampled every metre and grouped into pieces: 45 or so stairs, landings, terraces and porches); every leaf of the shared door batch, against the footing before it and against the bare ground; and the window sills that stand in the ground, per footprint. It flags a height more than 0.25 m under the ground, or more than 0.6 m over it with no way up from the ground. `tests/feature-heights.test.mjs` pins it: nothing may be flagged that is not listed with its reason in [`survey/feature-height-allowances.json`](survey/feature-height-allowances.json), and a listed row must still need its place.

It has three blind spots. Doors that a building draws in its own mesh, not the shared batch, are seen only through their stairs. A flight marked `cut` lies in a trench where no ground is drawn, so it is not held to the ground above it (Jewett's, Founders Terrace's and Tower Court's flights run through banks; the door rule exists because Shafer's flight is also cut). And a façade's `grade` is seen only through its doors and sills.

On the surveyed ground the audit flagged 42 of 245 heights. 17 are fixed and 25 are left with a reason. The same audit of the published model on the 15 m grid flags 66, so the surveyed ground fits the hand-built work better than the grid it was built on.

**Fixed (17 rows, 7 sites).** Gaps are the feature less the ground, in metres.

| Building | Feature | On the 15 m grid | On the surveyed ground, before | Now |
|---|---|---|---|---|
| Beebe Hall | door leaf 0.9 m wide (door leaf) | +0.06 to its landing, +0.66 to the ground | +0.06 to its landing, −1.17 to the ground | +0.06 to its landing, +0.47 to the ground |
| Beebe Hall | footing off the ground, 6 m² (walker's footing) | −0.04 to +0.66 | −1.62 to −1.21 | +0.04 to +0.43 |
| Beebe Quad doorway | landing at door (hand-set height) | +0.60 | −1.11 | +0.53 |
| Beebe Quad doorway | stair foot after 3 risers (hand-set height) | +0.07 | −1.64 | +0.00 |
| Houghton Chapel | door leaf 5 m wide (door leaf) | +0.01 to its landing, +0.32 to the ground | +0.01 to its landing, −0.38 to the ground | +0.01 to its landing, +0.13 to the ground |
| Houghton Chapel | door leaf 5 m wide (door leaf) | +0.01 to its landing, +0.15 to the ground | +0.01 to its landing, −0.32 to the ground | +0.01 to its landing, +0.24 to the ground |
| Houghton Chapel east entrance | landing (hand-set height) | +0.12 | −0.46 | +0.10 |
| Houghton Chapel west entrance | step foot after 2 risers (hand-set height) | +0.18 | −0.51 | +0.00 |
| Houghton Chapel west entrance | landing (hand-set height) | +0.29 | −0.41 | +0.10 |
| Houghton Memorial Chapel | footing off the ground, 22 m² (walker's footing) | +0.03 to +0.50 | −0.45 to −0.04 | −0.03 to +0.38 |
| Houghton Memorial Chapel | footing off the ground, 56 m² (walker's footing) | +0.03 to +0.20 | −0.60 to −0.04 | −0.04 to +0.41 |
| Shafer Hall | door leaf 0.8 m wide (door leaf) | +0.03 to its landing, +0.45 to the ground | +0.03 to its landing, −1.68 to the ground | +0.03 to its landing, +0.46 to the ground |
| Weaver House | footing off the ground, 12 m² (walker's footing) | −0.06 to +0.47 | +0.34 to +0.81 | +0.26 to +0.46 |
| Zeta Alpha House | footing off the ground, 20 m² (walker's footing) | +0.08 to +0.60 | −0.57 to −0.21 | −0.16 to +0.20 |
| Zeta Alpha House portico | raised landing / portico floor (hand-set height) | +0.39 | −0.34 | +0.07 |
| Zeta Alpha House portico | tread 2 (hand-set height) | +0.25 | −0.52 | −0.11 |
| Zeta Alpha House portico | tread 1 (hand-set height) | +0.11 | −0.58 | −0.17 |

- **Beebe and Shafer.** The thresholds (47.25 and 46.77 m) had followed the 15 m grid. The surveyed court is 48.44 and 48.42 m at the stair feet, so the thresholds are 48.89 and 48.91 m, three risers up. The façade `grade` of 48.72 m was not moved: it fits five storeys under the surveyed pavilion decks, and raising it would lose the top row of windows. Each door therefore stands 1.64 m (Beebe) and 2.14 m (Shafer) higher against the sash beside it than before. The survey also shows why the old grid misled: each pavilion stands on a lower terrace (45.0 m, measured) and the court steps down to it two metres from each door.
- **Houghton.** Each stair foot is the surveyed ground and the riser counts are kept: west landing 38.84 to 39.35 m, north 39.66 to 39.85 m. The east landing is the measured terrace before that door, 39.98 m (was 39.42).
- **Pendleton.** The west range's plinth and windows keep their places between the lawn and the eave, both surveyed (lawn 48.38 m where the model assumed 47.37; eave 55.9 m), which shortens each window by 12 %. The hall windows on the east range keep their heads and lift their sills from 46.91 to 48.46 m, which shortens them from 5.97 to 4.42 m. The side stair is counted down from its door, which stays on the first floor at 48.71 m; its lowest treads lie in the bank that falls from the upper lawn. 28 buried sills became 1.
- **Zeta Alpha.** The landing is the survey's own return on it, 38.68 m (was 38.27), with its two risers and the house floor.
- **Weaver.** The sill is five risers above the surveyed drive, 43.40 m (was 43.75).

**Left (23 rows).** The reason for each is in the allowances file; the ones that need a decision or a fact:

| Building | Feature | On the 15 m grid | On the surveyed ground, before | Now |
|---|---|---|---|---|
| Acorns House | footing off the ground, 36 m² (walker's footing) | +0.37 to +0.75 | +0.29 to +1.02 | +0.29 to +1.02 |
| Bates/Freeman/McAfee (New Dorms) | window sills in the ground (window sills) | 48 buried, deepest −0.85 | 49 buried, deepest −1.77 | 49 buried, deepest −1.77 |
| Butler Boathouse | floor / wall base datum (launch door sills 33.04, line 48) (hand-set height) | −0.61 | −0.30 | −0.30 |
| Child Study Center | window sills in the ground (window sills) | 1 buried, deepest −0.41 | 2 buried, deepest −2.04 | 2 buried, deepest −2.04 |
| Clapp Library | window sills in the ground (window sills) | – | 1 buried, deepest −0.39 | 1 buried, deepest −0.39 |
| Collins Cinema entry | glazed entry base (hand-set height) | −0.37 | −0.63 | −0.63 |
| Davis Museum entrance | curtain wall / glazed doors base (hand-set height) | −0.19 | −0.32 | −0.32 |
| Global Flora camellia pavilion | pavilion plinth base (hand-set height) | −0.17 | −0.57 | −0.57 |
| Global Flora conservatory | interior planting floor (hand-set height) | −1.23 | −2.28 | −2.28 |
| Green Hall and Founders Hall | window sills in the ground (window sills) | – | 1 buried, deepest −0.90 | 1 buried, deepest −0.90 |
| Jewett Arts Center | window sills in the ground (window sills) | 1 buried, deepest −0.77 | 1 buried, deepest −1.55 | 1 buried, deepest −1.55 |
| Jewett Arts Center | window sills in the ground (window sills) | 11 buried, deepest −1.29 | 13 buried, deepest −1.64 | 13 buried, deepest −1.64 |
| Lake House | window sills in the ground (window sills) | 6 buried, deepest −1.05 | 13 buried, deepest −1.49 | 13 buried, deepest −1.49 |
| Munger Hall | window sills in the ground (window sills) | 9 buried, deepest −0.81 | 6 buried, deepest −0.78 | 6 buried, deepest −0.78 |
| Pendleton Hall | window sills in the ground (window sills) | – | 28 buried, deepest −1.16 | 1 buried, deepest −0.55 |
| Physical Plant | window sills in the ground (window sills) | 3 buried, deepest −1.58 | 4 buried, deepest −1.76 | 4 buried, deepest −1.76 |
| President's House | window sills in the ground (window sills) | – | 13 buried, deepest −0.62 | 13 buried, deepest −0.62 |
| Shakespeare House | floor / foundation datum (porch decks at least base+0.05) (hand-set height) | −0.16 | −0.31 | −0.31 |
| Shepard House | window sills in the ground (window sills) | 2 buried, deepest −1.07 | 2 buried, deepest −1.39 | 2 buried, deepest −1.39 |
| Stone Center/Simpson Infirmary | window sills in the ground (window sills) | 5 buried, deepest −1.14 | 1 buried, deepest −1.32 | 1 buried, deepest −1.32 |
| Stone-Davis dining rotunda | rotunda base (floor = base+0.28) (hand-set height) | −0.47 | −0.81 | −0.81 |
| Tau Zeta Epsilon House | entry floor minimum (floor=max(34.7,grid)+0.05) (hand-set height) | −0.46 | −0.40 | −0.40 |
| Weaver House | window sills in the ground (window sills) | 11 buried, deepest −0.38 | 2 buried, deepest −0.73 | 2 buried, deepest −0.73 |

- **President's House, Lake House.** Whole rows of sills were set flush with the 15 m grid and are 0.6 m under the surveyed lawn. Each house's floor has to rise, and its eaves are surveyed, so the storey heights need a photograph of the elevation.
- **Pendleton's Quad front** was drawn from photographs. Its proportions were kept between two surveyed levels, not re-measured. A head-on photograph with the lawn in frame would settle the hall windows.
- **Beebe and Shafer doors** against their sash: the same photograph question.
- **Davis and Collins** were held out, as Codex asked. The entry bases are 0.3 and 0.6 m under the surveyed plaza.
- **Global Flora.** A 3 m spike in the survey at (294, −34) is unexplained and the camellia pavilion's plinth is 0.57 m under the ground beside it.
- **Munger court** is rebuilt and off the list. The old deck (44.88 m) was 0.9 m under the surveyed court (45.78 m) and its stair stood 6 to 13 m south of the real one; the court, corner landings (44.60 m) and pavilion terraces (46.50 m) are now the survey’s. Its footing is 180 m², −0.07 to +3.91 m, with a way up.
- **Tower Court’s sills** are off the list: 35 were buried, none is. A bay of the brick wings has a window only where its sill clears the ground at both jambs. The ceiling for that cell fell from 36 to 0.
- **Acorns terrace** was not walked. Its platform was a slab over open air and now stands on a plain wall; its level is unchanged.

**The ceilings.** The 30 raised cells, by group:

- *Steep roof, 3 cells* (Tower Court 25.5 to 25.6 %, Davis and Collins 55.3 to 55.4, Fiske 50.2 to 50.4). The old ceiling was wrong for the new ground: the roof is the same, and the survey cleaner trims its skirt at the ground. Re-pinned.
- *Sills in the ground, 11 cells.* A real fault each time: sills set against the 15 m grid. Pendleton (28) and Zeta Alpha (2) are fixed, apart from one window on Pendleton's low east wing. Nine are listed: President's House 13, Lake House 13 (6 before), Jewett 13 (11), Physical Plant 4 (3), Child Study Center 2 (1), Butler Boathouse 4 (2, by 0.07 m), Stone–Davis 2 (by 0.12 m), Clapp 1, Founders 1.
- *Window heads over their wall, 4 cells* (Tower Court 7, Physical Plant 2, Child Study Center 1, College Club 1). A real fault: a row of windows placed from the ground now reaches over a wall top that is surveyed. Listed.
- *Walk-through rays, 10 cells* (Shepard 73 from 57, Keohane 16 from 5, Founders 28 from 21, Ridgeway 25 from 19, the science modulars 32 from 28, Casa Cervantes 5 from 3, and one more each at Cheever, Weaver, Shafer and Stone Center). Not classified. The ray is cast at waist height above the ground and now meets trim drawn 1 to 6 m before the wall, which may be a porch that floats or only a rail. Shafer's is the column of sash astride its corner. Listed.
- *Invisible-wall rays, 2 cells.* Cheever: one ray stops 0.51 m short of the veranda roof, 1 cm over the limit. Stone–Davis: one ray at the dining link meets nothing drawn. Listed.

So 3 ceilings were wrong and 27 hid something. The 27 are reverted; 26 measures still stand over their published ceilings and are named in `sinceSurvey` in `tests/exterior-checks.test.mjs`, where each may not grow and must be removed once it is back under.

**Looked at** (day, from the walk a visitor takes, each beside the published view): Beebe and Shafer doors near and wide; Pendleton's west range, hall windows, side stair and whole front; Houghton's three entrances; Zeta Alpha; Weaver's north entrance; the Jewett stair under the bridge; the Founders Terrace stair. **Walked both ways** with the scripted walker: Beebe, Shafer, Houghton's three, Jewett, Pendleton's side stair and Zeta Alpha directly; Founders Terrace and Tower Court by `tests/campus-stairs.test.mjs`.

**Not checked:** the golf course and sport grounds on screen; frame rate; the 10 walk-through cells one by one; the Acorns terrace; anything at dusk or night.

## What is drawn against what is stood on

December 3, 2026. The owner rode a bicycle at Slater's portico on preview `892fc4b`: the platform could be ridden through, it hung over the lawn, and the walk ran under it. The footing audit above could not have flagged it. That audit walks the walker's footing, and the slab had none: it was drawn, and nothing stood on it. The stair rebuilt in `dcd49dd` gave Slater a landing on a block below the lawn, risers, rails and a walk with a footing of its own; this pass made its four columns solid and added an audit for the fault itself.

**The audit.** [`tools/audit-drawn-floors.mjs`](tools/audit-drawn-floors.mjs) builds the campus on the ground the game draws (the carved lawn, not the source grid) and takes the walker's footing as the game does, the higher of the `hAt` chain and the grounds' surface. On a 0.25 m lattice within 8 m of every College footprint it looks for two things. *Passed through*: a level surface drawn 0.15 to 1.2 m over a spot the walker can stand on, so a walker or a bicycle crosses it at the shin or the chest. *Hovering*: the underside of a slab, with its top above it, up to 1 m over the lawn with nothing drawn beneath. Samples at one height join into pieces, and a piece under 1 m² is dropped. `tests/drawn-floors.test.mjs` holds each building to its pieces and square metres today; a line is lowered when a repair lowers it and removed at nothing.

On `892fc4b` it reads Slater at 12.8 m² passed through, up to 0.94 m, and 10.9 m² hovering, 0.56 m. Now none. `tests/slater-portico-sides.test.mjs` goes further at that one site: a walker and a bicycle come at the portico from each side and are on top of it or stopped by it, and a level ray at every raised edge meets masonry at the lawn, halfway up and under the top.

It has three blind spots. A deck drawn as a single sheet has no underside distinct from its top, so it reads as passed through, never as hovering. Planting, benches and low walls that happen to be level and a square metre across are counted with porches; the table does not tell them apart. And the footing is taken without the paving flag the game passes for path surfaces, so a few centimetres of path crown are not seen (the 0.15 m threshold is well over them).

**Found: 74 pieces at 19 buildings** (18 buildings since the Munger court stair was rebuilt) (56 passed through, 18 hovering). Coordinates are the largest pieces.

| Building | Passed through | Hovering | Largest pieces |
|---|---|---|---|
| Collins Cinema / Davis Museum | 2 (213.4 m², up to 0.25 m) | 2 (3.8 m², up to 0.22 m) | 206.3 m² at (−138.5, −41.6); 7.1 m² at (−145.6, −46.6) |
| Global Flora Conservatory | 5 (176.1 m², up to 0.97 m) | 2 (2.7 m², up to 0.23 m) | 145.1 m² at (302.1, −50.6); 15.1 m² at (307.2, −63) |
| Science Center | 4 (105.6 m², up to 0.42 m) | 2 (5.6 m², up to 0.09 m) | 68.8 m² at (294.2, −57); 20.9 m² at (266.6, −41.6) |
| Modular buildings | 4 (53.2 m², up to 0.58 m) | 2 (26.1 m², up to 0.15 m) | 13.8 m² at (416.1, −52.5); 13.6 m² at (408.5, −3.2) |
| Pendleton East / Pendleton West | 1 (1.7 m², up to 0.29 m) | 3 (30.8 m², up to 1.00 m) | 21.4 m² at (−62.1, −96.1); 6.8 m² at (−72.6, −96.7) |
| Jewett Arts Center | 8 (32.5 m², up to 0.90 m) | – | 21.2 m² at (−128.5, −43.5); 2.2 m² at (−122.3, −24) |
| Founders Hall / Green Hall | 7 (15.5 m², up to 0.67 m) | 3 (12.7 m², up to 0.48 m) | 6.4 m² at (17, −9.6); 4.3 m² at (−2.1, 23.3) |
| Munger Hall | 7 (17.0 m², up to 0.51 m) | – | 6.1 m² at (−35.9, −279); 5.8 m² at (−58.8, −275.6) |
| Simpson Cottage / Kao Center | 4 (7.5 m², up to 1.01 m) | 2 (8.5 m², up to 0.53 m) | 7 m² at (324.5, 51.7); 4.4 m² at (324.4, 51.6) |
| Services Building | 2 (11.4 m², up to 0.27 m) | – | 7.1 m² at (−697.7, −261.1); 4.3 m² at (−725.1, −258) |
| Cheever House | 1 (10.8 m², up to 0.25 m) | – | 10.8 m² at (171.1, 1048.6) |
| Homestead and Instead (historic) | 2 (7.9 m², up to 0.43 m) | – | 4.1 m² at (432.7, 338.4); 3.8 m² at (441, 351.5) |
| Clapp Library | 1 (1.0 m², up to 1.13 m) | 2 (3.3 m², up to 0.98 m) | 1.8 m² at (−34.4, 190.7); 1.5 m² at (−55.5, 159.9) |
| President’s House | 3 (3.7 m², up to 1.17 m) | – | 1.7 m² at (219.5, 528.9); 1 m² at (226.2, 519.3) |
| Casa Cervantes | 1 (3.6 m², up to 0.97 m) | – | 3.6 m² at (−367.6, 3.2) |
| Lulu Chow Wang Campus Center | 1 (3.4 m², up to 1.20 m) | – | 3.4 m² at (−257.5, −126.4) |
| Ridgeway Apartments | 1 (2.0 m², up to 1.19 m) | – | 2 m² at (735.8, −9.1) |
| Waban House | 1 (1.7 m², up to 0.23 m) | – | 1.7 m² at (232.4, 735.7) |
| Physical Plant | 1 (1.1 m², up to 1.18 m) | – | 1.1 m² at (−258, −125.7) |

Continuing Education (3.1 m²) and West Lodge (1.8 m²) were on the list until the repairs of December 3 cleared them.

**Plainly the same fault as Slater, read in the code, not repaired.**

- **Modular buildings, four timber decks** (`dist/services-and-housing-exteriors.js`), at about (416, −52), (415, −27), (409, −3) and (418, −75). Each is a deck half a metre up with a ramp, a rail and three steps, drawn only: the walker has no footing on any of it and crosses the deck at the shin. The deck is a single sheet, so its open underside is not counted as hovering, though it is open. Each needs a footing for the deck, the ramp and the steps and a skirt to the ground. The patrol table has only an approximate view of them.
- **Simpson Cottage, front steps** at (324.5, 51.7) (`simpsonFront` in `dist/campus-house-exteriors.js`). Three stacked boxes are seated on the ground at the middle of the wall; the lawn falls away before them, so the lowest hangs 0.53 m over it and the walker passes through the stack up to 0.79 m. Seating them properly changes the number of risers, which the patrol table already asks to be rechecked against a photograph.

**Not looked at one by one.** The other seventeen lines are measured, not classified. The large ones are paved courts drawn a step over the footing (Davis plaza, 0.25 m; Global Flora's court; the Science Center's), where the fault may be the footing and not the paving. Pendleton's hovering pieces are at the rebuilt east terrace. Clapp, Ridgeway, Munger, Cheever and Wang were being rebuilt on December 3 and are left to that work.

**Looked at** (winter day, from the owner's two views, on the bicycle and on foot, each beside the same view of `892fc4b`): Slater's portico. **Walked and ridden** with the scripted walker from each side: Slater only.

### Preview 4 review of the twelve remaining surface reports

The December 3 table above records earlier builds. Preview 3 (`25e36fe`) had three pass-through reports and nine hover reports. With the same 25 cm sampling grid, minimum area and height limits, Preview 4 has **zero pass-through reports and six hover reports**. Each report below is located by its original centre in campus metres, east then south. A reported gap measures height above the lawn. It can include a solid wall, a raised terrace or the space under a seat.

| Site and original centre | Finding and current treatment |
|---|---|
| Pendleton West (−62.1, −96.1) | The 21.4 m² patch is mortar under terrace pavers. The top is 10 mm above the walking level and the mortar is 18 mm below it. The retaining wall now closes the outside return. Keep this report. |
| Pendleton West (−72.6, −96.7) | The 6.8 m² patch is the same 28 mm build-up beside the glazing. The rehearsal entrance still has a clear approach. Keep this report. |
| Pendleton West (−75.9, −92.8) | The 2.6 m² patch lies inside the 2017 glazed addition, beyond the older footprint. The walker could enter none of its 42 sampled points. Keep the interior floor and this report. |
| Davis Museum and Collins Cinema (−143.7, −28.8) | A circular garden lay over a different, offset oval opening. Stone showed through the soil. The aggregate, joints and planting now follow the same 4.46 m radius circle traced in the Collins study from the 2025 MassGIS image. The court reaches the café seating. Both sets have collision and leave the north–south route open. Cleared. |
| Clapp Library (−34.4, 190.7) | A projecting 28 cm thick sill above a recessed masonry wall accounts for 1.8 m². The backing meets the sill and continues into the bank. A horizontal ray checks the wall below it. Keep this report. |
| Clapp Library (−55.5, 159.9) | The upper tread's original block ended as much as 13 cm above the east bank. The whole entrance stair now reaches below the lowest sampled edge. Cleared. |
| President’s House (219.5, 528.9) and (226.2, 519.3) | Both reports followed the tops of the lake-side hedge. The shrubs now reach the lawn, stop a walker and support a landing from above. The steps between the runs have actual footing. Both cleared. |
| President’s House (218.3, 536.3) | The hedge hid the short sunroom flight and crossed its approach. A gap now leaves the rail and steps visible, with a clear way in along the wall. Cleared. |
| Kao Center (290.5, 22.1) | The report paired a raised sheet of paving with the café set. Original footing followed bare earth. The terrace now follows each survey triangle with a 24 mm finish. It meets the wall and approach rail. All 24 chair feet seat individually. A second set with a 74 cm elevation difference between chairs moved to the gentler part of the same terrace. Cleared. |
| Global Flora (299, −44.3) and (301, −48.5) | Gravel is the lower surface and the furniture is the upper surface. The two patches total 2.7 m². None of the 43 sampled points admitted a walker. The six chairs now have four legs apiece reaching the actual gravel triangles. Keep both café sets and both reports. |

The Pendleton walk also revealed lawn crossing the north flight. The new 18 equal risers start at the surveyed shoulder near x = −62 and descend to the drive landing. The stair count, furniture placements, inferred tree stem and exact edge details are modeling choices. The measured tree crown stays in place above the Davis garden. The model gives no assurance of real-world step dimensions or accessible routes.

Run `node tools/audit-drawn-floors.mjs` for the current list. Run `node --test tests/courtyard-surfaces.test.mjs tests/drawn-floors.test.mjs tests/feature-heights.test.mjs` for the site geometry, the shrinking limits and the independent footing check. These checks continue to sample every site above.
