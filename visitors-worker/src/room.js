// The one room every visitor shares. Sockets are accepted through the Hibernation API, so the
// room sleeps, and costs nothing, while nobody is moving. Everything a socket needs survives a
// sleep in its attachment: its id, its last state, its message count, its rate-limit bucket, the
// name its visitor chose (if any) and when it last waved or changed name.
// Nothing here logs, and nothing about a visitor is ever written to storage: a name lives only in
// that socket's attachment, in memory, and goes when the socket closes.
import {readMessage,paceFor,spend,utcDay,dailyBudget,protocolVersion,versionAsked,waveGap,nameGap,countGap,bellLimit} from '../../dist/visitors-protocol.js';
// The page's own name rules, the same file, so whatever the page refuses the room drops.
import {cleanName} from '../../dist/visitor-names.js';

export const roomCap=60;
// The day's count is written every so many messages, and when a socket closes, so a sleep or a
// restart loses at most this many. Rows written are capped too, at 100,000 a day.
const persistEvery=200;
const OPEN=1;

function newId(){
  return Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>(b%36).toString(36)).join('');
}

// `now` and `later` are the clock and timer; tests pass their own.
export const makeRoom=(Base,{now=()=>Date.now(),later=(f,ms)=>setTimeout(f,ms)}={})=>class Room extends Base{
  constructor(ctx,env){
    super(ctx,env);
    this.ctx=ctx;this.env=env;this.now=now;this.later=later;
    this.countDue=false;this.countSent=-Infinity;
    this.budget=Number(env?.DAILY_BUDGET)||dailyBudget;
    const saved=ctx.storage.kv.get('budget');
    const today=utcDay(this.now());
    this.day=saved?.day===today?saved.day:today;
    this.used=saved?.day===today?saved.used:0;
    this.pace=paceFor(this.used,this.budget);
  }
  open(){return this.ctx.getWebSockets().filter(ws=>ws.readyState===OPEN);}
  // The sockets still open, less any whose visitor is on the way out.
  here(){return this.open().filter(ws=>!ws.deserializeAttachment()?.gone);}
  // `from` sends only to pages that said on joining they speak that protocol or later: a page from
  // before names and waves is sent neither, and one from before the bells no bells.
  broadcast(text,except,from=1){
    for(const ws of this.open())if(ws!==except&&(from<=1||ws.deserializeAttachment()?.v>=from))try{ws.send(text);}catch{}
  }
  persist(){this.ctx.storage.kv.put('budget',{day:this.day,used:this.used});}
  // Counts one request against the day, and tells everyone when the pace changes.
  count(){
    const today=utcDay(this.now());
    if(today!==this.day){this.day=today;this.used=0;}
    this.used++;
    if(this.used%persistEvery===0)this.persist();
    const pace=paceFor(this.used,this.budget);
    if(pace!==this.pace){this.pace=pace;this.persist();this.broadcast(JSON.stringify({t:'p',ms:pace}));}
  }
  async fetch(request){
    const [client,server]=Object.values(new WebSocketPair());
    // A page that speaks a newer protocol says so in the address (…/room?v=3). Silence means an older page.
    const version=versionAsked(new URL(request.url).searchParams.get('v'));
    if(!this.join(server,version)){
      // Over the cap the socket is opened only to say so, then closed: the page waits a long while before trying again.
      server.accept();server.close(4001,'full');
    }
    return new Response(null,{status:101,webSocket:client});
  }
  // Returns false when the room is full.
  join(ws,version=1){
    this.count();
    const here=this.open();
    if(here.length>=roomCap)return false;
    const id=newId();
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({id,s:null,c:0,k:null,t:null,v:version,n:null,w:null,nt:null});
    const present=here.map(other=>other.deserializeAttachment()).filter(a=>a&&!a.gone);
    const others=present.filter(a=>a.s).map(a=>({id:a.id,s:a.s}));
    // A newcomer learns the names of everybody already here, standing or not yet seen.
    // An older page is greeted exactly as before.
    const hello={t:'hi',id,n:here.length+1,ms:this.pace,others};
    if(version>=2)Object.assign(hello,{v:protocolVersion,names:present.filter(a=>a.n).map(a=>[a.id,a.n])});
    ws.send(JSON.stringify(hello));
    this.headCount(ws);
    return true;
  }
  // Everyone is told how many are here when that changes, at most once a second: a burst of
  // arrivals and departures becomes one notice, sent once the second is up, with the count as it
  // then stands. Outgoing messages are free; this costs the room no requests.
  headCount(except){
    if(this.countDue)return;
    const wait=this.countSent+countGap-this.now();
    if(wait<=0){
      // A first visitor arriving to an empty room has nobody to tell, and does not use up the second.
      const here=this.here();
      if(here.some(ws=>ws!==except)){this.countSent=this.now();this.broadcast(JSON.stringify({t:'n',n:here.length}),except);}
      return;
    }
    this.countDue=true;
    this.later(()=>{
      this.countDue=false;this.countSent=this.now();
      this.broadcast(JSON.stringify({t:'n',n:this.here().length}));
    },wait);
  }
  webSocketMessage(ws,message){
    this.count();
    const a=ws.deserializeAttachment();
    if(!a)return ws.close(1008,'rules');
    // A visitor told to stop who keeps sending, one who floods, or one who sends anything but
    // fourteen numbers, a wave or a name is cut off.
    const now=this.now();
    // Bells and tunes draw on their own allowance, kept beside the walking one, so a visitor who
    // plays while walking is not mistaken for a flood.
    const read=this.pace?readMessage(message):null;
    const bell=read&&(read.t==='b'||read.t==='tn');
    const allowed=read&&(bell?(a.bk??={},spend(a.bk,now,bellLimit)):spend(a,now));
    if(!read||!allowed||bell&&a.v<3){this.drop(ws,a);return ws.close(1008,'rules');}
    if(read.t==='s'){
      a.s=read.s;a.c++;
      ws.serializeAttachment(a);
      this.broadcast('{"t":"s","id":"'+a.id+'","s":'+JSON.stringify(read.s)+'}',ws);
    }else if(read.t==='w'){
      // A wave carries nothing; the room says only who waved, and only to the others.
      if(now-(a.w??-Infinity)<waveGap){ws.serializeAttachment(a);return;}
      a.w=now;ws.serializeAttachment(a);
      this.broadcast('{"t":"w","id":"'+a.id+'"}',ws,2);
    }else if(read.t==='b'){
      // Bells say only which bells, when, and who rang them, and go only to pages that know bells.
      ws.serializeAttachment(a);
      this.broadcast('{"t":"b","id":"'+a.id+'","n":'+JSON.stringify(read.n)+'}',ws,3);
    }else if(read.t==='tn'){
      ws.serializeAttachment(a);
      this.broadcast(JSON.stringify({t:'tn',id:a.id,v:read.v}),ws,3);
    }else{
      // A name too soon after the last is ignored. One that breaks the rules leaves its visitor unnamed.
      if(now-(a.nt??-Infinity)<nameGap){ws.serializeAttachment(a);return;}
      a.nt=now;
      const name=cleanName(read.v),changed=a.n!==name;
      a.n=name;ws.serializeAttachment(a);
      if(changed)this.broadcast(JSON.stringify({t:'nm',id:a.id,v:name}),ws,2);
    }
  }
  drop(ws,a=ws.deserializeAttachment()){
    if(!a||a.gone)return;
    a.gone=true;try{ws.serializeAttachment(a);}catch{}
    this.persist();
    this.broadcast(JSON.stringify({t:'x',id:a.id}),ws);
    this.headCount(ws);
  }
  webSocketClose(ws,code){
    this.drop(ws);
    try{ws.close(code>=1000&&code<5000&&![1004,1005,1006,1015].includes(code)?code:1000);}catch{}
  }
  webSocketError(ws){this.drop(ws);}
};
