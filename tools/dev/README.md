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

Add `season=spring|summer|autumn|winter` and `light=day|dusk|night` to any query, the `@` form included (`lawn=@-52,-8,16.6,22&season=autumn`). `DATE="2026-12-24T03:00:00Z"` starts the page's clock at that moment, which sets the season, the sun and the moon when the light is left on Wellesley time (`light=local`).

Map coordinates are metres, +x east and +z south, with the origin near Galen Stone Tower. The `@` form needs the unbundled `dist/`, not `build/`. Portrait views are listed in `dist/exterior-lookouts.js`; `?visit=` takes the eight ids in `dist/places.js`.

## Exterior review batches

Use the [patrol criteria](../../FIDELITY-PATROLS.md) for every visual verdict. Open the ground-level photograph or panorama and inspect the specific feature. Save the same player-eye shot before and after a repair. Record movement separately when the real view is still missing.

Give each reviewer a distinct list of buildings and use the same release commit for every screenshot. Prefer a lower-cost model with image understanding for source gathering and photo comparisons. Use a more capable reviewer when a finding requires architectural interpretation, collision changes, or integration across systems. Independent bug fixes can run alongside the reviews in separate worktrees.

Start every exterior fidelity pass with Google Street View as a primary ground-level source. Check the relevant public roads and pedestrian paths, including campus paths. Face the feature and try a nearby panorama or another capture date when trees, buildings or an oblique angle block the view. Do this before marking a visible exterior detail unresolved. For a stair-to-door review, follow the steps to the landing and threshold, confirm the direction the door faces, and check any side path or separate ramp.

Match the reference to a standing simulator view and record the comparison in [EXTERIOR-NOTES.md](../../EXTERIOR-NOTES.md). Open the panorama link to verify it, then record the capture month and year, viewpoint and facing, what is visible or obscured, and the difference a player would notice. Include the link in the building’s `sources.txt` if one is already used. Use current owner or College photographs where Street View is missing, blocked or predates a change, and identify the coverage gap. Record aerial-only evidence separately. Credit Google Street View, link to the panorama, and keep its imagery out of the repository and shipped assets. Use original modeled geometry. For a custom camera, identify the subject from the coordinates and architecture, since a temporary lookout can inherit another building's HUD label.

Read the building’s field guide and room descriptions for features a walker could recognize from outside, such as a rotunda, entrance terrace, or glazed connector. Locate those features in the modeled approach. If an addition appears in a newer aerial or photograph, check whether the imported footprint includes it. A historical plan can predate the addition. Record the dates and any missing volume before marking the exterior compared.

**The explorer.** `figure-sheet.mjs` renders the figure on its own, six to a sheet.

```sh
BASE=http://127.0.0.1:3000/ SET=c node tools/dev/figure-sheet.mjs out/figures.png
```

`SET=a` is standing, walking and running; `b` is riding, swimming, jumping and hanging; `c` and `d` are six outfits from the front and from behind.

Both scripts use the machine's graphics card. On a machine without one, set `SOFTWARE_GL=1`.

**The sounds.** Nobody working by script can listen, so `sound-check.mjs` measures instead. It plays each synthesised voice through the real sound engine in headless Chromium, checks its pitch, length and rhythm against the facts written beside it in `dist/sound-voices.js`, and renders five half-minute scenes with the real soundscape choosing what plays: three in the open, one indoors and one under the lake. It also checks that the indoor and underwater muffling leaves the open air untouched and dulls and quietens the sheltered water and crickets. It also saves each one as a WAV file for a person to hear, at the level the site plays it with the volume slider at its middle, where it starts. Give it a folder outside the repository: no audio file is ever committed.

Rain is noise, so pitch and rhythm say nothing about it. The rain is the recorded rain alone (owner, 11 December 2026); the drops once made in code over it sounded like pebbles. A hiss is what it must not be, and a hiss can be measured: its power is spread evenly and high. The script renders twenty seconds of each rain listed in `tools/sound-analysis.mjs`, with the wash worked out in code standing in for the recording as it does in the tests, and holds it to the limits there: a dark wash with little above 6 kHz. The measures are spectral flatness (1 for a pure hiss), the centre of the power and the parts above 2 and 6 kHz. The old hissing rain fails them. It also checks that a harder rain is louder and that the rain indoors is fainter. There is no wind sound; the owner removed it on 3 December 2026.

```sh
PLAYWRIGHT_MODULE=/path/to/playwright/index.js node tools/dev/sound-check.mjs /tmp/campus-sounds
```

It prints one JSON line per voice, per weather and per scene and exits with an error if any voice or weather measures wrong, the rain's levels are out of order, a scene clips, or more than twelve voices sound at once. The same measurements run without a browser in `tests/sound-voices.test.mjs` and `tests/sound-weather.test.mjs`. The second of those plays the rain, through the real sound engine, into `tools/offline-audio.mjs`, a small audio context that renders to memory. It follows the Web Audio rules for the few kinds of node the simulator uses, and its renders of the rain agree with Chromium’s to within a quarter of a decibel; Chromium’s are the ones a visitor hears.

**The lake.** `lake-check.mjs` plays the lake's water with the shipped recordings, decoded by Chromium, at the bank, twenty metres back and on the end of the rowing dock, saves each as a WAV and holds it to `lakeLimits` in `tools/sound-analysis.mjs`: nothing comes back alike within a minute, no click, two ears' worth of water, and separate laps rather than a steady roar. Given a commit, it serves the modules as they were then, to measure before a change. `node tools/lake-render.mjs <folder>` does the same in Node (with ffmpeg to decode), and adds the level against the birds; `tests/lake-sound.test.mjs` runs it on stand-in pieces.

```sh
PLAYWRIGHT_MODULE=/path/to/playwright/index.js node tools/dev/lake-check.mjs /tmp/campus-sounds after
PLAYWRIGHT_MODULE=/path/to/playwright/index.js node tools/dev/lake-check.mjs /tmp/campus-sounds before 033c268
```
