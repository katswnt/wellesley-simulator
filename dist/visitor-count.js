// How many people have the simulator open and in view right now.
// Each visible tab tells /api/visitors it is here once a minute and is told the total.
// The id is random, made fresh on every page load and kept only in memory: it is not a cookie,
// is never stored, and says nothing about the person or the device.
// The trailing slash is the address vercel.json's `trailingSlash` settles on; without it every heartbeat is redirected first.
export const VISITORS_ENDPOINT='/api/visitors/';
export const BEAT_MS=60_000;
// Three failed heartbeats in a row and the tab stops asking until it is reloaded.
const MISSES_ALLOWED=3;

// The local preview server has no Functions, so there is nothing to ask.
const LOCAL=new Set(['','localhost','127.0.0.1','[::1]']);
export const countsVisitors=hostname=>!LOCAL.has(hostname);

// The one line that says how many are here, from whichever count is showing.
export function visitorLabel(count,locale){
  if(!Number.isSafeInteger(count)||count<1)return '';
  if(count===1)return 'You have the campus to yourself';
  const people=new Intl.PluralRules(locale).select(count)==='one'?'person':'people';
  return new Intl.NumberFormat(locale).format(count)+' '+people+' on campus now';
}

// Two counts can feed the line: the room's, which is the people this visitor could actually meet,
// while Other visitors is on and connected; otherwise this file's heartbeat count. One line shows,
// never both. When the room's count goes, the last number stays until the heartbeat has answered,
// so the line does not blink. The polite live region is told at most once every ten seconds.
export function createCountLine({labels,live,locale,now=()=>Date.now(),later=(f,ms)=>setTimeout(f,ms),cancel=id=>clearTimeout(id),quiet=10000}){
  let room=0,beat,shown=0,spokenAt=-Infinity,spoken='',timer=0;
  function speak(){
    cancel(timer);timer=0;
    const text=visitorLabel(shown,locale);
    if(!live||text===spoken)return;
    const wait=spokenAt+quiet-now();
    if(wait>0){timer=later(speak,wait);return;}
    spoken=text;spokenAt=now();live.textContent=text;
  }
  function render(){
    const next=room>0?room:beat===undefined?shown:beat>0?beat:0;
    if(next===shown)return;
    shown=next;
    const text=visitorLabel(shown,locale);
    for(const label of labels)if(label&&label.textContent!==text)label.textContent=text;
    speak();
  }
  return {
    // 0 when the room is off, unreachable or not yet answered.
    room(n){room=Number.isSafeInteger(n)&&n>0?n:0;render();},
    // The heartbeat's answer: a number, 0 for none this time, or null when this site has no count.
    beat(n){beat=n===null?0:n;render();},
    get shown(){return shown;}
  };
}

export function newVisitorId(){
  if(globalThis.crypto?.randomUUID)return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}

// One heartbeat. Resolves to the count, to 0 when no count came back,
// or to null when this deployment has no visitor count at all.
export async function sendBeat(id,{fetchImpl=globalThis.fetch,timeoutMs=8000}={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    const response=await fetchImpl(VISITORS_ENDPOINT,{
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id}),
      signal:controller.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
    });
    if(response.status===404||response.status===405||response.status===501)return null;
    const data=response.ok?await response.json():null;
    return Number.isSafeInteger(data?.count)&&data.count>0?data.count:0;
  }catch{
    return 0;
  }finally{
    clearTimeout(timer);
  }
}

// Keeps `labels` showing the count while the page is in view. A label is left empty whenever
// there is no count to show, and the stylesheet decides what an empty label looks like.
// With onCount, the count is handed over instead of written (0 for none, null for no count here).
export function createVisitorCount({labels=[],onCount,doc=document,hostname=location.hostname,beat=sendBeat,
  beacon=(url,body)=>navigator.sendBeacon?.(url,body),every=setInterval,cancel=clearInterval}={}){
  const show=count=>{
    if(onCount)return onCount(count);
    const text=visitorLabel(count);
    for(const label of labels)if(label)label.textContent=text;
  };
  let timer=null,misses=0,present=false,over=!countsVisitors(hostname);
  const id=over?'':newVisitorId();
  function stop(){
    over=true;cancel(timer);timer=null;show(onCount?null:0);
  }
  async function tick(){
    const count=await beat(id);
    // An answer that arrives after the tab was hidden is out of date; the next one replaces it.
    if(over||doc.hidden)return;
    if(count===null||(count===0&&++misses>=MISSES_ALLOWED))return stop();
    if(count){misses=0;present=true;}
    show(count);
  }
  function start(){
    if(over||timer!==null)return;
    tick();timer=every(tick,BEAT_MS);
  }
  function pause(){
    cancel(timer);timer=null;
    if(!present)return;
    present=false;
    beacon(VISITORS_ENDPOINT,new Blob([JSON.stringify({id,leave:true})],{type:'application/json'}));
  }
  doc.addEventListener('visibilitychange',()=>doc.hidden?pause():start());
  if(over)show(onCount?null:0);
  else if(!doc.hidden)start();
  return {stop};
}
