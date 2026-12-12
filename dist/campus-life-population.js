// Fictional campus routines. No names, outfits or movement come from a
// visitor room. All coordinates are simulated map metres, never GPS.
import {campusRoutines,followWay} from './campus-life-routes.js';
import {seatedPoint} from './bench-action.js';
import {classColour} from './class-colours.js';

const study=[
  ['Elena',-50.95,15.8,'We’re trying to identify a bird by its call. I think it’s a robin.',true],
  ['Jae',-49.55,15.05,'I wrote down the rhythm. Now I need to find the right bird.'],
  ['Liv',-49.35,16.64,'I’m drawing the bird we can hear but can’t see. So far I have a branch.']
];
// Match an actual seat in the active rendering mode. Never place a sitter
// on empty ground when a path or a bench moves.
const readers=[
  ['Helen',-60.8,23,'I’m on the last page and trying to make it last.'],
  ['Nas',-100,146.6,'I came here to read and spent half an hour watching the shadows change.'],
  ['Mei',-308.9,-133.2,'My favorite part of a borrowed book is finding the last reader’s bookmark.'],
  ['Zoe',39,-205.7,'This field guide is full of little drawings. Half of them are mine.'],
  ['Lou',211.1,-130.7,'I’m rereading the same problem. I’m sure there’s a shorter proof.',true],
  ['Val',-238.5,103.6,'I’ve been collecting poems about water. The lake gives me ideas.'],
  ['Pia',52.2,15.3,'This bench is a wonderful place to catch up on the campus paper.']
];
const sq=(x,z)=>x*x+z*z;
const clamp=x=>Math.max(0,Math.min(1,x));
const groupsAt=(x,z,world)=>!world.treeTops?.some(([u,,v])=>sq(x-u,z-v)<1.9**2);
function roster(world,geo){
  const free=world.canWalk??(()=>true),ground=world.groundHeight??(()=>0);
  const all=campusRoutines(geo,free,ground);
  for(const [name,x,z,greeting,faculty] of readers){
    const bench=world.benches?.find(b=>sq(x-b.x,z-b.z)<.6**2);
    if(!bench)continue;
    // Read at one end. The middle remains open for a visitor to sit alongside.
    const [cx,cz]=seatedPoint(bench);
    const side=[.66,-.66].find(d=>free(cx+d*Math.cos(bench.angle),cz-d*Math.sin(bench.angle)));
    if(!side)continue;
    const px=cx+side*Math.cos(bench.angle),pz=cz-side*Math.sin(bench.angle);
    if(!free(px,pz))continue;
    all.push({id:'reader-'+name,activity:'read',name,x:px,y:bench.y,z:pz,bench,facing:bench.angle,greeting,faculty});
  }
  if(study.every(([,x,z])=>free(x,z)&&groupsAt(x,z,world))){
    for(const [name,x,z,greeting,faculty] of study){
      all.push({id:'study-'+name,activity:'talk',name,x,y:ground(x,z),z,greeting,faculty,facing:Math.atan2(-50-x,16-z)});
    }
  }
  for(const p of all){
    // Keep the same identity even when the map has fewer bench sites.
    const index=[...p.name].reduce((n,c)=>n+c.charCodeAt(0),0);
    p.index=index;p.role=p.faculty?'professor':'student';
    if(p.id==='quad'){
      p.role='local';p.sprintComment='Late for class? I’ll hold the door!';
    }
    p.year=p.role==='student'?2027+index%4:null;
    p.colour=classColour(p.year)?.hex??(p.faculty?'#36575e':'#ba6840');
    p.pace=1.04+(index*7%11)*.047;
    p.speed=0;p.opacity=0;p.waving=false;p.waveLeft=0;
    if(p.path)followWay(p,0,false);
    p.heading=p.facing;
    p.homeX=p.x;p.homeZ=p.z;p.homeY=p.y;
    p.avoidX=0;p.avoidZ=0;p.passSide=0;
  }
  return all;
}

// Keep a separate displacement from the path sample. Do not reroute a
// rider or move a group's meeting place when someone walks through it.
function stepAside(person,player,dt,world){
  const p=person,walking=!!p.path;
  if(!walking){p.x=p.homeX;p.z=p.homeZ;p.y=p.homeY;}
  const dx=p.x-player.x,dz=p.z-player.z,d=Math.hypot(dx,dz);
  if(d>2.6){p.passSide=p.avoidX=p.avoidZ=0;return;}
  let x=0,z=0;
  const radius=p.activity==='ride'||player.riding?1.08:.8;
  if(walking){
    const a=Math.cos(p.facing),b=-Math.sin(p.facing),side=a*dx+b*dz;
    // Pick one side for the entire pass, even if the player crosses the centreline.
    if(!p.passSide&&d<radius+1)p.passSide=side<0?-1:1;
    const amount=Math.max(0,radius-Math.abs(side))*clamp((radius+1-d)/.97);
    x=p.passSide*a*amount;z=p.passSide*b*amount;
  }else if(d<radius){
    const amount=radius-d;
    x=amount*(d>.025?dx/d:-Math.sin(p.facing));
    z=amount*(d>.025?dz/d:-Math.cos(p.facing));
  }
  const t=dt===0?1:1-Math.exp(-17*dt);
  let ox=p.avoidX+(x-p.avoidX)*t,oz=p.avoidZ+(z-p.avoidZ)*t;
  // A wall or abrupt drop always takes priority over giving way.
  while(Math.hypot(ox,oz)>.005){
    const px=p.x+ox,pz=p.z+oz,y=world.groundHeight?.(px,pz)??p.y;
    if(Math.abs(y-p.y)<.28&&world.canWalk?.(px,pz)!==false){
      p.x=px;p.z=pz;p.y=y;p.avoidX=ox;p.avoidZ=oz;return;
    }
    ox*=.5;oz*=.5;
  }
  p.avoidX=p.avoidZ=0;
}

