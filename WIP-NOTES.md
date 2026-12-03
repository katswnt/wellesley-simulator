# Terrain helper: work in progress

Branch `wip/terrain`, cut from `preview/next`, in the worktree `.claude/worktrees/wip-terrain`. Never push. Delete this file before the branch is merged.

Scratch: `/private/tmp/claude-501/-Users-kathrynswint-wellesley-simulator/4cf7ce38-e23f-435a-9d09-63c3d12eb98c/scratchpad/terrain2/`
(scripts in `scripts/`, vendor tiles in `tiles/`, before/after screenshots in `shots0/` and `shots/`, sheets `cmp*.png`, the unswapped map in `map-before-swap.js`, baseline `dist/` in `before/`, the staged grid before the dining-roof refill in `terrain-2m.before-refill.i16`).

## Done (all 431+ tests pass at commit 1eec49b)

- **Cross-check (step 1), no restage.** Staged grid minus vendor 0.5 m bare-earth tiles: open land median 0.01 m, 95th percentile 0.08 m; under building outlines 0.04 / 0.24 m; other interpolated nodes 0.06 / 0.57 m. Registration in place at 0.25 m. Hand-set heights within 0.15 m: 84 (2 m grid), 90 (0.5 m tiles), 87 (1 m), so no 1 m inset. Vendor water levels differ from the map's: Paintshop Pond 35.39 m against 35.80 m, Ice House Pond 36.47 m against 36.70 m; 1,232 nodes north-west of Ice House Pond (x −975, z −477) are unmapped water standing about 1 m high.
- **Packing (step 2).** One character a node. Shipped `map-data.js` 1,109,080 → 1,975,555 bytes raw, 310,998 → about 767,000 Brotli; the grid alone 881,008 raw, 459,656 Brotli. Test suite 11.3 s → 10.7 s wall.
- **Terrain (step 3).** `dist/terrain.js` (`carveGround`, `tintGround`, 64-cell tiles at five levels, skirts sized from a tile's and its neighbours' errors, `tileLevel`, `update(elapsed,camera)`), `dist/lake-bed.js` (the one bed formula, `lakeBedHeight(lake,x,z,shoreDistance)`), `dist/swimming.js` uses it. `fullDetailWithin=96`.
- **Horizon seam.** 15 m ring, apron and edge skirt both one metre deeper than the measured worst gap (3.04 m, so 5 m and 6 m). `buildTerrain` returns `seamDrop`.
- **Step 4.** `dist/height-grid.js` `coarseGrid`: atlas relief and contours at 6 m, 2D map contours at 10 m.
- **Swap (step 5).** Terrain and trees in `dist/map-data.js`. Tests fixed; `tests/survey-rebuild.test.mjs` now guards that the map and `survey/` stay in step.
- **Stone-Davis dining roofs.** The survey classes the 1964 dining addition's roof (45.9 m) as ground. `survey/read-as-ground.json` lists two outlines; `tools/build-terrain.py` honours the list and `--refill survey` applied it to the staged grid (231 nodes, up to 2.19 m). The second outline (east of the link) is a judgment, not checked on site.
- **Wall bases.** `lowestGround(poly,ground)` in `dist/landscape-kit.js` replaces `Math.min(...poly.map(hAt))` in 11 exterior modules: the 2 m ground dips between outline corners (Lake House hung 1.5 m over a dip).
- **Literals moved:** `stoneDavisThreshold` 44.48 → 44.16 (seven risers above surveyed ground at the foot). Nothing else.
- **Ceilings.** 30 exterior-check cells on 23 footprints raised; the list is in the scratch file `ceiling-changes.md` and must go into SURVEY-REBUILD.md.
- **Bench** (`tools/bench-scene.mjs` now refines the ground per view). Before → after, desktop 16:9: galen-stone-tower 97 calls / 402,914 triangles → 154 / 442,186; tower-court 81 / 241,058 → 112 / 271,538; lake-waban 64 / 158,670 → 128 / 183,084; davis-museum 81 / 243,675 → 113 / 275,513; science-center 81 / 250,386 → 133 / 283,342. Phone aspect (`--mobile`): 73 / 279,392 → 100 / 304,812; 54 / 170,998 → 69 / 209,964; 42 / 110,187 → 79 / 129,261; 50 / 141,677 → 62 / 170,159; 61 / 158,004 → 85 / 199,516. Rerun before reporting.

## Left

1. Step 6: add Shafer's west stair foot and threshold to `survey/hand-set-heights.json`, update the Stone-Davis row, list the overrides kept (Founders bank patch: median 0.05 m from the new ground, worst 0.22 m, kept).
2. Screenshots: phone-sized view, long view for distant paths, Houghton, Founders, Jewett, lake shore after the last changes.
3. Docs: terrain paragraphs of DATA-SOURCES.md; status, ceilings table and known faults in SURVEY-REBUILD.md. Not ROADMAP.md.
4. `npm run check`, then `git checkout -- dist/field-guide/structures/index.html`. Stop the servers on ports 4311 and 4321.

## Known faults to report, not fixed here

- **Hazard Quad and Pendleton.** Façade datums are literals fitted to the old grid (`grade` 48.72 / 49.42 in `dist/quad-exteriors.js`, `beebeThreshold` 47.25, `shaferThreshold` 46.77, Pendleton `datum` 47.37). The surveyed court is at 48.2–48.45 m and the Academic Quad lawn at 47.6–48.0 m, so Beebe's and Shafer's doors and Beebe's bay stand 1.2–1.7 m into the ground, and Pendleton's tall hall windows are cut by the lawn. Beebe's surveyed roof (eave 61.6–63 m) also stands about 4 m above the drawn eave (57.77 m). Raising `grade` and both thresholds together by about 1.65 m would restore the published look; it is the façade owners' call.
- **Houghton flights** left as they were: west landing 38.84 m against 39.30 m ground, east 39.42 against 39.6–40.0, north foot 38.94 against 39.13.
- **Shafer:** one column of sash is drawn astride the south-west corner (x −148.45 to −147.35 at z −247.6). Older than this branch; the rays used to pass under it.
- **Pendleton east stair** still rises 16 risers from the lawn, so its door is now at 50.38 m (48.71 before) against a façade that did not move.
- A 3 m spike in the survey at (294, −34), just outside Global Flora's outline, and a terrace edge at (250–256, 222–228) east of Stone-Davis were left as surveyed.
- Draw calls rise by 30–65 a view (one per ground tile in view).

## Notes a successor needs

- Screenshots: `NODE_PATH=$HOME/wellesley-sim-shots/node_modules BASE=http://127.0.0.1:4311/ WAIT=7000 node tools/dev/shoot.mjs OUT name=@x,z,tx,tz[,pitch]`. Baseline is served from `terrain2/before/dist` on 4321.
- The lake helper's merged change calls `waterSample.bed(...)` / `waterBed(lake,x,z,shoreDistance)` where this branch calls `lakeBedHeight(lake,x,z,shoreDistance)` (`dist/terrain.js` in `carveGround`, `dist/swimming.js` in `sample`). Same arguments; the integrator swaps the call by hand.
- The seasons helper needs `buildTerrain` to return `setSeason(ground)`; nothing here builds it. The meadow tint is a texture (`groundTint` uniform) and the returned object is a plain literal at the end of `buildTerrain`.
- The shore blend still flattens the last 24 m of bank to each mapped shoreline, as before.
