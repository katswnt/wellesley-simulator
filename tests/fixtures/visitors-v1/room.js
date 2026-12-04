// The visitors client and room exactly as they shipped in b1000dd (protocol 1), kept so the tests can
// prove a page from before names and waves still works with the new room, and the other way round.
// Only the import paths are changed. Do not edit.
// The one room every visitor shares. Sockets are accepted through the Hibernation API, so the
// room sleeps, and costs nothing, while nobody is moving. Everything a socket needs survives a
// sleep in its attachment: its id, its last state, its message count and its rate-limit bucket.
// Nothing here logs, and nothing about a visitor is ever written to storage.
import {readState,paceFor,spend,utcDay,dailyBudget} from './visitors-protocol.js';

export const roomCap=60;
// The day's count is written every so many messages, and when a socket closes, so a sleep or a
// restart loses at most this many. Rows written are capped too, at 100,000 a day.
const persistEvery=200;
const OPEN=1;

function newId(){
  return Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>(b%36).toString(36)).join('');
}

export const makeRoom=Base=>class Room extends Base{
  constructor(ctx,env){
    super(ctx,env);
    this.ctx=ctx;this.env=env;
    this.budget=Number(env?.DAILY_BUDGET)||dailyBudget;
    const saved=ctx.storage.kv.get('budget');
    const today=utcDay(Date.now());
    this.day=saved?.day===today?saved.day:today;
    this.used=saved?.day===today?saved.used:0;
    this.pace=paceFor(this.used,this.budget);
  }
  open(){return this.ctx.getWebSockets().filter(ws=>ws.readyState===OPEN);}
  broadcast(text,except){for(const ws of this.open())if(ws!==except)try{ws.send(text);}catch{}}
  persist(){this.ctx.storage.kv.put('budget',{day:this.day,used:this.used});}
  // Counts one request against the day, and tells everyone when the pace changes.
  count(){
    const today=utcDay(Date.now());
    if(today!==this.day){this.day=today;this.used=0;}
    this.used++;
    if(this.used%persistEvery===0)this.persist();
    const pace=paceFor(this.used,this.budget);
    if(pace!==this.pace){this.pace=pace;this.persist();this.broadcast(JSON.stringify({t:'p',ms:pace}));}
  }
  async fetch(request){
    const [client,server]=Object.values(new WebSocketPair());
    if(!this.join(server)){
      // Over the cap the socket is opened only to say so, then closed: the page waits a long while before trying again.
      server.accept();server.close(4001,'full');
    }
    return new Response(null,{status:101,webSocket:client});
  }
  // Returns false when the room is full.
  join(ws){
    this.count();
    const here=this.open();
    if(here.length>=roomCap)return false;
    const id=newId();
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({id,s:null,c:0,k:null,t:null});
    const others=here.map(other=>other.deserializeAttachment()).filter(a=>a?.s).map(a=>({id:a.id,s:a.s}));
    ws.send(JSON.stringify({t:'hi',id,n:here.length+1,ms:this.pace,others}));
    this.broadcast(JSON.stringify({t:'n',n:here.length+1}),ws);
    return true;
  }
  webSocketMessage(ws,message){
    this.count();
    const a=ws.deserializeAttachment();
    if(!a)return ws.close(1008,'rules');
    // A visitor told to stop who keeps sending, one who floods, or one who sends anything but
    // fourteen numbers is cut off.
    const state=this.pace&&spend(a,Date.now())?readState(message):null;
    if(!state){this.drop(ws,a);return ws.close(1008,'rules');}
    a.s=state;a.c++;
    ws.serializeAttachment(a);
    this.broadcast('{"t":"s","id":"'+a.id+'","s":'+JSON.stringify(state)+'}',ws);
  }
  drop(ws,a=ws.deserializeAttachment()){
    if(!a||a.gone)return;
    a.gone=true;try{ws.serializeAttachment(a);}catch{}
    this.persist();
    const left=this.open().filter(other=>other!==ws);
    this.broadcast(JSON.stringify({t:'x',id:a.id}),ws);
    this.broadcast(JSON.stringify({t:'n',n:left.length}),ws);
  }
  webSocketClose(ws,code){
    this.drop(ws);
    try{ws.close(code>=1000&&code<5000&&![1004,1005,1006,1015].includes(code)?code:1000);}catch{}
  }
  webSocketError(ws){this.drop(ws);}
};