export function createPopulation(world,geo){
  let pool,people=[],level='quiet',phase='day',hour,season='summer',wet=false,snow=false,wasWaving=false;
  function setTime(next,conditions={}){
    phase=next;hour=conditions.hour;season=conditions.season??season;
    const weather=conditions.weather;
    wet=Boolean(weather?.kind);
    snow=weather?.kind==='snow'||weather?.ground==='snow'||weather?.ground==='after-snow';
  }
  function setLevel(value){
    if(!['off','quiet','lively'].includes(value))return;
    level=value;
    if(value==='off')people=[];
  }
  function update(delta,elapsed,player={}){
    if(level==='off'||player.celebrating||hour<5||hour>=23){people=[];wasWaving=false;return;}
    if(player.active===false||!Number.isFinite(player.x)||!Number.isFinite(player.z))return;
    pool??=roster(world,geo);
    const calm=Boolean(player.reducedMotion),dt=Math.min(.1,Math.max(delta,0));
    const dark=phase==='night',late=dark||phase==='dusk'||hour>=19||hour<7;
    const cap=dark?2:level==='quiet'||world.quality==='low'?5:8;
    const cold=season==='winter'||season==='autumn'||wet||snow;
    const close=[];
    for(const p of pool){
      p.waveLeft=Math.max(0,p.waveLeft-dt);
      p.waving=p.waveLeft>0;
      const reading=p.activity==='read',group=p.activity==='talk',bike=p.activity==='ride';
      if((group||reading)&&(late||wet||snow))continue;
      if(bike&&(wet||snow||dark))continue;
      if(dark&&!['quad','library','severance','wang','science'].includes(p.id))continue;
      if(level==='quiet'&&p.id==='study-Liv')continue;
      if(p.path){
        // Slow for someone in the way. A passing visitor can always keep
        // going, and a walker can pause and turn to answer a wave.
        const dx=player.x-p.x,dz=player.z-p.z;
        const ahead=dx*Math.sin(p.facing)+dz*Math.cos(p.facing);
        const yielding=ahead>0&&ahead<(bike?3.2:1.85)&&Math.abs(dx*Math.cos(p.facing)-dz*Math.sin(p.facing))<.85;
        followWay(p,calm?0:dt,yielding||p.waving);
      }
      if(!reading)stepAside(p,player,calm?0:dt,world);
      const distance=Math.hypot(p.x-player.x,p.z-player.z);
      if(distance>90)continue;
      p.distanceToPlayer=distance;
      // Keep a distant passerby in view until another is appreciably
      // closer, to avoid swapping them back and forth at the draw limit.
      p.priority=distance-(distance>20&&people.includes(p)?4:0);
      p.opacity=calm?1:clamp((90-distance)/16);
      p.cold=cold;
      close.push(p);
    }
    close.sort((a,b)=>a.priority-b.priority);
    const selected=[];
    for(const p of close){
      if(selected.length>=cap)break;
      if(p.distanceToPlayer>5&&selected.some(other=>sq(other.x-p.x,other.z-p.z)<.9**2))continue;
      selected.push(p);
    }
    people=selected;
    // Take turns. When the group is smaller, leave a little more time
    // between speakers. A wave from the visitor interrupts the discussion.
    const group=people.filter(p=>p.activity==='talk').sort((a,b)=>a.index-b.index);
    const beat=elapsed/3.4;
    for(let i=0;i<group.length;i++)group[i].talking=!calm&&Math.floor(beat)%group.length===i?
      Math.sin(Math.PI*(beat%1)):0;
    const answer=player.waving&&!wasWaving&&people.find(p=>p.distanceToPlayer<9);
    wasWaving=player.waving;
    for(const p of people){
      if(p===answer){p.waveLeft=1.85;p.waving=true;}
      p.wave=p.waving?1-p.waveLeft/1.85:undefined;
      const turnToPlayer=p.waving&&p.activity!=='ride'&&p.activity!=='read';
      const yaw=turnToPlayer?Math.atan2(player.x-p.x,player.z-p.z):p.facing;
      const turn=Math.atan2(Math.sin(yaw-p.heading),Math.cos(yaw-p.heading));
      p.heading+=turn*(calm?1:1-Math.exp(-9*dt));
    }
  }
  return {update,setTime,setLevel,get people(){return people;},dispose(){pool=null;people=[];}};
}
