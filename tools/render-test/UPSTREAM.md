# Reproduce the Stanford comparison

The baseline runs the upstream production bundle with its original campus data, renderer, character, shadows, postprocessing, and third-person default spawn at the Oval. The test supplies a local DOM and GLES3 context. It reads the map packs from disk. It uses the upstream synchronous collider builder so that geometry is ready before sampling.

From a shell with Node 22+ and the optional graphics dependencies described in the render-test README, prepare the exact original build:

```sh
git clone https://github.com/matthewyuart/stanford-simulator /tmp/stanford-benchmark
git -C /tmp/stanford-benchmark checkout 25970309eb785515170f3c34854df623cf026978
npm --prefix /tmp/stanford-benchmark ci
npm --prefix /tmp/stanford-benchmark run build
```

Install the local DOM implementation alongside the graphics modules. From the Wellesley project root:

```sh
npm install --prefix /tmp/wellesley-gpu node-gles-webgl2@0.5.2 @napi-rs/canvas@1.2.1 linkedom@0.18.12
NODE_PATH=/tmp/wellesley-gpu/node_modules ANGLE_DEFAULT_PLATFORM=swiftshader node tools/render-test/bench-upstream.mjs /tmp/stanford-benchmark/dist
NODE_PATH=/tmp/wellesley-gpu/node_modules ANGLE_DEFAULT_PLATFORM=swiftshader node tools/render-test/bench-webgl.mjs --paired
```

Run the two commands sequentially on the same idle machine. Each uses a 720 × 405 framebuffer, High quality, one warm frame, and three timed frames. Each measurement includes game update, every rendering pass, and the wait for the GL commands to finish. The Stanford run reports the player position and camera in campus metres. The default player position at this revision is approximately (42.66, −1.64, −193.40).

The two campuses differ in scene content and lighting features. These measurements describe each implementation at its own starting view on the selected renderer. SwiftShader uses the CPU and its timings depend on the machine's thread capacity. The timings exclude startup, which includes CPU preprocessing and shader compilation. The upstream build can log a stale coplanar bake and run its own preprocessing fallback during startup.
