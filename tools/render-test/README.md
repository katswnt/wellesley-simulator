# Native rendering check

Run the Wellesley scene and player on an offscreen GLES3 framebuffer using the application’s Three.js renderer. The check compiles the shaders, uploads the painted textures, reads back a frame for each viewpoint, and checks for graphics errors. The harness decodes the photographic ground and facade textures with the native image loader, uploads their pixels alongside the painted canvas textures, and waits for the decodes before rendering. The rest of the game uses the same JavaScript modules as the site.

On Linux with Node 22 or newer, run these commands from the project root. They install the optional test dependencies in a temporary directory.

```sh
npm install --prefix /tmp/wellesley-gpu node-gles-webgl2@0.5.2 @napi-rs/canvas@1.2.1
export NODE_PATH=/tmp/wellesley-gpu/node_modules
export ANGLE_DEFAULT_PLATFORM=swiftshader
node tools/render-test/bench-webgl.mjs /tmp/wellesley-frames
```

The output directory contains PNGs of the opening flyover, Galen Stone Tower in daylight, Lake Waban at dusk, and Whitin Observatory at night. Omit the directory to run the checks without saving images.

For a shorter benchmark of the default Galen Stone Tower spawn, run the paired mode.

```sh
node tools/render-test/bench-webgl.mjs --paired
```

Paired mode sets High graphics at 720 × 405, warms one frame, and samples three frames including the wait for submitted commands to finish. It prints the draw count, submitted triangles, linked programs, colour count, and frame times. SwiftShader runs on the CPU, so the timings describe the test machine. To measure Stanford on the same renderer, follow the [upstream comparison instructions](UPSTREAM.md).

Add `--mobile` to either paired benchmark for a 390 × 690 portrait framebuffer. Use `node tools/render-test/bench-webgl.mjs --verify-views /tmp/wellesley-views` for fixed High day, dusk, night and flyover screenshots, each with one warm-up and one sampled frame.

## Browser memory

Serve Wellesley’s `build/` and the pinned Stanford `dist/` from two local HTTP servers. Pass the two URLs to the browser comparison. It opens a fresh Chromium process for each site with a 390 × 844 touch viewport, waits for the first live flyover, enters through Play and samples after three more animation frames. Requests to other origins are disabled.

```sh
node tools/render-test/browser-memory.mjs http://127.0.0.1:8000/ http://127.0.0.1:8001/
```

Use the Playwright and Chromium configuration described in the [browser checks](../../tests/browser/README.md). The figures are retained V8 heap and backing-store sizes after garbage collection at those two moments. GPU allocations, other processes and peak memory require separate measurements.

## Building comparison captures

Run `node tools/render-test/bench-webgl.mjs --verify-entrances` with the same native dependencies to move the player through each mapped doorway. The check uses the live terrain, collisions and input controller at two simulated frame rates.

The same renderer can capture the street-level view linked from every building’s exterior record. It waits for nearby planting textures after setting the camera, switches to the spring 2023 house only for its historical portrait, and uses the regular walking controller’s collision checks.

```sh
NODE_PATH=/tmp/wellesley-gpu/node_modules ANGLE_DEFAULT_PLATFORM=swiftshader node tools/render-test/bench-webgl.mjs /tmp/wellesley-exterior-views --exterior-lookouts
python tools/build-exterior-sheet.py /tmp/wellesley-exterior-views
```
