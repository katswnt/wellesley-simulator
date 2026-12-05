import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {contains,extent} from '../dist/landscape-kit.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {golfCourse} from '../dist/golf-course.js';
import {sportGrounds} from '../dist/sport-grounds.js';
import {fenceGates,fenceRuns,gate} from '../dist/sport-ground-site.js';
import {addSportGrounds,courtFrame,fenceHeight,goalSites,netLine,soccer,tennis} from '../dist/sport-courts.js';
import {barrierReach,flagReach,sportBarrier} from '../dist/sport-barriers.js';
import {jumpGravity,jumpSpeed} from '../dist/jump-physics.js';

// The campus as the game walks it, without a browser: texture paint calls go nowhere.
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};
const terrain=buildTerrain(new T.Scene(),geo);
const {hAt,canTraverse}=campusCollision(terrain.groundHeight);
// A walker with both feet on the ground, and one at the top of a jump.
const free=(x,z)=>canTraverse(x,z,hAt(x,z)),apex=jumpSpeed**2/(2*jumpGravity);
const stopped=(x,z)=>!free(x,z)&&!canTraverse(x,z,hAt(x,z)+apex)&&!canTraverse(x,z);
const along=(a,b,s)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l];};
const beside=(a,b,s,d)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),[x,z]=along(a,b,s);return [x-(b[1]-a[1])/l*d,z+(b[0]-a[0])/l*d];};
const span=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const soccerPitches=sportGrounds.pitches.filter(pitch=>pitch.sport==='soccer');

// One frame of the game's walker: the step is refused, or slides along one axis.
function stride(pos,dx,dz) {
  const x=pos[0]+dx,z=pos[1]+dz;
  return free(x,z)?[x,z]:free(x,pos[1])?[x,pos[1]]:free(pos[0],z)?[pos[0],z]:pos;
}
function walkFrom(from,toward,seconds,speed=3.8) {
  const l=span(from,toward),step=speed/60;
  let pos=from;
  for(let i=0;i<seconds*60;i++)pos=stride(pos,(toward[0]-from[0])/l*step,(toward[1]-from[1])/l*step);
  return pos;
}

test('a court fence stops a walker along every run, on the ground and in the air',()=>{
  // Wider than a sprint or a bicycle at full speed covers in the longest frame the game steps.
  assert.ok(2*barrierReach>10.6*.06);
  for(const yard of sportGrounds.fences) {
    for(const [a,b] of fenceRuns(yard.poly))for(let s=.05;s<span(a,b);s+=.7)for(const d of [-.3,0,.3])
      assert.ok(stopped(...beside(a,b,s,d)),yard.osm+' is open at '+beside(a,b,s,d));
    for(const corner of yard.poly)assert.ok(stopped(...corner));
  }
  assert.equal(sportBarrier(38,230),false);
  // The link in the report: forward from 25, 262 no longer ends inside the east yard.
  const [east]=sportGrounds.fences.filter(yard=>contains(yard.poly,60,260));
  for(const [from,toward] of [[[25,262],[25+Math.sin(1.2),262+Math.cos(1.2)]],[[24,247],[33,252.5]],[[70,300],[66,270]],[[110,250],[80,262]]]) {
    assert.ok(free(...from));
    const end=walkFrom(from,toward,12);
    assert.ok(!contains(east.poly,...end)&&free(...end),'walked through the fence to '+end);
  }
});

