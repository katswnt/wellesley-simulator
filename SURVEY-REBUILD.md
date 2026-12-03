# Survey rebuild: dry run

December 2, 2026. Measured against `main` at `644ec4c`.

This is stage one of two. It fixes the north–south conversion in the survey tools, adds a builder for a 2 m height grid, and stages the rebuilt trees, roofs and terrain in [`survey/`](survey/) without changing anything the simulator loads. Stage two would swap those layers into `dist/map-data.js`. This report says what that swap would change and what it would break, so the decision can be made before any of it lands.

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
