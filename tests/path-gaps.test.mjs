// "Lots of weird gaps in the paths" (the owner, walking in winter, 11 December 2026). Each path is
// laid on the 2 m surveyed ground in flat pieces about 4 m long and the whole width of the way
// across. Over a crowned road or a crest the ground between the corners stands above the piece, and
// the lawn, white with snow, showed through the pavement: across Central Street by up to 0.9 m, and
// in the middle of every fan where two ways meet. A right-angled bend was pinched to 0.71 of its
// width. Generic benches all had their backrests on one side of their walk, so half faced away.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {makeGrounds} from '../dist/campus-grounds.js';
import {campusCollision} from '../dist/world.js';
import {campusWays} from '../dist/campus-ways.js';
import {pathFactsFor,pathLook} from '../dist/path-look.js';
import {campusStairPaving} from '../dist/campus-stairs.js';
import {foot} from '../dist/landscape-kit.js';

// Canvas textures are drawn into a stand-in that accepts every call.
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};

const terrain=buildTerrain(new THREE.Scene(),geo);
const ground=terrain.groundHeight;
const {hAt,rooted}=campusCollision(ground);
const scene=new THREE.Scene();
makeGrounds(scene,geo,hAt,rooted,terrain.waterAt,terrain.bridgeHeight,()=>false,ground);

// Every path, trail and road triangle, binned by 2 m cell.
const cell=2,bins=new Map(),colours=new Map();
for(const mesh of scene.children){
  if(!mesh.geometry?.userData?.campusBatch)continue;
  const p=mesh.geometry.attributes.position.array;
  colours.set(p.buffer,mesh.geometry.attributes.color.array);
  for(let i=0;i<p.length;i+=9){
    const t=p.subarray(i,i+9);
    for(let x=Math.floor(Math.min(t[0],t[3],t[6])/cell);x<=Math.floor(Math.max(t[0],t[3],t[6])/cell);x++)
      for(let z=Math.floor(Math.min(t[2],t[5],t[8])/cell);z<=Math.floor(Math.max(t[2],t[5],t[8])/cell);z++){
        const key=x+','+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(t);
      }
  }
}
function heightAt(p,x,z){
  const d=(p[5]-p[8])*(p[0]-p[6])+(p[6]-p[3])*(p[2]-p[8]);
  if(Math.abs(d)<1e-9)return null;
  const w0=((p[5]-p[8])*(x-p[6])+(p[6]-p[3])*(z-p[8]))/d,w1=((p[8]-p[2])*(x-p[6])+(p[0]-p[6])*(z-p[8]))/d,w2=1-w0-w1;
  return w0<-1e-6||w1<-1e-6||w2<-1e-6?null:w0*p[1]+w1*p[4]+w2*p[7];
}
// The highest pavement over (x, z), or null where there is none.
function pavementAt(x,z,hit){
  let top=null;
  for(const t of bins.get(Math.floor(x/cell)+','+Math.floor(z/cell))??[]){
    const y=heightAt(t,x,z);
    if(y===null||top!==null&&y<=top)continue;
    top=y;
    if(hit)hit.fromArray(colours.get(t.buffer),t.byteOffset/t.BYTES_PER_ELEMENT);
  }
  return top;
}
// Points on open ground: not in a building or the water, not on a stair, and not on one of the
// hand-built terraces, stairs and forecourts that draw their own surface and cut the ground.
const open=(x,z)=>!rooted(x,z,0)&&!terrain.waterAt(x,z)&&!campusStairPaving(x,z)&&Math.abs(hAt(x,z)-ground(x,z))<=.02
  // The library draws its own forecourt apron.
  &&!(x>-80&&x<5&&z>137&&z<183);
const facts=pathFactsFor(geo.paths);
const ways=campusWays(geo).map(p=>({p,look:pathLook(p,facts.get(p))})).filter(({p,look})=>!p.bridge&&!look.spoonholder&&!look.boardwalk);