test('each yard has a gate in every long side, drawn as an opening and open to a walker',()=>{
  const scene=new T.Scene(),{surfaces,nets}=addSportGrounds(scene,hAt);
  const faces=[];
  for(const mesh of [surfaces,nets]) {
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i+=3)faces.push([0,1,2].map(k=>[p.getX(i+k),p.getY(i+k),p.getZ(i+k)]));
  }
  for(const yard of sportGrounds.fences) {
    const gates=fenceGates(yard.poly);
    assert.equal(gates.length,yard.poly.filter((a,i)=>span(a,yard.poly[(i+1)%yard.poly.length])>=gate.side).length);
    assert.ok(gates.length>=1);
    for(const {jambs:[p,q]} of gates) {
      assert.ok(Math.abs(span(p,q)-gate.width)<1e-9&&gate.width>=1.1&&gate.width<=1.5);
      // Straight through, anywhere across the opening, from three metres out to two metres in.
      // Where a gate faces the end of a net, the post stands 2.7 m inside it.
      for(const s of [.02,.3,.6,.9,1.18])for(let d=-3;d<=2;d+=.05)assert.ok(free(...beside(p,q,s,d)),yard.osm+' gate shut at '+beside(p,q,s,d));
      // The fence stands to either side of it.
      assert.ok(stopped(...beside(p,q,-.1,0))&&stopped(...beside(p,q,gate.width+.1,0)));
      // Nothing is drawn across the opening below the head of the gate but the ground.
      const ground=Math.max(hAt(...p),hAt(...q)),l=span(p,q),ux=(q[0]-p[0])/l,uz=(q[1]-p[1])/l;
      const local=([x,,z])=>[(x-p[0])*ux+(z-p[1])*uz,(z-p[1])*ux-(x-p[0])*uz];
      let above=0;
      for(const face of faces) {
        const flat=face.map(local);
        if(!flat.every(([s,d])=>s>-.11&&s<l+.11&&Math.abs(d)<.3))continue;
        const reach=Math.max(...flat.map(f=>f[0]))-Math.min(...flat.map(f=>f[0]));
        if(reach<.3)continue; // a post
        const low=Math.min(...face.map(v=>v[1])),high=Math.max(...face.map(v=>v[1]));
        if(low>=ground+gate.head-.3)above++;
        else assert.ok(high<Math.min(hAt(...p),hAt(...q))+.2,yard.osm+' has something across its gate at '+p);
      }
      assert.ok(above>=4,'the fence carries on over the head of the gate');
    }
  }
  // A walker who meets the fence beside a gate can turn and go in by it.
  const [east]=sportGrounds.fences.filter(yard=>contains(yard.poly,60,260)),[{jambs:[p,q]}]=fenceGates(east.poly);
  const through=walkFrom(beside(p,q,.6,-4),beside(p,q,.6,4),4);
  assert.ok(contains(east.poly,...through)||contains(east.poly,...walkFrom(beside(p,q,.6,4),beside(p,q,.6,-4),4)));
});

test('a tennis net, a goal and a flagstick stop a walker, and the way round each stays open',()=>{
  for(const court of sportGrounds.courts) {
    const [a,b]=netLine(court.poly),{at,width}=courtFrame(court.poly);
    assert.ok(Math.abs(span(a,b)-(width+2*tennis.postOut))<.2);
    for(let s=.05;s<span(a,b);s+=.4)for(const d of [-.3,0,.3])assert.ok(stopped(...beside(a,b,s,d)),court.osm);
    // Each half of the court is open, and so is the ground past each post.
    for(const u of [-8,-3,3,8])for(const v of [-4,0,4])assert.ok(free(...at(u,v)),court.osm+' is shut at '+at(u,v));
    for(const s of [-.5,span(a,b)+.5])assert.ok(free(...along(a,b,s)),court.osm+' has no way round its net');
  }
  assert.equal(soccerPitches.length,1);
  for(const {mouth,back} of goalSites(soccerPitches[0].poly)) {
    assert.ok(Math.abs(span(...mouth)-soccer.goalWidth)<1e-9&&Math.abs(span(mouth[0],back[0])-soccer.goalDepth)<1e-9);
    for(const k of [0,1])for(let s=0;s<=soccer.goalDepth;s+=.25)assert.ok(stopped(...along(mouth[k],back[k],s)));
    // Under the crossbar and a step into the goal the way is open. The net stops a head.
    const centre=s=>along(along(mouth[0],mouth[1],soccer.goalWidth/2),along(back[0],back[1],soccer.goalWidth/2),s);
    for(const s of [-3,-1,0,.4])assert.ok(free(...centre(s)));
    for(const s of [1,1.2])assert.ok(stopped(...centre(s)));
    for(let v=.5;v<soccer.goalWidth;v+=.5)assert.ok(stopped(...along(along(mouth[0],back[0],1),along(mouth[1],back[1],1),v)));
    const kept=walkFrom(centre(-6),centre(6),8);
    assert.ok(span(kept,centre(0))<1,'walked through the back of the net to '+kept);
  }
  const flags=golfCourse.greens.filter(green=>green.flag);
  assert.ok(flags.length>=8);
  for(const {flag:[x,z]} of flags) {
    assert.ok(stopped(x,z)&&stopped(x+flagReach-.02,z)&&stopped(x,z-flagReach+.02));
    for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]])assert.ok(free(x+dx,z+dz),'no way round the flag at '+x+', '+z);
  }
});

