# Terrain helper: work in progress

Branch `wip/terrain`, cut from `preview/next`. Never push. Delete this file before the branch is merged.

Scratch: `/private/tmp/claude-501/-Users-kathrynswint-wellesley-simulator/4cf7ce38-e23f-435a-9d09-63c3d12eb98c/scratchpad/terrain2/`
(scripts in `scripts/`, vendor tiles in `tiles/`, before/after screenshots in `shots0/` and `shots/`, the unswapped map in `map-before-swap.js`, baseline `dist/` in `before/`).

## Done

- **Cross-check (step 1), no restage.** Six vendor 0.5 m bare-earth tiles read with Pillow (`scripts/read_tiles.py`), compared with the staged grid (`scripts/crosscheck.py`, `crosscheck2.py`). Staged minus vendor:
  - open land, measured nodes (646,042): median 0.01 m, 95th percentile 0.08 m
  - interpolated under building outlines (29,696): median 0.04 m, 95th 0.24 m
  - interpolated elsewhere (26,901): median 0.06 m, 95th 0.57 m, 99th 1.55 m
  - registration: best fit is in place at 0.25 m resolution (no shift)
  - the 150 hand-set heights: within 0.15 m for 84 on the 2 m grid, 90 on the 0.5 m tiles, 87 on the tiles averaged to 1 m. A 1 m inset is not justified.
  - tiles are clearly better only over water the map does not have: 1,232 nodes just north-west of Ice House Pond's mapped outline (x −975, z −477) stand about 1 m high in the staged grid, and about 250 nodes on the south edge (x 454–506, z 1136–1160). The vendor's flattened levels also differ from the mapped ones: Paintshop Pond 35.39 m against 35.80 m mapped, Ice House Pond 36.47 m against 36.70 m. Lake Waban agrees at 32.90 m. Left for the lake helper.
  - my rebuild from `rebuild/ground9.npy` did not reproduce the staged grid exactly (max 5 m difference, 654,241 measured nodes against the 658,497 reported), so the "interpolated" mask is approximate.
- **Packing (step 2).** `tools/pack-map.mjs` writes one character per node (difference from the planar trend, `!` escapes to a side list). Shipped `map-data.js`: 1,109,080 → 1,975,564 bytes raw, 310,998 → 766,809 with Brotli. The grid alone: 881,008 raw, 459,656 Brotli. Source `dist/map-data.js` is 6.2 MB of plain JSON; it imports in about 95 ms. Test suite wall time 11.3 s before, 10.3 s after (CPU 51 s → 56 s).
- **Terrain (step 3).** `dist/terrain.js`: `carveGround` (full-resolution walking grid with lake bed and shore blend), `tintGround` (meadow colour as a texture), 64-cell tiles at five levels with skirts, `tileLevel`, `refine` driven by `update(elapsed,camera)`. `dist/lake-bed.js` holds the one bed formula; `dist/swimming.js` uses it and now also returns `lakes` and `edges`. `dist/world.js` passes the camera to `terrain.update` (one-token edit). `buildTerrain` takes 57–103 ms in Node (76 ms before).
- **Horizon seam.** `buildHorizon` in `dist/terrain.js` uses a 15 m ring plus an apron; the edge tiles hang a 4 m skirt.
- **Swap (step 5, data only).** `dist/map-data.js` now carries the staged terrain and trees.
- `dist/height-grid.js` (`coarseGrid`) is written but NOT yet used by `dist/drawn-map.js` or `dist/walk-map.js`.

## Half-done

- 12 tests fail with the swapped map (431 total): campus-public-facades (scenery batch size), campus-stairs ×2 (Jewett/Wang, Founders Terrace), continuing-education-exterior, exterior-checks (ceilings), horizon (triangle count and the half-cell seam check, both encode the old grid), modeled-entrances (Pendleton), quad-collision (Beebe), stone-davis-exterior, swimming (bridge way 9335497 at 695, 1048), tree-map (Mirror Pond stem), wang-campus-center. `tests/survey-rebuild.test.mjs` still compares staged with published and now passes trivially; it needs rewriting.
- Screenshots so far (new against baseline, 1280 × 720): start, lake shore, Founders stair, Jewett, long views from Severance Green look right. **Houghton west steps and the Beebe Quad doorway are buried by the new ground.** Beebe's literals (47.25 m landing, 46.80 m foot) were fitted to the old 15 m grid (46.7 m there); the survey puts the Quad at 48.2–48.45 m. Houghton west landing is 38.84 m against 39.2–39.3 m ground.

## Left

1. Fix the 12 tests at their root; rewrite the staged-against-published tests.
2. Use `coarseGrid` in `dist/drawn-map.js` (6 m) and `dist/walk-map.js` (10 m).
3. Carry the Mirror Pond stem across (`treeInventory` keys are row indices and the rebuild renumbered them).
4. Recheck the 22 buried literals and every override; retire only within 0.05 m. Add Shafer's west stair foot (46.28 m) and threshold (46.77 m) to `survey/hand-set-heights.json`.
5. `tools/bench-scene.mjs` must call `terrain.update(0,camera)` per view, or it counts the coarsest tiles. Baseline bench: galen-stone-tower 97 calls / 402,914 triangles; tower-court 81 / 241,058; lake-waban 64 / 158,670; davis-museum 81 / 243,675; science-center 81 / 250,386.
6. Decide whether distant paths need the ground pushed back in depth (`polygonOffset`): coarse tiles can stand above a path's 10–14 cm lift.
7. Phone-sized screenshot; more stair and shore views.
8. Docs: terrain paragraphs of DATA-SOURCES.md, status in SURVEY-REBUILD.md. Not ROADMAP.md.
9. `npm run check`, then restore `dist/field-guide/structures/index.html`. Stop the servers on ports 4311 and 4321.

## Notes a successor needs

- Screenshots: `NODE_PATH=$HOME/wellesley-sim-shots/node_modules BASE=http://127.0.0.1:4311/ WAIT=7000 node tools/dev/shoot.mjs OUT name=@x,z,tx,tz[,pitch]`. Baseline is served from `terrain2/before/dist` on 4321.
- Level-of-detail constants are in `dist/terrain.js`: `fullDetailWithin=160`, `tolerance=.0015`. With them the ground is about 200,000 triangles around the origin before frustum culling (12 full tiles, 20 at 4 m).
- The shore blend still flattens the last 24 m of bank to each mapped shoreline, as before. The 2 m grid has real banks there; narrowing the blend would move every lakeside feature, so it was left.
