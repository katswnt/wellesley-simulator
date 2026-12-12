// Where two paths overlap, one surface shows. Each path is laid on the terrain in flat pieces about
// 4 m long that ride up to a quarter metre off the curved ground, so two ribbons drawn over each
// other at almost one height cut through each other in jagged wedges (the owner's screenshot from
// the walk overlooking Green Hall, 11 December 2026). Overlapping pieces now go through
// joinPaving(), which cuts the lower surface out from under the higher.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {makeGrounds} from '../dist/campus-grounds.js';
import {campusCollision} from '../dist/world.js';

// Canvas textures are drawn into a stand-in that accepts every call.
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};

function groundsTriangles(){
  const terrain=buildTerrain(new THREE.Scene(),geo);
  const {hAt,rooted}=campusCollision(terrain.groundHeight);
  const scene=new THREE.Scene();
  makeGrounds(scene,geo,hAt,rooted,terrain.waterAt,terrain.bridgeHeight,()=>false,terrain.groundHeight);
  const tris=[];
  for(const mesh of scene.children){
    if(!mesh.geometry?.userData?.campusBatch)continue;
    const p=mesh.geometry.attributes.position.array,c=mesh.geometry.attributes.color.array;
    for(let i=0;i<p.length;i+=9)tris.push({p:p.slice(i,i+9),colour:[c[i],c[i+1],c[i+2]].map(v=>v.toFixed(3)).join()});
  }
  return {tris,ground:terrain.groundHeight};
}
// The height of a triangle over (x, z), or null when the point is outside it.
function heightAt(p,x,z){
  const d=(p[5]-p[8])*(p[0]-p[6])+(p[6]-p[3])*(p[2]-p[8]);
  if(Math.abs(d)<1e-9)return null;
  const w0=((p[5]-p[8])*(x-p[6])+(p[6]-p[3])*(z-p[8]))/d,w1=((p[8]-p[2])*(x-p[6])+(p[0]-p[6])*(z-p[8]))/d,w2=1-w0-w1;
  return w0<-1e-6||w1<-1e-6||w2<-1e-6?null:w0*p[1]+w1*p[4]+w2*p[7];
}

test('overlapping walks, roads and islands each show one continuous surface',()=>{
  const {tris,ground}=groundsTriangles();
  // The inside curb of a closed service drive used to slash across its own asphalt.
  const asphalt=new THREE.Color('#868b98').toArray().map(v=>v.toFixed(3)).join();
  const hairpin=tris.filter(t=>heightAt(t.p,389.27,373)!==null);
  assert.deepEqual([...new Set(hairpin.map(t=>t.colour))],[asphalt]);
  // The two Weston crossings used to leave short tan strips between
  // concrete and asphalt. Sample both sides of the island and the
  // middle of its wider tread, including the formerly pinched edges.
  const island=tris.filter(t=>Math.hypot(t.p[0]-560,t.p[2]+293)<25);
  const only=(x,z,hex)=>{
    const colours=island.filter(t=>heightAt(t.p,x,z)!==null).map(t=>t.colour);
    assert.deepEqual([...new Set(colours)],[new THREE.Color(hex).toArray().map(v=>v.toFixed(3)).join()],x+','+z);
  };
  for(const [x,z] of [[552.8,-289.9],[568.3,-293.3]])only(x,z,'#888a88');
  for(const [x,z] of [[556,-293],[560.5,-291],[560.4,-294.9],[565.1,-293.2],[571.4,-293.6]])
    only(x,z,'#c3bdb0');
  const joins=[[-34.7,28.8],[-21.7,16.2],[42.3,37.1],[25.7,27.4],[556,-293],[565,-293]];
  const fights=[];
  for(const [cx,cz] of joins){
    const near=tris.filter(t=>Math.hypot((t.p[0]+t.p[3]+t.p[6])/3-cx,(t.p[2]+t.p[5]+t.p[8])/3-cz)<10);
    for(let x=cx-4;x<=cx+4;x+=.25)for(let z=cz-4;z<=cz+4;z+=.25){
      const over=near.map(t=>({y:heightAt(t.p,x,z),colour:t.colour})).filter(h=>h.y!==null).sort((a,b)=>b.y-a.y);
      const other=over.find(h=>h.colour!==over[0]?.colour);
      // Below the drawn ground nothing shows.
      if(!other||over[0].y<ground(x,z))continue;
      // Two different surfaces within 3 mm of each other flicker: where two ribbons cut through each
      // other the gap passes through nothing. (Markings laid on a path sit 5 mm up, on purpose.)
      if(other&&over[0].y-other.y<.003)fights.push([+x.toFixed(2),+z.toFixed(2),+(over[0].y-other.y).toFixed(3)]);
    }
  }
  assert.equal(fights.length,0,'surfaces cutting through each other at '+JSON.stringify(fights.slice(0,8)));
});
