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

**The explorer.** `figure-sheet.mjs` renders the figure on its own, six to a sheet.

```sh
BASE=http://127.0.0.1:3000/ SET=c node tools/dev/figure-sheet.mjs out/figures.png
```

`SET=a` is standing, walking and running; `b` is riding, swimming, jumping and hanging; `c` and `d` are six outfits from the front and from behind.

Both scripts use the machine's graphics card. On a machine without one, set `SOFTWARE_GL=1`.
