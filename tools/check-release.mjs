import assert from 'node:assert/strict';
import {readFile,access,readdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {buildings, roomsIn, entrancePortals} from '../dist/room-directory.js';
import {places,featuredRooms} from '../dist/places.js';
import {davisWalkId,exteriorViews} from '../dist/exterior-views.js';
import {davisToLulu} from '../dist/davis-to-lulu.js';
import {geo} from '../dist/map-data.js';
const root=resolve(import.meta.dirname,'../build');
const host='https://wellesleysimulator.katswint.com';
const sitemap=await readFile(resolve(root,'sitemap.xml'),'utf8');
const robots=await readFile(resolve(root,'robots.txt'),'utf8');
assert.ok(robots.includes('Sitemap: '+host+'/sitemap.xml'));
const directories = {
  '/field-guide/residences/':'residence',
  '/field-guide/learning-spaces/':'academic',
  '/field-guide/societies/':'society',
  '/field-guide/structures/':'campus'
};
const routes = ['/', '/field-guide/', '/field-guide/sounds/', ...Object.keys(directories)];
const sitemapLinks = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
assert.deepEqual(sitemapLinks.sort(), routes.map(path => host+path).sort());

function verifyRoomLinks(text,route,category) {
  const links=[...text.matchAll(/href="([^"]+)"/g)].map(match =>
    new URL(match[1].replaceAll('&amp;','&'),host+route)
  );
  const roomLinks=links.filter(url => url.origin===host && url.pathname==='/' && url.searchParams.has('room'));
  const actual=roomLinks.filter(url=>url.searchParams.has('inside'))
    .map(url=>url.searchParams.get('inside')+'|'+url.searchParams.get('room'));
  const expected=[];
  for(const building of buildings.filter(b=>b.category===category)) {
    assert.ok(text.includes('id="'+building.id+'"') && text.includes('href="#'+building.id+'"'),building.id);
    for(const room of roomsIn(building.id))expected.push(building.id+'|'+room.id);
  }
  assert.deepEqual(actual.sort(),expected.sort(),route+' links each documented room exactly once');
  const approachLinks=roomLinks.filter(url=>url.searchParams.has('outside'));
  const categoryApproaches=[];
  for(const url of approachLinks){
    const id=url.searchParams.get('outside'),room=url.searchParams.get('room');
    const portal=entrancePortals.find(p=>p.building.id===id&&p.roomId===room);
    assert.ok(portal,route+' links a registered exterior approach for '+room);
    if(portal.building.category===category)categoryApproaches.push(id+'|'+room);
  }
  assert.deepEqual(categoryApproaches.sort(),entrancePortals.filter(p=>p.roomId&&p.building.category===category).map(p=>p.building.id+'|'+p.roomId).sort(),route+' links the room-specific approaches');
}
for(const [id,[building,roomId,view]] of Object.entries(featuredRooms)){
  const room=roomsIn(building).find(room=>room.id===roomId);
  assert.ok(room,'Featured room resolves from '+id);
  if(view)assert.ok(room.views?.[view],id+' opens a documented starting view in that room');
}
const visitIds=new Set([...places.map(p=>p.id),...Object.keys(featuredRooms),...Object.keys(exteriorViews)]);
assert.ok(davisToLulu.trail.total>0,'Davis to Lulu has a marked walking route');
visitIds.add(davisWalkId);
const visited=new Set();
const mapVersion=createHash('sha256').update(await readFile(resolve(root,'map-data.js'))).digest('hex').slice(0,12);
const shippedMap=await import(pathToFileURL(resolve(root,'map-data.js')).href);
assert.deepEqual(shippedMap.geo,geo,'The downloadable module preserves every survey value');
let mapImported=false;
async function visit(file){
  if(visited.has(file))return;
  visited.add(file);
  const text=await readFile(file,'utf8');
  let links=[];
  if(file.endsWith('.html')){
    assert.doesNotMatch(text,/name=["']robots["'][^>]*noindex/i);
    const canonical=text.match(/rel="canonical" href="([^"]+)"/)?.[1];
    const route=file.slice(root.length).replace(/index\.html$/,'');
    assert.equal(canonical,host+route,file);
    if(route==='/'){
      const siteName=JSON.parse(text.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1]??'null');
      assert.equal(siteName?.['@type'],'WebSite');
      assert.equal(siteName?.name,'Wellesley Simulator');
      assert.equal(siteName?.url,canonical);
    }
    assert.ok(sitemapLinks.includes(canonical));
    if(directories[route])verifyRoomLinks(text,route,directories[route]);
    if(route==='/field-guide/') {
      assert.doesNotMatch(text,/<iframe\b/i,'The comparison uses no third-party embeds');
      for(const match of text.matchAll(/href="\.\.\/\?visit=([\w-]+)/g)){
        assert.ok(visitIds.has(match[1]),'Field-guide visit opens a registered destination: '+match[1]);
      }
      for(const match of text.matchAll(/href="(\.\.\/\?(?:building|inside)=[^"]+)"/g)){
        const params=new URL(match[1].replaceAll('&amp;','&'),canonical).searchParams;
        const rooms=roomsIn(params.get('inside')??params.get('building'));
        assert.ok(rooms.length,'Field-guide building exists: '+match[1]);
        if(params.has('room'))assert.ok(rooms.some(room=>room.id===params.get('room')),'Field-guide room exists: '+match[1]);
      }
      const satelliteLinks=new Set();
      for(const place of places){
        const section=text.split('<section id="'+place.id+'">')[1]?.split('</section>')[0];
        assert.ok(section?.includes('href="../?place='+place.id+'"'),place.name+' has an atlas link');
        const satellite=section.match(/href="https:\/\/www\.google\.com\/maps\/@([\d.-]+),([\d.-]+),19z\/data=!3m1!1e3"/);
        assert.ok(satellite,place.name+' has a satellite link');
        const site=geo.landmarks.find(landmark=>landmark.id===place.id);
        const [lon,lat]=geo.origin;
        const dx=(Number(satellite[2])-lon)*111320*Math.cos(lat*Math.PI/180)-site.x;
        const dz=(lat-Number(satellite[1]))*111132-site.z;
        assert.ok(Math.hypot(dx,dz)<.1,place.name+' satellite link points at the mapped landmark');
        satelliteLinks.add(satellite[0]);
      }
      assert.equal(satelliteLinks.size,places.length,'Each landmark has its own coordinates');
      assert.ok(/src="\.\.\/assets-[0-9a-f]{10}\/tower-court-roof-survey\.webp"/.test(text));
    }
    const scripts=[...text.matchAll(/<script\b[^>]*>/gi)].map(match=>match[0]);
    const analytics=scripts.filter(tag=>/^<script type="module" src="(?:\.\.\/)*bundles\/analytics-[A-Z0-9]+\.js">$/.test(tag));
    assert.equal(analytics.length,1,file+' loads Web Analytics once');
    if(file.includes('/field-guide/'))assert.deepEqual(scripts,analytics,file+' guides need no application scripts');
    links=[...text.matchAll(/(?:href|src)="([^"]+)"/g)].map(m=>m[1]);
  }else if(file.endsWith('.js')){
    links=[...text.matchAll(/(?:from\s*|import\s*\()"(\.{1,2}\/[^"]+\.js(?:\?[^"]*)?)"/g)].map(m=>m[1]);
    for(const href of links.filter(url=>url.startsWith('../map-data.js'))){
      assert.equal(href,'../map-data.js?v='+mapVersion,file+' references the shipped campus database');
      mapImported=true;
    }
  }else if(file.endsWith('.css')){
    links=[...text.matchAll(/url\(([^)]+)\)/g)].map(m=>m[1].replace(/['"]/g,''));
  }
  for(const link of links){
    if(/^(?:https?:|data:|#)/.test(link))continue;
    const route=link.split(/[?#]/)[0],target=resolve(dirname(file),route.endsWith('/')?route+'index.html':route);
    await access(target);
    if(/\.(?:html|js|css)$/.test(target))await visit(target);
  }
}
await visit(resolve(root,'index.html'));
for(const route of routes)assert.ok(visited.has(resolve(root,'.'+route,'index.html')),route+' reachable through HTML');
for(const name of await readdir(resolve(root,'bundles')))await visit(resolve(root,'bundles',name));
assert.ok(mapImported,'The world references the downloadable campus database');
// No third-party photograph ships: the atlas, the ground and Tower Court's stonework are drawn.
// Images and fonts live in one folder named for a hash of their contents; only the link-preview image keeps a plain path.
const assetDirs=(await readdir(root)).filter(name=>/^assets-[0-9a-f]{10}$/.test(name));
assert.equal(assetDirs.length,1,'one hashed asset folder');
assert.deepEqual(await readdir(resolve(root,'assets')),['title-campus.webp']);
for(const file of visited)if(/\.(?:html|css|js)$/.test(file)&&!file.endsWith('map-data.js'))
  assert.ok(!/['"`(=]\s*(?:\.\.?\/)*assets\//.test(await readFile(file,'utf8')),file+' names an asset outside the hashed folder');
for(const name of await readdir(resolve(root,assetDirs[0])))
  assert.ok(!/^(?:photo-|campus-aerial|tower-court-stonework|tower-court-west-spandrels)/.test(name),name+' is an imported photograph');
await access(resolve(root,'vendor/THREE-LICENSE.txt'));
await access(resolve(root,'vendor/OBSCENITY-LICENSE.md'));
assert.ok(![...visited].some(f=>/\/tests\/|node_modules/.test(f)));
console.log('Release link, bundle, canonical, sitemap, asset and license checks passed.');
