// Other visitors walking the campus at the same time, drawn as explorers in their own outfits.
// One WebSocket to the shared room carries fourteen numbers per update and nothing else. A visitor
// alone sends nothing; one with company sends only while moving, at the pace the room sets, plus
// one last state on stopping. Every failure is quiet: the others fade and the walk carries on.
import * as THREE from '../../../dist/vendor/three.module.min.js';
import {createFigure} from '../../../dist/explorer.js';
import {createCycle} from '../../../dist/explorer-bike.js';
import {encodeState,readState,outfitFrom,modes} from './visitors-protocol.js';
import {sampleTrack,renderDelay,silent} from './visitors-motion.js';

// A figure is some sixty meshes, so only the nearest few within sight are drawn.
const drawLimit=8,drawRange=160,trackLength=6;
const minute=60000;

export function createVisitors({address,scene,ground=()=>null,calm=()=>false,open=url=>new WebSocket(url),clock=()=>performance.now()}){
  const group=new THREE.Group();group.name='Other visitors';scene.add(group);
  const peers=new Map(),stats={sent:0,received:0,connections:0};
  let ws=null,timer=0,backoff=30000,enabled=false,present=false,resumeAt=0;
  let count=0,pace=500,owed=false,due=0,lastLook='',wasMoving=false,sentAway=true,local=null,openedAt=0;

  const ready=()=>ws?.readyState===1&&pace>0&&count>1;
  function send(state){
    try{ws.send(encodeState(state));stats.sent++;}catch{}
  }
  function forget(peer){
    peer.figure?.dispose();peer.cycle?.dispose();peers.delete(peer.id);
  }
  function clear(){for(const peer of [...peers.values()])forget(peer);}
  function hear(id,s){
    let peer=peers.get(id);
    if(!peer)peers.set(id,peer={id,track:[],alpha:0,fading:false,look:'',figure:null,cycle:null,hidden:0});
    peer.track.push({t:clock()/1000,s});
    if(peer.track.length>trackLength)peer.track.shift();
    peer.heard=clock()/1000;peer.fading=false;
  }
  function schedule(wait){
    clearTimeout(timer);
    // A quarter either way, so a room that drops everyone is not rejoined by everyone at once.
    if(enabled)timer=setTimeout(connect,wait*(.75+Math.random()*.5));
  }
  function connect(){
    clearTimeout(timer);
    if(!enabled||ws)return;
    const wait=resumeAt-Date.now();
    if(wait>0){timer=setTimeout(connect,wait);return;}
    try{ws=open(address);}catch{ws=null;schedule(backoff);backoff=Math.min(backoff*2,30*minute);return;}
    stats.connections++;openedAt=clock();
    const socket=ws;
    socket.onerror=()=>{};
    socket.onmessage=event=>{if(socket===ws)receive(event.data);};
    socket.onclose=event=>{
      if(socket!==ws)return;
      ws=null;count=0;
      for(const peer of peers.values())peer.fading=true;
      // A connection that held for a minute starts the back-off over; a refusal or a quick drop doubles it.
      if(clock()-openedAt>minute)backoff=30000;
      if(event.code===1008)return;
      if(event.code===4001){schedule(10*minute);return;}
      schedule(backoff);backoff=Math.min(backoff*2,30*minute);
    };
  }
  function disconnect(){
    clearTimeout(timer);
    const socket=ws;ws=null;count=0;
    if(socket)try{socket.close(1000);}catch{}
  }
  function receive(text){
    let message;
    try{message=JSON.parse(text);}catch{return;}
    stats.received++;
    if(message.t==='hi'){
      count=message.n;pace=message.ms;
      for(const {id,s} of message.others||[]){const clean=readState(JSON.stringify(s));if(clean)hear(id,clean);}
      owed=count>1;
    }else if(message.t==='n'){
      // Someone arrived while this visitor was alone: they need one state to see where we stand.
      if(message.n>1&&count<=1)owed=true;
      count=message.n;
    }else if(message.t==='p'){
      pace=message.ms;
      if(!pace){
        // The day's budget is spent. Leave, and come back a little after midnight UTC.
        disconnect();for(const peer of peers.values())peer.fading=true;
        resumeAt=Math.ceil(Date.now()/86400000)*86400000+Math.random()*15*minute;
        connect();
      }
    }else if(message.t==='s'){
      const clean=readState(JSON.stringify(message.s));
      if(clean&&typeof message.id==='string')hear(message.id,clean);
    }else if(message.t==='x'){
      const peer=peers.get(message.id);if(peer)peer.fading=true;
    }
  }
  // Called with the game's state several times a second while walking.
  function report(state){
    local=state;
    if(!ready())return;
    const mode=state.swimming?modes.swim:state.riding?modes.ride:modes.walk;
    const speed=Math.abs(state.speed||0),moving=speed>.15;
    const look=mode+JSON.stringify(state.outfit);
    const now=clock();
    if(owed||sentAway||look!==lastLook||moving&&now>=due||!moving&&wasMoving){
      send({x:state.x,y:state.y,z:state.z,heading:state.facing,speed:moving?speed:0,mode,outfit:state.outfit});
      // Due times step by the pace rather than from each send, so the game's report interval does
      // not round two a second down to one every 0.6 s; a long gap starts the steps again.
      due=now-due<pace?due+pace:now+pace;
      owed=sentAway=false;lastLook=look;wasMoving=moving;
    }
  }
  function setPresent(on){
    present=on;group.visible=on;
    // Going indoors or back to the title is one message, sent only if somebody is there to see it.
    if(!on&&!sentAway&&local&&ready()){
      send({x:local.x,y:local.y,z:local.z,heading:local.facing,speed:0,mode:modes.away,outfit:local.outfit});
      sentAway=true;wasMoving=false;
    }
  }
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
  const at=new THREE.Vector3();
  function update(dt){
    if(!present||!peers.size)return;
    const now=clock()/1000,delay=renderDelay(pace),still=calm();
    const drawn=[];
    for(const peer of [...peers.values()]){
      const s=sampleTrack(peer.track,now-delay);
      if(!s){forget(peer);continue;}
      if(!peer.fading&&silent(s,now-peer.heard,pace))peer.fading=true;
      peer.target=peer.fading?0:1;
      peer.opacity=Math.max(0,Math.min(1,(peer.opacity??0)+Math.sign(peer.target-(peer.opacity??0))*dt*1.5));
      if(peer.fading&&peer.opacity<=0){forget(peer);continue;}
      peer.sample=s;
      const away=s.m===modes.away,far=local?Math.hypot(s.x-local.x,s.z-local.z):0;
      if(!away&&far<drawRange)drawn.push([far,peer]);
      else hide(peer);
    }
    drawn.sort((a,b)=>a[0]-b[0]);
    drawn.slice(drawLimit).forEach(([,peer])=>hide(peer));
    for(const [,peer] of drawn.slice(0,drawLimit))draw(peer,dt,still);
  }
  function hide(peer){
    if(peer.figure)peer.figure.root.visible=false;
    if(peer.cycle)peer.cycle.root.visible=false;
  }
  function draw(peer,dt,still){
    const s=peer.sample,last=peer.track[peer.track.length-1].s,look=last.slice(6).join();
    if(!peer.figure){peer.figure=createFigure(outfitFrom(last));group.add(peer.figure.root);peer.alpha=1;peer.look=look;}
    else if(peer.look!==look){peer.figure.wear(outfitFrom(last));peer.look=look;peer.alpha=-1;}
    const figure=peer.figure,riding=s.m===modes.ride,swimming=s.m===modes.swim;
    // Stood on the ground as this page works it out, so nobody floats over a step the other page smoothed.
    let y=s.y;
    if(!swimming){const g=ground(s.x,s.z,s.y+.6);if(Number.isFinite(g)&&Math.abs(g-s.y)<4)y=g;}
    at.set(s.x,y,s.z);
    figure.root.visible=true;
    if(riding){
      if(!peer.cycle){peer.cycle=createCycle();group.add(peer.cycle.root);peer.alpha=-1;}
      peer.cycle.glide(dt,at,s.h,s.v);
      figure.root.position.copy(at);figure.root.rotation.copy(peer.cycle.root.rotation);
      figure.pose(dt,{riding:true,speed:s.v,crank:peer.cycle.crank,calm:still});
    }else{
      if(peer.cycle)peer.cycle.root.visible=false;
      figure.root.position.copy(at);figure.root.rotation.set(0,s.h,0);
      figure.pose(dt,{speed:s.v,swimming,calm:still});
    }
    setAlpha(peer,peer.opacity);
  }
  return {
    report,update,setPresent,
    setEnabled(on){
      enabled=on;
      if(on){backoff=30000;connect();}
      else{disconnect();clear();}
    },
    get count(){return count;},get pace(){return pace;},get stats(){return {...stats,peers:peers.size};},
    dispose(){enabled=false;disconnect();clear();group.removeFromParent();}
  };
}