test('nobody is shut in: every half of every court reaches the open ground by a gate',()=>{
  const step=.25;
  for(const yard of sportGrounds.fences) {
    const [w,n,e,s]=extent(yard.poly),box=[w-8,n-8,e+8,s+8],gates=fenceGates(yard.poly);
    const cell=([x,z])=>Math.round((x-box[0])/step)+','+Math.round((z-box[1])/step);
    // Every cell of a quarter-metre lattice round the yard that a walker can step to from a point.
    function reach(from,shut=()=>false,enough=()=>false) {
      const start=[Math.round((from[0]-box[0])/step),Math.round((from[1]-box[1])/step)];
      const seen=new Set([start.join()]),queue=[start];
      while(queue.length) {
        const [i,j]=queue.pop();
        for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const x=box[0]+(i+di)*step,z=box[1]+(j+dj)*step,key=(i+di)+','+(j+dj);
          if(seen.has(key)||x<box[0]||z<box[1]||x>box[2]||z>box[3]||!free(x,z)||shut(x,z))continue;
          seen.add(key);queue.push([i+di,j+dj]);
          if(enough(x,z))return seen;
        }
      }
      return seen;
    }
    const inGate=(x,z)=>gates.some(({jambs:[p,q]})=>{
      const l=span(p,q),px=x-p[0],pz=z-p[1],u=(px*(q[0]-p[0])+pz*(q[1]-p[1]))/l,d=(pz*(q[0]-p[0])-px*(q[1]-p[1]))/l;
      return u>-.2&&u<l+.2&&Math.abs(d)<.5;
    });
    const courts=sportGrounds.courts.filter(court=>contains(yard.poly,...courtFrame(court.poly).centre));
    const halves=courts.flatMap(court=>[-6,6].map(end=>courtFrame(court.poly).at(end,0)));
    assert.ok(courts.length>=4&&halves.every(p=>free(...p)&&contains(yard.poly,...p)));
    const point=key=>{const [i,j]=key.split(',');return [box[0]+i*step,box[1]+j*step];};
    // Clear of the fence by six metres: the open ground.
    const far=(x,z)=>x<w-6||x>e+6||z<n-6||z>s+6,away=seen=>[...seen].some(key=>far(...point(key)));
    // Every half of every court is one ground with the others, and that ground has a way out.
    const yardFloor=reach(halves[0],(x,z)=>!contains(yard.poly,x,z));
    for(const half of halves)assert.ok(yardFloor.has(cell(half)),yard.osm+' shuts in a walker at '+half);
    assert.ok(away(reach(halves[0],undefined,far)),yard.osm+' has no way out');
    // With the gates stopped up nobody leaves: the fence is whole, and the gates are the way.
    assert.ok([...reach(halves[0],inGate)].every(key=>contains(yard.poly,...point(key))),yard.osm+' leaks');
    // Each gate by itself lets a walker out.
    for(const {jambs:[p,q]} of gates) {
      const others=(x,z)=>inGate(x,z)&&Math.hypot(x-(p[0]+q[0])/2,z-(p[1]+q[1])/2)>1.5;
      assert.ok(away(reach(halves[0],others,far)),yard.osm+' gate at '+p+' leads nowhere');
    }
  }
});

test('a link that lands inside a court still lands there',()=>{
  // world.findSpawn keeps a spot that canTraverse allows with no height given, and is not water.
  for(const court of sportGrounds.courts) {
    const {at}=courtFrame(court.poly);
    for(const [u,v] of [[-9,0],[-4,-3],[-4,3],[4,-3],[4,3],[9,0],[-13,0],[13,0]]) {
      const [x,z]=at(u,v);
      assert.ok(canTraverse(x,z)&&!terrain.waterAt(x,z),court.osm+' refuses a visitor at '+[x,z]);
    }
  }
  assert.ok(canTraverse(25,262));
  // On the line of a net the spot is refused, and the game moves the visitor to the nearest walk.
  assert.ok(!canTraverse(...courtFrame(sportGrounds.courts[0].poly).centre));
  for(const {mouth} of goalSites(soccerPitches[0].poly))assert.ok(canTraverse(...along(mouth[0],mouth[1],soccer.goalWidth/2)));
  assert.ok(fenceHeight>apex&&soccer.goalHeight>apex);
});