test('the top of the finished pavement keeps the Central and Washington walks visible between crossings',()=>{
  const hit=new THREE.Color();
  const material=i=>pathLook(geo.paths[i],facts.get(geo.paths[i])).color;
  for(const id of [122,444,446,448,450,452]){
    const points=geo.paths[id].points,walk=material(id);
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-z)*4);
      // Midpoints avoid the shared material boundary at a footway join and
      // sub-millimetre rounding at the last Float32 edge of a dead end.
      for(let s=.5;s<n;s++){
        const px=x+(u-x)*s/n,pz=z+(v-z)*s/n,y=pavementAt(px,pz,hit);
        const where='walk '+id+' at '+[px,pz];
        assert.ok(y!==null&&y>ground(px,pz)+.003,'missing or buried '+where);
        const colour='#'+hit.getHexString();
        if(colour===walk)continue;
        // Central crosses a striped apron and then the College Road mouth.
        if(id===122&&px>=-788&&px<=-775&&(colour==='#868785'||colour==='#e7e5d9'))continue;
        if(id===122&&px>=-294&&px<=-284&&colour===material(73))continue;
        assert.fail(colour+' covers '+where+' instead of '+walk);
      }
    }
  }
});

test('the ground does not show through the paths and roads',()=>{
  // Every metre along each way's centreline, on it and halfway to each edge.
  const buried=[],missing=[];
  let samples=0;
  for(const {p,look} of ways)for(let i=1;i<p.points.length;i++){
    const a=p.points[i-1],b=p.points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(len<.1)continue;
    const nx=(b[1]-a[1])/len,nz=-(b[0]-a[0])/len;
    for(let s=0;s<len;s++)for(const f of [-.25,0,.25]){
      const x=a[0]+(b[0]-a[0])*s/len+nx*f*look.width,z=a[1]+(b[1]-a[1])*s/len+nz*f*look.width;
      if(!open(x,z))continue;
      samples++;
      const top=pavementAt(x,z);
      if(top===null)missing.push([+x.toFixed(1),+z.toFixed(1)]);
      else if(top<ground(x,z)+.003)buried.push([+x.toFixed(1),+z.toFixed(1),+(ground(x,z)-top).toFixed(2)]);
    }
  }
  assert.ok(samples>180000,samples+' samples');
  // Before: 4,872 of these samples were buried, 1,521 of them by more than 20 cm, and 173 had no
  // pavement. What is left is mostly where a mapped way's edge runs over a 1 to 2 m bank in the 2 m
  // survey, ways cut off at the map's edge, and hairpins.
  assert.ok(buried.length<700,buried.length+' buried, deepest at '+JSON.stringify(buried.sort((p,q)=>q[2]-p[2]).slice(0,6)));
  assert.ok(buried.filter(([,,depth])=>depth>.2).length<70,'buried more than 20 cm: '+JSON.stringify(buried.filter(([,,depth])=>depth>.2).slice(0,6)));
  assert.ok(missing.length<120,missing.length+' with no pavement, at '+JSON.stringify(missing.slice(0,6)));
  // Across Central Street, where the road was buried by up to 0.9 m.
  for(const [x,z] of [[-417.4,-325.6],[-204,-326.8],[-171.4,-332.9]])assert.ok(pavementAt(x,z)>ground(x,z),'Central Street at '+x+', '+z);
});

