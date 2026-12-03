# Commuter train — work notes (delete in the last commit)

## Visibility check (done): worth building
- OSM `railway=rail`, Boston Subdivision: two tracks, about 1,985 m of line (3,970 m of single track) inside `geo.bounds`.
- The line runs 30–50 m north of the campus outline from the west edge to x≈520, then away to the station (340–400 m from the outline).
- 8 m grid of walkable cells inside the outline, eye 1.6 m, target 3.2 m over the track, ground + mapped buildings + survey-tree crowns as occluders:
  97 cells see track within 40 m, 1,190 within 100 m, 7,705 at any distance up to 900 m.
- Best: about (-54,-320) looking north, 42 m from the track, ≈1,450 m of line in sight.
- Fog is no limit here (FogExp2 0.00113 by day: 73% clear at 500 m). Far plane 3,200 m.

## Bench before
galen 98 calls 416,231 tris · tower-court 85 / 247,889 · lake-waban 67 / 170,507 · davis 84 / 253,747 · science 82 / 258,374

## Plan
- [x] tools/build-rail-line.mjs → dist/rail-line.js (cache: scratchpad/train/cache/rail-overpass.json)
- [x] dist/commuter-train.js (track mesh, train mesh, timetable motion)
- [x] wire into dist/world.js (additive: import, add, setTime, update)
- [x] tests/commuter-train.test.mjs (17 pass)
- [ ] bench-scene, docs (DATA-SOURCES, NOTICES)
- [ ] screenshots with DATE= clock
- [ ] npm run check

## Decisions so far
- Horn left alone: it sounds on the timetable minute, when the train stands at the platform, about 100 m from the recorded station point.
- Reduced motion: a train only stands at the platform for its forty seconds; nothing moves.
- Inbound on the south track (keep right): a guess. Locomotive always at the west end (push-pull): general knowledge, not sourced.
- Under Crest Road bridge the 15 m survey has a mound the rails run through (up to 1.5 m). Leave for the 2 m terrain.
