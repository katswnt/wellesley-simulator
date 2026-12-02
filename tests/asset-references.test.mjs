import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';

// Some images are requested by a name put together at run time, so a search for the
// whole file name finds no reference to them. These checks keep such files from being
// removed as unused.
const dist=new URL('../dist/',import.meta.url),assets=readdirSync(new URL('assets/',dist));
const sources=readdirSync(dist).filter(name=>name.endsWith('.js')&&name!=='map-data.js').map(name=>[name,readFileSync(new URL(name,dist),'utf8')]);

test('every image name built at run time has files behind its prefix',()=>{
  const prefixes=new Set();
  for(const [,text] of sources)for(const match of text.matchAll(/assets\/([a-z][a-z-]*-)['"`]\s*\+/g))prefixes.add(match[1]);
  assert.ok(prefixes.size>=2,'the scan should find the view- and window- prefixes');
  for(const prefix of prefixes)assert.ok(assets.some(file=>file.startsWith(prefix)),`no asset starts with ${prefix}`);
});

test('each window view and the portrait street view are present',()=>{
  const text=sources.find(([name])=>name==='indoor-architecture.js')[1];
  const files=new Set([...text.matchAll(/file:'([a-z-]+)'/g)].map(match=>match[1]));
  assert.ok(files.size>=2);
  for(const file of files)assert.ok(existsSync(new URL(`assets/window-${file}.webp`,dist)),`window-${file}.webp is missing`);
  assert.ok(existsSync(new URL('assets/view-whitin-observatory-portrait.webp',dist)));
});
