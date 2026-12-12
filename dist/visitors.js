// Other visitors walking the campus at the same time, drawn as explorers in their own outfits, with
// the name each chose (if any) floating over their head, and waving when they wave. The connection
// is visitors-link.js; this file only draws what it hears.
import * as THREE from './vendor/three.module.min.js';
import {seatedPoint} from './bench-action.js';
import {createFigure} from './explorer.js';
import {createCycle} from './explorer-bike.js';
import {outfitFrom,modes} from './visitors-protocol.js';
import {sampleTrack,renderDelay,silent} from './visitors-motion.js';
import {createVisitorLink} from './visitors-link.js';
import {makeNameTag,labelOpacity,nameRange} from './visitor-label.js';

// A figure is some sixty meshes, so only the nearest few within sight are drawn.
const drawLimit=8,drawRange=160,trackLength=6,waveSeconds=2;

// The existing room rounds positions to centimetres and headings to milliradians.
// A sitter snaps to one specific point and direction. Match both, so a visitor
// who stops beside the seat stays standing. Older clients still see a walker.
export function seatLookup(benches){
  const seats=new Map();
  for(const bench of benches){
    const [x,z]=seatedPoint(bench);
    seats.set(Math.round(100*x)+','+Math.round(100*z),bench);
  }
  return s=>{
    if(s.v!==0||s.m!==modes.walk)return;
    const b=seats.get(Math.round(100*s.x)+','+Math.round(100*s.z));
    if(b&&Math.abs(s.y-b.y)<.016&&Math.cos(s.h-b.angle)>1-2e-7)return b;
  };
}

