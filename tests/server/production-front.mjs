// Run against a local Wrangler instance started with the optimized assets.
import assert from 'node:assert/strict';

const base=new URL(process.argv[2]||'http://127.0.0.1:8787/');
const canonical=new URL('https://wellesleysimulator.katswint.com/');
const room='/?building=tau-zeta-epsilon&room=tau-zeta-epsilon-visitor-parlor';
const marker=/<meta\s+name="mp"\s+content="enabled">/g;
async function get(path,type,init){
  const response=await fetch(new URL(path,base),init);
  assert.equal(response.status,200,path);
  assert.match(response.headers.get('content-type')||'',type,path);
  return response;
}

const home=await get('/',/^text\/html/);
const html=await home.text();
assert.match(home.headers.get('content-security-policy')||'',/default-src 'self'/);
assert.equal(home.headers.get('x-content-type-options'),'nosniff');
assert.equal(home.headers.has('set-cookie'),false);
assert.equal(html.match(marker)?.length,1);
assert.equal(await (await get(room,/^text\/html/)).text(),html);

const robots=await get('/robots.txt',/^text\/plain/);
assert.match(await robots.text(),/Disallow: \/api\/\s+Sitemap: https:\/\/wellesleysimulator\.katswint\.com\/sitemap\.xml/);
const sitemap=await get('/sitemap.xml',/xml/);
const urls=[...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]));
assert.ok(urls.length>=5);
for(const url of urls){
  assert.equal(url.origin,canonical.origin);
  const response=await get(url.pathname,/^text\/html/);
  const document=await response.text();
  assert.ok(document.includes('rel="canonical" href="'+url.href+'"'),url.pathname);
  assert.doesNotMatch(response.headers.get('x-robots-tag')||'',/noindex/i);
  assert.doesNotMatch(document,/<meta[^>]+name=["']robots["'][^>]*noindex/i);
  if(url.pathname!=='/')assert.equal(document.match(marker)?.length??0,0);
}

const bundle=html.match(/<script type="module" src="(\.\/bundles\/app-[A-Z0-9]+\.js)"/)?.[1];
assert.ok(bundle,'entry uses a production bundle');
const chunk=await get(bundle,/javascript/);
assert.match(chunk.headers.get('cache-control')||'',/immutable/);
await chunk.arrayBuffer();
for(const [path,type] of [['/assets/title-campus.webp',/^image\/webp/],['/assets/baskervville.woff2',/woff2/],['/online/online.css',/^text\/css/]]){
  const response=await get(path,type);
  const etag=response.headers.get('etag');
  assert.ok(etag,path+' supports revalidation');
  assert.doesNotMatch(response.headers.get('cache-control')||'',/immutable/,path+' has a stable filename');
  await response.arrayBuffer();
  const conditional=await fetch(new URL(path,base),{headers:{'if-none-match':etag}});
  assert.equal(conditional.status,304,path);
}

const status=await get('/api/mp/status',/application\/json/);
assert.match(status.headers.get('cache-control')||'',/no-store/);
assert.deepEqual(await status.json(),{ok:true});
console.log('Worker production assets, deep link, crawler metadata, cache validation, and status passed.');