test('a path keeps its width round the outside of a bend',()=>{
  const pinched=[];
  let corners=0;
  // The slab walks keep square joints and the plain bisector.
  for(const {p,look} of ways.filter(({look})=>!look.gardenWalk))for(let i=1;i<p.points.length-1;i++){
    const a=p.points[i-1],v=p.points[i],c=p.points[i+1];
    const l1=Math.hypot(v[0]-a[0],v[1]-a[1]),l2=Math.hypot(c[0]-v[0],c[1]-v[1]);
    if(l1<1||l2<1)continue;
    const n1=[(v[1]-a[1])/l1,-(v[0]-a[0])/l1],n2=[(c[1]-v[1])/l2,-(c[0]-v[0])/l2],turn=n1[0]*n2[0]+n1[1]*n2[1];
    if(turn>Math.cos(Math.PI/4)||turn<Math.cos(2*Math.PI/3))continue;
    let bx=n1[0]+n2[0],bz=n1[1]+n2[1];const length=Math.hypot(bx,bz);bx/=length;bz/=length;
    // The outside is the side the way turns away from; the corner 0.9 of the half-width out from both edges' lines.
    const outward=(c[0]-v[0])*n1[0]+(c[1]-v[1])*n1[1]>0?-1:1,reach=.9*look.width/2/(bx*n1[0]+bz*n1[1]);
    const x=v[0]+bx*reach*outward,z=v[1]+bz*reach*outward;
    if(!open(x,z))continue;
    corners++;
    if(pavementAt(x,z)===null)pinched.push([v,Math.round(Math.acos(turn)*180/Math.PI)]);
  }
  assert.ok(corners>100,corners+' corners');
  // Before: 29 of the 135 corners turning 45° to 120° were cut short. The one left is at a stair.
  assert.ok(pinched.length<=1,JSON.stringify(pinched));
});

test('every bench by a walk faces the walk, its backrest away from it',()=>{
  const cubes=scene.children.find(m=>m.isInstancedMesh&&m.geometry.type==='BoxGeometry'&&m.count>100);
  const tone=hex=>new THREE.Color(hex),near=(c,t)=>Math.abs(c.r-t.r)+Math.abs(c.g-t.g)+Math.abs(c.b-t.b)<1e-4;
  const back=tone('#9b7050'),slat=tone('#865c3d'),colour=new THREE.Color(),matrix=new THREE.Matrix4(),at=new THREE.Vector3();
  const backs=[],slats=[];
  for(let i=0;i<cubes.count;i++){
    cubes.getColorAt(i,colour);cubes.getMatrixAt(i,matrix);at.setFromMatrixPosition(matrix);
    if(near(colour,back))backs.push([at.x,at.z]);else if(near(colour,slat))slats.push([at.x,at.z]);
  }
  const segments=ways.flatMap(({p,look})=>p.points.slice(1).map((b,i)=>({a:p.points[i],b,half:look.width/2,way:p})));
  const away=[];
  let benches=0;
  // Each bench has two backrest rails at one place and three seat slats in front of them.
  for(const [i,[x,z]] of backs.entries()){
    if(backs.findIndex(([bx,bz])=>Math.hypot(bx-x,bz-z)<.01)<i)continue;
    const seat=slats.filter(([sx,sz])=>Math.hypot(sx-x,sz-z)<.6);
    assert.equal(seat.length,3,'a bench at '+x+', '+z);
    const sx=seat.reduce((s,q)=>s+q[0],0)/3,sz=seat.reduce((s,q)=>s+q[1],0)/3;
    // The walk the bench was set beside: its edge about 1.2 m from the bench.
    const sides=segments.map(s=>{const q=foot(x,z,s.a,s.b);return {q,way:s.way,gap:Math.hypot(q[0]-x,q[1]-z)-s.half};});
    const walk=[...sides].sort((l,r)=>Math.abs(l.gap-1.2)-Math.abs(r.gap-1.2))[0];
    // A bench with the edge of another way as near is left out: which walk it was set by is unclear.
    if(!walk||Math.abs(walk.gap-1.2)>.4||sides.some(s=>s.way!==walk.way&&s.gap<2.2))continue;
    benches++;
    if((sx-x)*(walk.q[0]-x)+(sz-z)*(walk.q[1]-z)<=0)away.push([+x.toFixed(1),+z.toFixed(1)]);
  }
  // Before: 58 of 109 faced away.
  assert.ok(benches>80,benches+' benches');
  assert.deepEqual(away,[]);
});
