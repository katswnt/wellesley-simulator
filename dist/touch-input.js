// Touch controls. A fixed movement pad and a Run toggle (or, given pace, a pace key) sit at bottom left, the
// action keys stack on the right edge, and the canvas itself takes the look drag
// (one finger) and the zoom drag (two fingers moved up or down together).
// keysHost, if given, is an element of the page's own that takes the action keys as
// its first child, so the page can lay them out beside what else it shows there.
const isFinger=e=>e.pointerType==='touch'||e.pointerType==='pen';
// A touch can emit a native click with detail 0 after pointerup.
const keyboardClick=e=>e.detail===0&&!e.pointerType;
const DEAD=.14,REACH=.62,ZOOM_PER_PX=.005;

// pace, if given, is {label(), next()}: the key beside the pad then names the pace and each tap goes one faster.
export function createTouchInput({canvas,move,sprint,pace,look,zoom,active,signal,actions=[],keysHost}) {
  const host=canvas.parentElement??document.body;
  const own=new AbortController(),on={signal:own.signal};
  const coarse=globalThis.window?.matchMedia?.('(any-pointer:coarse)');
  const make=(tag,name,label)=>{
    const el=document.createElement(tag);el.className=name;
    if(label)el.setAttribute('aria-label',label);
    return el;
  };
  const layer=make('div','touch-layer');
  const pad=make('div','touch-pad','Movement pad'),knob=make('i','touch-knob');
  const runKey=make('button','touch-run','Run');
  const stack=make('div','touch-actions');
  runKey.type='button';
  if(pace)runKey.className='touch-run touch-pace';
  else{runKey.textContent='Run';runKey.setAttribute('aria-pressed','false');}
  pad.append(knob);layer.append(pad,runKey);layer.hidden=stack.hidden=true;host.append(layer);
  if(keysHost)keysHost.prepend(stack);else layer.append(stack);

  let seen=false,padId=null,running=false,poll=null;
  const fingers=new Map();
  const enabled=()=>Boolean(active?.()??true);
  const ends=['pointerup','pointercancel','lostpointercapture'];
  const letGo=(el,id)=>{if(el.hasPointerCapture?.(id))el.releasePointerCapture(id);};

  // Movement pad: the knob follows the thumb inside the ring, and its offset from
  // the ring's centre is the walking direction and pace.
  function steer(e) {
    const box=pad.getBoundingClientRect(),reach=box.width/2*REACH;
    const dx=e.clientX-(box.left+box.width/2),dy=e.clientY-(box.top+box.height/2);
    const far=Math.hypot(dx,dy)||1,pull=Math.min(far,reach);
    knob.style.transform='translate('+(dx/far*pull).toFixed(1)+'px,'+(dy/far*pull).toFixed(1)+'px)';
    const push=Math.max(0,pull/reach-DEAD)/(1-DEAD);
    if(push)move?.(dx/far*push,(0-dy)/far*push);else move?.(0,0);
  }
  function centre() {knob.style.transform='';move?.(0,0);}
  pad.addEventListener('pointerdown',e=>{
    if(padId!==null||!enabled())return;
    e.preventDefault();padId=e.pointerId;pad.setPointerCapture?.(padId);steer(e);
  },on);
  pad.addEventListener('pointermove',e=>{if(e.pointerId===padId)steer(e);},on);
  for(const type of ends)pad.addEventListener(type,e=>{if(e.pointerId===padId){padId=null;centre();}},on);

  function setRun(next) {
    running=next;runKey.setAttribute('aria-pressed',String(running));sprint?.(running);
  }
  function nextPace(){pace.next();relabel();}
  runKey.addEventListener('pointerdown',e=>{if(!enabled())return;e.preventDefault();pace?nextPace():setRun(!running);},on);
  runKey.addEventListener('click',e=>{if(keyboardClick(e)&&enabled())pace?nextPace():setRun(!running);},on);

  // Action keys. A key reports the press, then either the release (with how long
  // it was held, in milliseconds) or a cancellation, so a caller can time a hold.
  const keys=actions.map(spec=>{
    const el=make('button','touch-key');el.type='button';el.setAttribute('data-key',spec.id);
    const key={spec,el,pointer:null,since:0};
    key.drop=()=>{key.pointer=null;el.className='touch-key';};
    el.addEventListener('pointerdown',e=>{
      if(key.pointer!==null||el.disabled||!enabled())return;
      e.preventDefault();key.pointer=e.pointerId;key.since=performance.now();
      el.setPointerCapture?.(key.pointer);el.className='touch-key is-down';spec.down?.();
    },on);
    el.addEventListener('pointerup',e=>{
      if(e.pointerId!==key.pointer)return;
      key.drop();spec.up?.(performance.now()-key.since);
    },on);
    for(const type of ['pointercancel','lostpointercapture'])el.addEventListener(type,e=>{
      if(e.pointerId!==key.pointer)return;
      key.drop();spec.cancel?.();
    },on);
    el.addEventListener('click',e=>{
      if(!keyboardClick(e)||el.disabled||!enabled())return;
      spec.down?.();spec.up?.(0);
    },on);
    stack.append(el);return key;
  });
  const live=keys.some(k=>typeof k.spec.label==='function'||k.spec.disabled);
  function relabel() {
    if(pace){
      const name=pace.label();
      if(runKey.textContent!==name){runKey.textContent=name;runKey.setAttribute('aria-label','Pace: '+name+'. Tap for the next pace');}
    }
    for(const key of keys) {
      const {spec,el}=key;
      const text=typeof spec.label==='function'?spec.label():spec.label??spec.id;
      if(el.textContent!==text)el.textContent=text;
      const off=Boolean(spec.disabled?.());
      if(el.disabled===off)continue;
      el.disabled=off;
      // A key that goes out of use under a finger is let go, since a disabled button may never report its release.
      if(off&&key.pointer!==null){const id=key.pointer;key.drop();letGo(el,id);spec.cancel?.();}
    }
  }

  // Canvas: one finger looks around. A second finger turns the gesture into a
  // zoom in which each finger adds half of its vertical travel, so fingers moving
  // apart cancel out and only a shared drag up or down changes the distance.
  canvas.addEventListener('pointerdown',e=>{
    if(!isFinger(e))return;
    if(!seen){seen=true;sync();}
    if(!enabled()||fingers.size>=2)return;
    e.preventDefault();fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture?.(e.pointerId);
  },on);
  canvas.addEventListener('pointermove',e=>{
    const at=fingers.get(e.pointerId);
    if(!at)return;
    const dx=e.clientX-at.x,dy=e.clientY-at.y;
    at.x=e.clientX;at.y=e.clientY;
    if(fingers.size===1)look?.(dx,dy);
    else if(dy)zoom?.(Math.exp(dy*.5*ZOOM_PER_PX));
  },on);
  for(const type of ends)canvas.addEventListener(type,e=>{fingers.delete(e.pointerId);},on);

  function reset() {
    if(padId!==null){const id=padId;padId=null;letGo(pad,id);}
    centre();
    for(const id of [...fingers.keys()]){fingers.delete(id);letGo(canvas,id);}
    for(const key of keys)if(key.pointer!==null){const id=key.pointer;key.drop();letGo(key.el,id);key.spec.cancel?.();}
    // Run is a toggle, so it outlasts a pause: tell the caller it is still on.
    sprint?.(running);
  }
  function sync() {
    const show=enabled()&&Boolean(seen||coarse?.matches);
    const hiding=!show&&!layer.hidden;
    layer.hidden=stack.hidden=!show;
    globalThis.document?.documentElement?.classList?.toggle('touch-controls',show&&keys.length>0);
    relabel();
    if(hiding)reset();
    if(show&&live&&poll===null){poll=setInterval(relabel,300);poll.unref?.();}
    else if(!show&&poll!==null){clearInterval(poll);poll=null;}
  }
  function dispose() {
    own.abort();
    if(poll!==null){clearInterval(poll);poll=null;}
    globalThis.document?.documentElement?.classList?.remove('touch-controls');
    layer.remove();stack.remove();
  }
  coarse?.addEventListener?.('change',sync,on);
  signal?.addEventListener?.('abort',dispose,{once:true});
  sync();
  return {sync,reset,dispose,get detected(){return Boolean(seen||coarse?.matches);}};
}