// Pass a link made on the title screen, or an address to make one here.
export function createVisitors({link:given,address,scene,camera=null,ground=()=>null,calm=()=>false,names=()=>true,
  benches=[],open,clock=()=>performance.now()}){
  const seatAt=seatLookup(benches);
  const link=given??createVisitorLink({address,open,clock});
  const group=new THREE.Group();group.name='Other visitors';scene.add(group);
  const peers=new Map();
  let present=false,local=null;

  function forget(peer){
    peer.figure?.dispose();peer.cycle?.dispose();peer.tag?.dispose();peers.delete(peer.id);
  }
  function clear(){for(const peer of [...peers.values()])forget(peer);}
  function peerFor(id){
    let peer=peers.get(id);
    if(!peer)peers.set(id,peer={id,track:[],alpha:0,fading:false,look:'',figure:null,cycle:null,hidden:0,name:link.known.get(id)?.name??null,tag:null,waved:-Infinity});
    return peer;
  }
  function hear(id,s){
    const peer=peerFor(id);
    peer.track.push({t:clock()/1000,s});
    if(peer.track.length>trackLength)peer.track.shift();
    peer.heard=clock()/1000;peer.fading=false;
  }
  function named(id,name){
    const peer=peers.get(id);
    if(!peer||peer.name===name)return;
    peer.name=name;peer.tag?.dispose();peer.tag=null;
  }
  const unsubscribe=link.subscribe((kind,id,value)=>{
    if(kind==='state')hear(id,value);
    else if(kind==='name')named(id,value);
    else if(kind==='wave'){const peer=peers.get(id);if(peer)peer.waved=clock()/1000;}
    else if(kind==='leave'){const peer=peers.get(id);if(peer)peer.fading=true;}
    else if(kind==='lost')for(const peer of peers.values())peer.fading=true;
  });
  // Whoever the room told the title screen about is drawn from the first frame.
  for(const [id,{s}] of link.known)if(s)hear(id,s);

  function setAlpha(peer,alpha){
    if(peer.alpha===alpha)return;
    const fade=alpha<1;
    for(const root of [peer.figure?.root,peer.cycle?.root])root?.traverse(node=>{
      if(!node.isMesh)return;
      const m=node.material;
      if(m.transparent!==fade){m.transparent=fade;m.needsUpdate=true;}
      m.opacity=alpha;
    });
    peer.alpha=alpha;
  }
  function update(dt){
    if(!present||!peers.size)return;
    const now=clock()/1000,delay=renderDelay(link.pace),still=calm();
    const drawn=[];
    for(const peer of [...peers.values()]){
      const s=sampleTrack(peer.track,now-delay);
      if(!s){forget(peer);continue;}
      if(!peer.fading&&silent(s,now-peer.heard,link.pace))peer.fading=true;
      peer.target=peer.fading?0:1;
      peer.opacity=Math.max(0,Math.min(1,(peer.opacity??0)+Math.sign(peer.target-(peer.opacity??0))*dt*1.5));
      if(peer.fading&&peer.opacity<=0){forget(peer);continue;}
      peer.sample=s;
      const away=s.m===modes.away,far=local?Math.hypot(s.x-local.x,s.z-local.z):0;
      peer.far=far;
      if(!away&&far<drawRange)drawn.push([far,peer]);
      else hide(peer);
    }
    drawn.sort((a,b)=>a[0]-b[0]);
    drawn.slice(drawLimit).forEach(([,peer])=>hide(peer));
    for(const [,peer] of drawn.slice(0,drawLimit))draw(peer,dt,still,now);
  }
  function hide(peer){
    if(peer.figure)peer.figure.root.visible=false;
    if(peer.cycle)peer.cycle.root.visible=false;
    if(peer.tag)peer.tag.sprite.visible=false;
  }
  const at=new THREE.Vector3();
  function draw(peer,dt,still,now){
    const s=peer.sample,last=peer.track[peer.track.length-1].s,look=last.slice(6).join();
    if(!peer.figure){peer.figure=createFigure(outfitFrom(last));group.add(peer.figure.root);peer.alpha=1;peer.look=look;}
    else if(peer.look!==look){peer.figure.wear(outfitFrom(last));peer.look=look;peer.alpha=-1;}
    const figure=peer.figure,riding=s.m===modes.ride,swimming=s.m===modes.swim;
    // Stood on the ground as this page works it out, so nobody floats over a step the other page smoothed.
    let y=s.y;
    if(!swimming){const g=ground(s.x,s.z,s.y+.6);if(Number.isFinite(g)&&Math.abs(g-s.y)<4)y=g;}
    const seat=seatAt(s);
    at.set(s.x,seat?.y??y,s.z);
    figure.root.visible=true;
    const waving=(now-peer.waved)/waveSeconds,wave=waving>=0&&waving<1?waving:undefined;
    if(riding){
      if(!peer.cycle){peer.cycle=createCycle();group.add(peer.cycle.root);peer.alpha=-1;}
      peer.cycle.glide(dt,at,s.h,s.v);
      figure.root.position.copy(at);figure.root.rotation.copy(peer.cycle.root.rotation);
      figure.pose(dt,{riding:true,speed:s.v,crank:peer.cycle.crank,calm:still,wave});
    }else{
      if(peer.cycle)peer.cycle.root.visible=false;
      figure.root.position.copy(at);figure.root.rotation.set(0,s.h,0);
      figure.pose(dt,{speed:s.v,swimming,calm:still,wave,
        seated:!!seat,seatHeight:seat?.height,table:seat?.kind==='picnic'});
    }
    setAlpha(peer,peer.opacity);
    // The name: made once, shown within forty metres, fading towards the edge of that.
    const shown=peer.name&&names()?labelOpacity(peer.far)*peer.opacity:0;
    if(shown>0){
      peer.tag??=makeNameTag(peer.name);
      if(!peer.tag.sprite.parent)group.add(peer.tag.sprite);
      peer.tag.sprite.position.set(at.x,at.y+(riding?2.35:swimming?.9:seat?seat.height+1.35:2.1),at.z);
      clearOwnHead(peer.tag);
      peer.tag.sprite.material.opacity=shown;peer.tag.sprite.visible=true;
    }else if(peer.tag)peer.tag.sprite.visible=false;
  }
  // The camera sits just behind this visitor's own explorer, so somebody standing straight ahead
  // has their label hidden behind our own head. Such a label is lifted until it clears it.
  const head=new THREE.Vector3(),side=new THREE.Vector3(),seen=new THREE.Vector3();
  function clearOwnHead(tag){
    if(!camera||!local)return;
    const sprite=tag.sprite;
    head.set(local.x,local.y+2,local.z);
    // A point a hat's width to the side, as the camera sees sideways.
    side.setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(.2).add(head).project(camera);
    head.project(camera);
    if(head.z>1||head.z<-1)return;
    const headHalf=Math.max(.02,Math.abs(side.x-head.x));
    const units=2*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);
    const labelHalf=sprite.scale.x/units/Math.max(.1,camera.aspect);
    for(let lift=0;lift<24;lift++){
      seen.copy(sprite.position).project(camera);
      if(seen.z>1||Math.abs(seen.x-head.x)>labelHalf+headHalf||seen.y>head.y+.03)return;
      // Below the top of our own head (bobble included) and overlapping it: up a little and look again.
      sprite.position.y+=.35;
    }
  }
  return {
    link,report(state){local=state;link.report(state);},update,
    setPresent(on){present=on;group.visible=on;link.setPresent(on);},
    setEnabled(on){link.setEnabled(on);if(!on)clear();},
    wave:()=>link.wave(),setName:name=>link.setName(name),
    // Where the others stand now, for stepping aside from someone already at the arrival point.
    positions(){
      return [...peers.values()].filter(p=>!p.fading&&p.track.length).map(p=>p.track[p.track.length-1].s)
        .filter(s=>s[5]!==modes.away).map(s=>({x:s[0],z:s[2]}));
    },
    get count(){return link.count;},get pace(){return link.pace;},
    get stats(){return {...link.stats,peers:peers.size};},
    nameRange,
    dispose(){unsubscribe();if(!given)link.dispose();clear();group.removeFromParent();}
  };
}
