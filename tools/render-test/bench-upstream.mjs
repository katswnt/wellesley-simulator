// Local rendering benchmark for the original upstream production build.
// UPSTREAM.md pins the build and lists the optional native dependencies.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

if (!process.argv[2]) throw new Error('Pass the upstream production dist directory.');
const dist = resolve(process.argv[2]);
const require = createRequire(import.meta.url);
const { parseHTML } = require('linkedom');
const canvasAPI = require('@napi-rs/canvas');
const { createWebGLRenderingContext } = require('node-gles-webgl2');
const mobile=process.argv.includes('--mobile');
const width = mobile?390:720, height = mobile?690:405;
const native = createWebGLRenderingContext({ width, height, majorVersion: 3, minorVersion: 0 });
const info = native.getExtension('WEBGL_debug_renderer_info');
console.log('Device', native.getParameter(info.UNMASKED_RENDERER_WEBGL));
class WebGL2RenderingContext {}
globalThis.WebGL2RenderingContext = WebGL2RenderingContext;
for (const name of ['ImageData', 'Image', 'Path2D', 'DOMMatrix']) globalThis[name] = canvasAPI[name];

function rgba(canvas) {
  const image = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  return new Uint8Array(image.data);
}

// Three caches framebuffer objects by identity, while the native binding
// returns numeric handles. Keep stable wrappers for the browser-facing API.
const context = new Proxy(native, {
  get(gl, name) {
    if (name === 'constructor') return WebGL2RenderingContext;
    if (name === 'createFramebuffer') return () => ({ handle: gl.createFramebuffer() });
    if (['bindFramebuffer', 'deleteFramebuffer', 'isFramebuffer'].includes(name)) {
      return (...args) => gl[name](...args.map(value => value?.handle ?? value));
    }
    if (name === 'texSubImage2D') return (...args) => {
      const image = args.at(-1);
      if (args.length !== 7 || !image?.getContext) return gl.texSubImage2D(...args);
      const [target, level, x, y, format, type] = args;
      return gl.texSubImage2D(target, level, x, y, image.width, image.height, format, type, rgba(image));
    };
    if (name === 'texImage2D') return (...args) => {
      const image = args.at(-1);
      if (args.length !== 6 || !image?.getContext) return gl.texImage2D(...args);
      const [target, level, internal, format, type] = args;
      return gl.texImage2D(target, level, internal, image.width, image.height, 0, format, type, rgba(image));
    };
    const value = gl[name];
    return typeof value === 'function' ? value.bind(gl) : value;
  }
});

const html = readFileSync(join(dist, 'index.html'), 'utf8');
const { document, window: dom } = parseHTML(html);
const location = new URL('https://stanford.test/?solidsync');
const noop = () => {};
Object.assign(globalThis, {
  window: globalThis, self: globalThis, document, location,
  innerWidth: width, innerHeight: height, screen: { width, height }, devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
  addEventListener: noop, removeEventListener: noop, requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
  getComputedStyle: el => el.style,
  MutationObserver: dom.MutationObserver, HTMLElement: dom.HTMLElement,
  ResizeObserver: class { observe() {} disconnect() {} }
});
document.hasFocus = () => true;
const canvases = new WeakMap();
function supplyCanvas(element) {
  element.getContext = type => {
    if (type === 'webgl2') return context;
    if (type !== '2d') return null;
    let image = canvases.get(element);
    if (!image) {
      image = canvasAPI.createCanvas(element.width || 300, element.height || 150);
      canvases.set(element, image);
    }
    if (image.width !== element.width) image.width = element.width || 300;
    if (image.height !== element.height) image.height = element.height || 150;
    return new Proxy(image.getContext('2d'), {
      get(ctx, name) {
        if (name === 'canvas') return element;
        if (name === 'drawImage' || name === 'createPattern') {
          return (source, ...args) => ctx[name](canvases.get(source) ?? source, ...args);
        }
        const value = ctx[name];
        return typeof value === 'function' ? value.bind(ctx) : value;
      },
      set(ctx, name, value) {
        ctx[name] = value;
        return true;
      }
    });
  };
  return element;
}
for (const name of ['createElement', 'createElementNS']) {
  const create = document[name].bind(document);
  document[name] = (...args) => {
    const element = create(...args);
    return element.tagName?.toLowerCase() === 'canvas' ? supplyCanvas(element) : element;
  };
}

globalThis.fetch = async input => {
  const url = new URL(input.url ?? String(input), location);
  const filename = join(dist, url.pathname);
  if (url.origin !== location.origin || !existsSync(filename) || filename.endsWith('/')) return new Response('{}', { status: 404 });
  const bytes = readFileSync(filename);
  return new Response(bytes, { headers: { 'content-length': String(bytes.length) } });
};

async function benchmark() {
  const entry = document.querySelector('script[type="module"][src]')?.getAttribute('src');
  assert.match(entry ?? '', /^assets\/stanford-[\w-]+\.js$/);
  await import(pathToFileURL(join(dist, entry)));
  const game = globalThis.triton;
  await globalThis.stanford.solid?.whenReady;
  assert.equal(native.getError(), 0);
  game.title = false;
  game.freeCam = null;
  game.setQuality('high');
  const { renderer } = game;
  renderer.info.autoReset = false;
  game.step(1);
  native.finish();
  const samples = [];
  for (let i = 0; i < 3; i++) {
    renderer.info.reset();
    const start = performance.now();
    game.step(1);
    native.finish();
    samples.push(Number((performance.now() - start).toFixed(2)));
  }
  const pixels = new Uint8Array(width * height * 4);
  native.readPixels(0, 0, width, height, native.RGBA, native.UNSIGNED_BYTE, pixels);
  const colors = new Set();
  for (let i = 0; i < pixels.length; i += 8) colors.add(pixels[i] * 65536 + pixels[i+1] * 256 + pixels[i+2]);
  const glError = native.getError();
  assert.equal(glError, 0);
  assert.ok(colors.size > 100, 'Expected a rendered campus frame');
  console.log(JSON.stringify({
    name: 'Stanford default spawn', width, height, frameMs: samples,
    medianMs: [...samples].sort((a,b) => a-b)[1], position: globalThis.stanford.pos.toArray(),
    camera: game.camera.position.toArray(), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
    programs: renderer.info.programs.length, colors: colors.size, glError
  }));
}
// The original application keeps its UI and maintenance timers alive.
benchmark().then(() => process.exit(0)).catch(error => {
  console.error(error);
  process.exit(1);
});
