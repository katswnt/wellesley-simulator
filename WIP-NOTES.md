# Terrain helper: work in progress

Branch `wip/terrain` in the worktree `.claude/worktrees/wip-terrain`. Never push. Delete this file before the branch is merged.

Scratch: `/private/tmp/claude-501/-Users-kathrynswint-wellesley-simulator/4cf7ce38-e23f-435a-9d09-63c3d12eb98c/scratchpad/terrain2/`
(scripts in `scripts/`; the unswapped map in `map-before-swap.js`; an export of `preview/next` at e166285 in `pn/` and of the merge commit in `merge/`, both with the audit tool copied in; audit runs `audit-old.json`, `audit-merge.json`, `audit-now.json`; tables `audit-fixed.md`, `audit-left.md`, `audit-all.md`; screenshots in `s2/` with sheets `quad-b.png`, `pend-b.png`, `hou-b.png`, `misc-b.png`).

## Stage one (done)

The 2 m ground and the rebuilt trees are in `dist/map-data.js`; packing, tiled ground, horizon seam, coarse atlas and map views, the Stone-Davis refill. Written up in SURVEY-REBUILD.md, "Stage two: terrain and trees swapped".

## Stage two (done, `npm run check` passes with 584 tests)

1. **Merge of `preview/next` (e166285)**: commit `bdd10d0`. One bed function, `waterBed` in `dist/swimming.js`. `dist/world.js` passes the camera to `terrain.update`. `dist/parking.js` splits a face at a crest of the ground and cuts short edges where the ground would come through (393 faces let the 2 m ground through before).
2. **Audit**: `tools/audit-feature-heights.mjs`, pinned by `tests/feature-heights.test.mjs`, exceptions with reasons in `survey/feature-height-allowances.json` (25). 42 flagged on the surveyed ground, 17 fixed, 25 left.
3. **Fixed**: Beebe and Shafer thresholds (48.89, 48.91); Houghton's three landings; Pendleton's west range, hall windows and side stair; Zeta Alpha landing and floor (38.68); Weaver sill (43.40). `survey/hand-set-heights.json` carries the new values with a note of the old ones.
4. **Ceilings**: the 30 raised cells are back at published values except three steep-roof cells; 26 measures still over are named in `sinceSurvey` in `tests/exterior-checks.test.mjs`.
5. `setSeason` was not built.

All of it is written up in SURVEY-REBUILD.md, "After the merge: every hand-built height against the ground".

## What a successor could not re-derive

- To rebuild the "old ground" column: `git archive e166285 dist tools package.json survey/hand-set-heights.json | tar -x -C DIR`, copy `tools/audit-feature-heights.mjs` and `tools/exterior-checks.mjs` in, write `[]` to `DIR/survey/feature-height-allowances.json`, run `node tools/audit-feature-heights.mjs --json old.json` there, then `node tools/audit-feature-heights.mjs --before old.json` here.
- Beebe and Shafer: `grade` 48.72 in `dist/quad-exteriors.js` was deliberately not moved. With the pavilion deck surveyed at 66.16 m, five rows of sash at 3.42 m fit only if the ground-floor sill is near 49.4 m. The court is measured at 48.4–48.5 m against each wing and 45.0 m beside each pavilion; the step between is two metres from each door.
- Pendleton: `fit` in `dist/pendleton-quad-front.js` maps a level between the assumed lawn (47.37) and the eave (55.9) to the same place between the surveyed lawn (48.38) and the eave. The surveyed roof just behind the wall reads 56.2–56.9 m, so the eave is right.
- Houghton east: measured nodes at (96, 198) and (96, 200) read 40.0 m: a terrace before the door, not a fill artefact.
- Screenshots: `scripts/shots.sh OUTDIR PORT name=@x,z,tx,tz,pitch …` (4311 serves this worktree's `dist`, 4321 the published baseline in `before/dist`); `scripts/montage.py A B OUT names…` puts them side by side.

## Still wrong (also in SURVEY-REBUILD.md)

President's House and Lake House sills under the lawn; one Pendleton east-wing window; Davis and Collins entry bases; Global Flora spike and pavilion plinth; Munger court corner; Acorns terrace not walked; ten walk-through-ray cells not classified; Tower Court window heads over their wall. The golf course and the sport grounds were not looked at on screen on the 2 m ground.
