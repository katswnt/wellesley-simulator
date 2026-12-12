# Browser smoke checks

Start the simulator with the static development server, `python3 tools/serve.py --port 8787`. Run the checks with Node 22 or newer, Playwright, and Chromium:

```sh
node tests/browser/smoke.mjs http://127.0.0.1:8787/
```

The script uses a Playwright installation resolvable from the project. To use one installed separately, set `PLAYWRIGHT_MODULE` to its absolute module entry point and `CHROMIUM_PATH` to the matching browser executable. Set `BROWSER_SCREENSHOTS` to a temporary directory to capture the title and game view for each device.

Each run creates fresh Chromium contexts for a 1366 × 768 desktop and a 390 × 844 touch phone. It checks the live title scene, narrow and landscape phone layouts, character editing, control bounds and touch targets, exercises the campus map and destinations, enters the 3D world, checks the WebGL drawing buffer, uses the bike, drops a map pin and teleports, changes the light, tests ability settings and leaves the world. Script errors, failed local assets, and WebGL errors fail the suite. Software WebGL uses SwiftShader. The phone run emulates touch and mobile layout in Chromium.

To test the optimized release locally, run `npm run build`, serve `build/` with `python3 -m http.server 18789 --bind 127.0.0.1 --directory build`, and point the same script at `http://127.0.0.1:18789/`.

For frame times, stop other checks and serve a local release as above. Run `node tests/browser/frame-times.mjs http://127.0.0.1:18789/` with a hardware WebGL 2 renderer. The check uses Chromium with a desktop High viewport and a touch phone viewport on Auto, both at DPR 2. It starts at Galen Stone Tower in summer daylight. For each stationary or turning sample it warms up for 60 frames, then records 240 animation-frame intervals with the game drawing normally. It reports median, 95th percentile, maximum, intervals over 50 ms and drawing-buffer sizes. The phone uses the host GPU. Repeat on the same display and machine when comparing builds.

The `indoors`, `public-interiors`, `floorplans`, `nehoiden`, `golf-porch`, `beebe-dorm-studies` and `room-exit-touch` checks enter buildings. Run them with `interiorsOpen` set to `true` in `dist/release.js`.

Run the buildings and rooms regression with `node tests/browser/indoors.mjs http://127.0.0.1:8787/`.
It searches the directory, follows a preselected classroom URL, physically walks through two doors into an adjacent classroom, returns to the mapped exterior and reenters, and explores a French House bedroom and the three Global Flora environments. Desktop uses WebGL and checks that a lost context can switch to a software surface while the visitor remains inside. The phone test sends Chromium touch events to the joystick with WebGL disabled to exercise software-rendered interiors. Set `BROWSER_SCREENSHOTS` to keep both devices’ directory, academic room, residence, and conservatory views.

Run `node tests/browser/swimming.mjs http://127.0.0.1:8787/` to enter Lake Waban from its mapped shore. The check goes from dry ground through wading to swimming, then returns to shore in desktop WebGL and the touch-controlled topographic fallback.

Run `node tests/browser/public-interiors.mjs http://127.0.0.1:8787/` to verify Tishman Commons and the Wang Center main stair, the Cazenove and Pomeroy parlors, Jewett Art Gallery, Davis upper gallery and both Whitin telescope domes. Each room is opened through its public link on a desktop and touch phone. The check exercises the camera in WebGL and the Canvas fallback, verifies source links, switches among the Wang Center rooms and the observatory domes, and returns to the campus. Set `BROWSER_SCREENSHOTS` to save the sixteen room views.

Run `node tests/browser/floorplans.mjs http://127.0.0.1:8787/` to operate the Beebe study door with the keyboard and by touch, cross the threshold, select an independent bedroom, visit the TZE ground-floor parlor, and return to the TZE exterior entrance. It exercises desktop WebGL and phone Canvas.

Run `node tests/browser/nehoiden.mjs http://127.0.0.1:8787/` to check the Nehoiden House entrance on the eastern extension. A desktop visitor walks across the threshold, and a touch visitor enters from the topographic map. Both checks verify the model exhibit, return to the driveway and open the building and room links. Set `BROWSER_SCREENSHOTS` to save both views on each device.

Run `node tests/browser/arts-campus-walk.mjs` to walk and run continuously between the Davis courtyard and Wang Campus Center in both directions. It loads the checkout’s `dist/` modules directly into desktop WebGL and Canvas, checks the masonry and head clearances, and fails on a blocked waypoint, airborne frame or accidental room entry.

## Preview walks

Run `node tests/browser/class-traditions.mjs`, `node tests/browser/benches.mjs`, `node tests/browser/campus-life.mjs`, `node tests/browser/landscapes.mjs`, `node tests/browser/college-hall.mjs` and `node tests/browser/hunt.mjs` from the repository. Each uses an offline session. The hunt test follows eight directions in a nonsequential order, places the explorer at each arrival, checks the resulting card, downloads a PNG, reloads the page and restarts without changing personal notes. See `tests/hunt-routes.test.mjs` for arrival coverage. Tests for the older indoor studies require the room flag and stay separate.
