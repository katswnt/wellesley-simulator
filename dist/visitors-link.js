// The page's one connection to the room, with nothing to draw: it is loaded on the title screen so
// the head count can show there, and the explorers (visitors.js) hang off it once the campus loads.
// It sends fourteen numbers per update only while moving with company, one wave when asked, and
// the visitor's chosen name once per connection (and again only if it changes), the carillon's
// bells as they are played, and only when somebody else is there to see or hear it. Every failure is quiet: the others fade and the walk carries on.
import {encodeState,readState,modes,protocolVersion,encodeWave,encodeName,waveGap,nameGap,encodeBells,encodeTune,checkBells,checkTune,phraseMs,phraseStrikes} from './visitors-protocol.js';

// The name rules carry a word list (obscenity, some 13 KB), so they load only once a name is in
// play: this visitor's own, when there is somebody to send it to, or another visitor's, when it arrives.
let rules=null,loading=null;
export function loadNameRules(){
  return loading??=import('./visitor-names.js').then(module=>rules=module);
}
export const nameRulesLoaded=()=>rules!==null;

const minute=60000;
const goodId=id=>typeof id==='string'&&id.length>0&&id.length<=16;

// status is one of: off, connecting, connected, retrying, full, limit (the day's allowance is
// spent) or refused (the room cut this page off for breaking its rules).
export function createVisitorLink({address,open=url=>new WebSocket(url),clock=()=>performance.now(),
  onCount=()=>{},onStatus=()=>{},later=(f,ms)=>setTimeout(f,ms),cancel=id=>clearTimeout(id)}){
  const listeners=new Set(),known=new Map(),stats={sent:0,received:0,connections:0};
  let ws=null,timer=0,backoff=30000,enabled=false,resumeAt=0,status='off';
  let count=0,pace=500,owed=false,due=0,lastLook='',wasMoving=false,sentAway=true,local=null,openedAt=0;
  // What the room has been told this connection, and when; version 1 rooms are told neither.
  let version=1,generation=0,wanted=null,myName=null,roomName=null,nameAt=-Infinity,nameTimer=0,waveAt=-Infinity;
  // The phrase of bells being gathered, its first strike's time, and the tune waiting to be told.
  let phrase=null,phraseAt=0,phraseTimer=0,tuneWanted=null,tuneAt=-Infinity,tuneTimer=0;

  const emit=(...args)=>{for(const listener of listeners)listener(...args);};
  const company=()=>ws?.readyState===1&&count>1;
  const ready=()=>company()&&pace>0;
  function setStatus(next){if(status!==next){status=next;onStatus(next);}}
  function setCount(n){count=n;onCount(ws?count:0);if(count>1)sendName();}
  function send(text){
    try{ws.send(text);stats.sent++;return true;}catch{return false;}
  }
  function sendState(state){send(encodeState(state));}
  // The chosen name goes once a connection has company, and again only when it changes, never
  // more than once every ten seconds: a quicker change waits, and only the latest is sent.
  function sendName(){
    cancel(nameTimer);nameTimer=0;
    if(!ready()||version<2)return;
    if(wanted&&!rules){const at=generation;loadNameRules().then(()=>{if(at===generation)sendName();},()=>{});return;}
    myName=wanted&&rules.cleanName(wanted);
    if(myName===roomName)return;
    const wait=nameAt+nameGap-clock();
    if(wait>0){nameTimer=later(sendName,wait+50);return;}
    if(send(encodeName(myName))){roomName=myName;nameAt=clock();}
  }
  function schedule(wait){
    cancel(timer);
    // A quarter either way, so a room that drops everyone is not rejoined by everyone at once.
    if(enabled)timer=later(connect,wait*(.75+Math.random()*.5));
  }
  function lose(){
    generation++;known.clear();emit('lost');
  }
  function connect(){
    cancel(timer);
    if(!enabled||ws)return;
    const wait=resumeAt-Date.now();
    if(wait>0){timer=later(connect,wait);return;}
    if(status!=='retrying'&&status!=='full')setStatus('connecting');
    // ?v=2 tells the room this page understands names and waves; an older room ignores it.
    try{ws=open(address+(address.includes('?')?'&':'?')+'v='+protocolVersion);}catch{ws=null;setStatus('retrying');schedule(backoff);backoff=Math.min(backoff*2,30*minute);return;}
    stats.connections++;openedAt=clock();
    version=1;generation++;roomName=null;nameAt=-Infinity;waveAt=-Infinity;
    const socket=ws;
    socket.onerror=()=>{};
    socket.onmessage=event=>{if(socket===ws)receive(event.data);};
    socket.onclose=event=>{
      if(socket!==ws)return;
      ws=null;setCount(0);lose();
      // A connection that held for a minute starts the back-off over; a refusal or a quick drop doubles it.
      if(clock()-openedAt>minute)backoff=30000;
      if(event.code===1008){setStatus('refused');return;}
      if(event.code===4001){setStatus('full');schedule(10*minute);return;}
      setStatus('retrying');schedule(backoff);backoff=Math.min(backoff*2,30*minute);
    };
  }
  // Bells go only to a room that knows them, with somebody in it to hear.
  const bellsHeard=()=>ready()&&version>=3;
  function sendPhrase(){
    cancel(phraseTimer);phraseTimer=0;
    const strikes=phrase;phrase=null;
    if(strikes&&bellsHeard())send(encodeBells(strikes));
  }
  // A tune is told at most once a phrase; a quicker change waits, and only the latest is sent.
  function sendTune(){
    cancel(tuneTimer);tuneTimer=0;
    if(tuneWanted===null||!bellsHeard()){tuneWanted=null;return;}
    const wait=tuneAt+phraseMs-clock();
    if(wait>0){tuneTimer=later(sendTune,wait);return;}
    if(send(encodeTune(tuneWanted)))tuneAt=clock();
    tuneWanted=null;
  }
  function disconnect(){
    cancel(timer);cancel(nameTimer);cancel(phraseTimer);cancel(tuneTimer);phrase=null;tuneWanted=null;
    const socket=ws;ws=null;setCount(0);
    if(socket)try{socket.close(1000);}catch{}
  }
  function hear(id,s){
    const peer=known.get(id)??{s:null,name:null};
    peer.s=s;known.set(id,peer);emit('state',id,s);
  }
  function name(id,v){
    if(typeof v==='string'&&v&&!rules){
      const at=generation;
      loadNameRules().then(()=>{if(at===generation)name(id,v);},()=>{});
      return;
    }
    const peer=known.get(id)??{s:null,name:null};
    peer.name=typeof v==='string'&&v?rules.cleanName(v):null;known.set(id,peer);emit('name',id,peer.name);
  }
  function receive(text){
    let message;
    try{message=JSON.parse(text);}catch{return;}
    if(!message||typeof message!=='object')return;
    stats.received++;
    if(message.t==='hi'){
      setStatus('connected');
      pace=message.ms;version=Number.isInteger(message.v)?message.v:1;
      for(const {id,s} of Array.isArray(message.others)?message.others:[]){const clean=readState(JSON.stringify(s));if(clean&&goodId(id))hear(id,clean);}
      for(const pair of Array.isArray(message.names)?message.names:[])if(Array.isArray(pair)&&goodId(pair[0]))name(pair[0],pair[1]);
      owed=message.n>1;
      setCount(message.n);
    }else if(message.t==='n'){
      // Someone arrived while this visitor was alone: they need one state to see where we stand.
      if(message.n>1&&count<=1)owed=true;
      if(Number.isInteger(message.n))setCount(message.n);
    }else if(message.t==='p'){
      pace=message.ms;
      if(!pace){
        // The day's budget is spent. Leave, and come back a little after midnight UTC.
        disconnect();lose();setStatus('limit');
        resumeAt=Math.ceil(Date.now()/86400000)*86400000+Math.random()*15*minute;
        connect();
      }
    }else if(message.t==='s'){
      const clean=readState(JSON.stringify(message.s));
      if(clean&&goodId(message.id))hear(message.id,clean);
    }else if(message.t==='x'){
      if(goodId(message.id)){known.delete(message.id);emit('leave',message.id);}
    }else if(message.t==='w'){
      if(goodId(message.id))emit('wave',message.id);
    }else if(message.t==='nm'){
      if(goodId(message.id))name(message.id,message.v);
    }else if(message.t==='b'){
      const strikes=checkBells(message.n);
      if(strikes&&goodId(message.id))emit('bells',message.id,strikes);
    }else if(message.t==='tn'){
      const tune=checkTune(message.v);
      if(tune!==null&&goodId(message.id))emit('tune',message.id,tune);
    }
  }
  // Called with the game's state several times a second while walking.
  function report(state){
    local=state;
    if(!ready())return;
    const mode=state.swimming?modes.swim:state.riding?modes.ride:modes.walk;
    const speed=Math.abs(state.speed||0),moving=speed>.15;
    // Sitting and standing change position even with no intervening steps.
    const look=mode+JSON.stringify(state.outfit)+(state.seated?'/seat':'');
    const now=clock();
    if(owed||sentAway||look!==lastLook||moving&&now>=due||!moving&&wasMoving){
      sendState({x:state.x,y:state.y,z:state.z,heading:state.facing,speed:moving?speed:0,mode,outfit:state.outfit});
      // Due times step by the pace rather than from each send, so the game's report interval does
      // not round two a second down to one every 0.6 s; a long gap starts the steps again.
      due=now-due<pace?due+pace:now+pace;
      owed=sentAway=false;lastLook=look;wasMoving=moving;
    }
  }
  function setPresent(on){
    // Going indoors or back to the title is one message, sent only if somebody is there to see it.
    if(!on&&!sentAway&&local&&ready()){
      sendState({x:local.x,y:local.y,z:local.z,heading:local.facing,speed:0,mode:modes.away,outfit:local.outfit});
      sentAway=true;wasMoving=false;
    }
  }
  return {
    report,setPresent,
    // True when the wave may start: at most one every two seconds. It reaches the room only when
    // somebody else is there to see it and the room understands waves.
    wave(){
      const now=clock();
      if(now-waveAt<waveGap)return false;
      waveAt=now;
      if(ready()&&version>=2)send(encodeWave());
      return true;
    },
    setName(next){wanted=typeof next==='string'&&next.trim()?next:null;sendName();},
    // A bell struck at the console, by its place in the carillon (0 is the bourdon). The first
    // strike opens a phrase; the phrase goes when it is full or `phraseMs` after it opened.
    ring(bell){
      if(!bellsHeard()||!Number.isInteger(bell))return;
      const now=clock();
      if(!phrase){phrase=[];phraseAt=now;phraseTimer=later(sendPhrase,phraseMs);}
      phrase.push([bell,Math.min(phraseMs,Math.round(now-phraseAt))]);
      if(phrase.length>=phraseStrikes)sendPhrase();
    },
    // A tune from the console's list starting, by its id, or '' when it is stopped.
    playTune(id){
      if(!bellsHeard())return;
      tuneWanted=id||'';sendTune();
    },
    // True when bells rung here reach somebody: the console says so.
    get heard(){return bellsHeard();},
    setEnabled(on){
      enabled=on;
      if(on){backoff=30000;connect();}
      else{disconnect();lose();setStatus('off');}
    },
    subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    // The others the room has told this page about: id → {s, name}.
    get known(){return known;},
    get count(){return ws?count:0;},get pace(){return pace;},get status(){return status;},get version(){return version;},
    get stats(){return {...stats};},
    dispose(){enabled=false;disconnect();listeners.clear();known.clear();}
  };
}
