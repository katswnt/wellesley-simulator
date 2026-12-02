# Looking at the simulator while working on it

Serve the source, which lives in `dist/`:

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

**A building or a place.** `shoot.mjs` opens the campus in headless Chromium and saves a screenshot.

```sh
node tools/dev/shoot.mjs out tower=facade=tower-court      # a building's portrait view
node tools/dev/shoot.mjs out lawn=@-52,-8,16.6,22,-0.2      # stand at x,z and look at x,z, with a pitch
KEYS="w:3000" node tools/dev/shoot.mjs out walk=visit=lake-waban   # hold a key, then save a second shot
```

Map coordinates are metres, +x east and +z south, with the origin near Galen Stone Tower. The `@` form needs the unbundled `dist/`, not `build/`. Portrait views are listed in `dist/exterior-lookouts.js`; `?visit=` takes the eight ids in `dist/places.js`.

## Exterior review batches

Give each reviewer a distinct list of buildings and use the same release commit for every screenshot. Prefer a lower-cost model with image understanding for source gathering and photo comparisons. Use a more capable reviewer when a finding requires architectural interpretation, collision changes, or integration across systems. Independent bug fixes can run alongside the reviews in separate worktrees.

At each building, match a real exterior photograph to a standing view. Record the source, direction, recognizable features, approach, and any difference that would change a player's experience. Check a second side when there is a reference. If branches or a neighboring building hide the subject, move the camera or mark that elevation unresolved. Record aerial-only evidence separately. For a custom camera, the temporary lookout can inherit another building's HUD label. Identify the subject from the camera coordinates and architecture.

Read the building’s field guide and room descriptions for features a walker could recognize from outside, such as a rotunda, entrance terrace, or glazed connector. Locate those features in the modeled approach. If an addition appears in a newer aerial or photograph, check whether the imported footprint includes it. A historical plan can predate the addition. Record the dates and any missing volume before marking the exterior compared.

**The explorer.** `figure-sheet.mjs` renders the figure on its own, six to a sheet.

```sh
BASE=http://127.0.0.1:3000/ SET=c node tools/dev/figure-sheet.mjs out/figures.png
```

`SET=a` is standing, walking and running; `b` is riding, swimming, jumping and hanging; `c` and `d` are six outfits from the front and from behind.

Both scripts use the machine's graphics card. On a machine without one, set `SOFTWARE_GL=1`.
