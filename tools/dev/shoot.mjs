// Screenshot helper for the Wellesley simulator. Serve dist/ first: python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
// Usage: node shoot.mjs <outDir> <name>=<spec> [<name>=<spec> ...]
//   spec forms:
//     facade=beebe-hall                 any query string (the part after "?"); "light=day" is added unless you pass light=
//     @x,z,tx,tz[,pitch]                stand at map point (x,z) on foot, looking toward (tx,tz). Map metres: +x east, +z south,
//                                       origin near Galen Stone Tower. pitch is radians, negative looks up (default -0.08).
//                                       More of the query may follow: @-52,-8,16.6,22&season=autumn&light=dusk
//     -                                 the plain title page
// Env: WAIT ms after load (default 14000) · W,H viewport (default 1280x720)
//      DATE="2026-12-24T03:00:00Z" starts the page's clock at that moment, for the season, the sun and the moon
//      KEYS="w:3000,a:800" hold keys in sequence after the first shot, then save <name>-after.png (w/a/s/d move, Shift runs, q/e orbit)
// Prints one JSON line per shot: {name, file, status, errors}
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [outDir, ...items] = process.argv.slice(2);
const base = process.env.BASE || 'http://127.0.0.1:3000/';
const wait = +(process.env.WAIT || 14000);
const W = +(process.env.W || 1280), H = +(process.env.H || 720);
const keys = (process.env.KEYS || '').split(',').filter(Boolean).map(s => s.split(':'));
// SOFTWARE_GL=1 forces software rendering, for machines with no graphics card.
const browser = await chromium.launch({ args: process.env.SOFTWARE_GL ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] });
for (const item of items) {
  const i = item.indexOf('='); const name = item.slice(0, i); let q = item.slice(i + 1);
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 160)));
  if (process.env.DATE) await page.addInitScript(at => {
    const Real = Date, shift = at - Real.now();
    globalThis.Date = class extends Real {
      constructor(...parts) { if (parts.length) super(...parts); else super(Real.now() + shift); }
      static now() { return Real.now() + shift; }
    };
  }, Date.parse(process.env.DATE));
  let status = '';
  try {
    if (q.startsWith('@')) {
      const [spot, ...more] = q.split('&');
      const n = spot.slice(1).split(',').map(Number);
      if (n.length < 4 || n.some(Number.isNaN)) throw new Error('bad @ spec: ' + q);
      const look = [n[0], n[1], n[2], n[3], n[4] ?? -0.08];
      await page.route('**/exterior-lookouts.js', async route => {
        const res = await route.fetch();
        const body = await res.text() + '\nexteriorLookouts["acorns-house"]=' + JSON.stringify(look) + ';\n';
        await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'text/javascript' } });
      });
      q = ['facade=acorns-house', ...more].join('&');
    }
    if (q !== '-' && !/(^|&)light=/.test(q)) q += '&light=day';
    await page.goto(base + (q === '-' ? '' : '?' + q), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(wait);
    status = await page.evaluate(() => (document.body.dataset.screen || '') + ' | ' + (document.querySelector('#place,#status,.place')?.textContent || '').trim().slice(0, 60)).catch(() => '');
    await page.screenshot({ path: `${outDir}/${name}.png` });
    if (keys.length) {
      for (const [k, ms] of keys) { await page.keyboard.down(k); await page.waitForTimeout(+ms); await page.keyboard.up(k); }
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${outDir}/${name}-after.png` });
    }
  } catch (e) { errors.push('shoot: ' + String(e).slice(0, 160)); }
  console.log(JSON.stringify({ name, file: `${outDir}/${name}.png`, status, errors }));
  await page.close();
}
await browser.close();
