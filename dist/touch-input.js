// Touch and pen gestures adapted from Stanford Simulator's floating thumbstick.
// Movements stay with their initiating finger, including when it crosses the midpoint.
export function createTouchInput({canvas,move,sprint,look,zoom,active,signal}) {
  const host=canvas.parentElement??document.body;
  const pad=document.createElement('div'), knob=document.createElement('span');
  const radius=43, own=new AbortController(), opts={signal:own.signal};
  const coarse=window.matchMedia?.('(any-pointer: coarse)');
  let detected=Boolean(coarse?.matches), stick=null, running=false, pinch=0, disposed=false;
  const fingers=new Map();
  pad.setAttribute('aria-label','Movement joystick');
  pad.style.cssText='position:absolute;z-index:3;width:86px;height:86px;box-sizing:border-box;border:1px solid #fff8;border-radius:50%;background:#112c3d65;touch-action:none;user-select:none;-webkit-user-select:none;backdrop-filter:blur(4px)';
  knob.style.cssText='position:absolute;left:26px;top:26px;width:32px;height:32px;box-sizing:border-box;border:1px solid #fff9;border-radius:50%;background:#fbfcf2b3;pointer-events:none';
  pad.append(knob);host.append(pad);
  function idlePad() {
    pad.style.left='max(16px, env(safe-area-inset-left))';
    pad.style.bottom='max(16px, env(safe-area-inset-bottom))';
    pad.style.top='auto';
    pad.style.pointerEvents='auto';
    knob.style.transform='';
  }
  function drawStick(dx,dy) {
    if(!stick.fixed) {
      const box=host.getBoundingClientRect();
      pad.style.left=(stick.x-box.left-radius)+'px';
      pad.style.top=(stick.y-box.top-radius)+'px';
      pad.style.bottom='auto';
      // A floating base follows the thumb but additional touches still hit the canvas.
      pad.style.pointerEvents='none';
    }
    knob.style.transform='translate('+dx+'px,'+dy+'px)';
  }
  function setSprint(value) {
    if(running!==value){running=value;sprint(value);}
  }
  function endStick() {
    if(!stick)return;
    stick=null;move(0,0);setSprint(false);idlePad();
  }
  function reset() {
    const held=[...fingers.entries()];fingers.clear();pinch=0;
    if(stick)held.push([stick.id,stick]);
    endStick();
    for(const [id,p] of held) {
      try {if(p.owner.hasPointerCapture?.(id))p.owner.releasePointerCapture(id);} catch {}
    }
  }
  function sync() {
    if(disposed)return;
    if(!active())reset();
    pad.hidden=!(active() && (detected||coarse?.matches));
  }
  function pairDistance() {
    if(fingers.size<2)return 0;
    const iter=fingers.values(),a=iter.next().value,b=iter.next().value;
    return Math.hypot(b.x-a.x,b.y-a.y);
  }
  function deflect(x,y) {
    let dx=x-stick.x,dy=y-stick.y,d=Math.hypot(dx,dy);
    if(!stick.fixed && d>radius*1.6) {
      const kept=radius*1.6/d;
      stick.x+=dx*(1-kept);stick.y+=dy*(1-kept);
      dx*=kept;dy*=kept;d=radius*1.6;
    }
    if(d>radius*.3)stick.moved=true;
    const amount=Math.max(0,(Math.min(1,d/radius)-.14)/.86);
    move(d?amount*dx/d:0,d?-amount*dy/d:0);
    setSprint(running?d>radius*.92:d>radius*1.08);
    const visual=d?Math.min(1,radius/d)*.7:0;
    drawStick(dx*visual,dy*visual);
  }
  function down(e) {
    if(!active() || !['pen','touch'].includes(e.pointerType) || (e.pointerType==='pen'&&e.button>0))return;
    const owner=e.currentTarget,fixed=owner===pad, id=e.pointerId;
    const box=canvas.getBoundingClientRect(),left=e.clientX<box.left+box.width*.5;
    if(fingers.has(id)||stick?.id===id||fixed&&stick)return;
    detected=true;sync();
    e.preventDefault();
    try{owner.setPointerCapture(id);}catch{}
    const newLook = () => ({x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,t:e.timeStamp,owner,moved:false});
    const nearby = (x,y) => Math.hypot(e.clientX-x,e.clientY-y)<120;
    if(!fixed && stick && !stick.fixed && !stick.moved && !fingers.size && e.timeStamp-stick.t<260 && (left || nearby(stick.x,stick.y))) {
      // Two close thumbs near the centre can span the dividing line. Convert
      // them while the first is stationary; an active stick keeps ownership.
      fingers.set(stick.id,{x:stick.x,y:stick.y,startX:stick.x,startY:stick.y,t:stick.t,owner:stick.owner,moved:false});
      endStick();fingers.set(id,newLook());pinch=pairDistance();return;
    }
    if(!fixed && !stick && left && fingers.size===1) {
      const first=fingers.values().next().value;
      if(!first.moved && e.timeStamp-first.t<260 && nearby(first.x,first.y)) {
        fingers.set(id,newLook());pinch=pairDistance();return;
      }
    }
    if(!stick && (fixed || left && fingers.size<2)) {
      const r=fixed?pad.getBoundingClientRect():null;
      stick={id,owner,fixed,moved:false,t:e.timeStamp,
        x:fixed?r.left+r.width/2:e.clientX, y:fixed?r.top+r.height/2:e.clientY};
      deflect(e.clientX,e.clientY);return;
    }
    fingers.set(id,newLook());
    pinch=pairDistance();
  }
  function motion(e) {
    if(!active()){reset();return;}
    if(stick?.id===e.pointerId){e.preventDefault();deflect(e.clientX,e.clientY);return;}
    const finger=fingers.get(e.pointerId);
    if(!finger)return;
    e.preventDefault();
    const dx=e.clientX-finger.x,dy=e.clientY-finger.y;
    finger.x=e.clientX;finger.y=e.clientY;
    if(Math.hypot(finger.x-finger.startX,finger.y-finger.startY)>8)finger.moved=true;
    if(fingers.size>=2) {
      const span=pairDistance();
      if(pinch>1 && span>1 && span!==pinch)zoom(pinch/span);
      pinch=span;return;
    }
    const box=canvas.getBoundingClientRect();
    const gain=2.6*Math.min(1,Math.max(.6,430/Math.min(box.width,box.height)));
    look(dx*gain,dy*gain);
  }
  function up(e) {
    if(stick?.id===e.pointerId)endStick();
    if(fingers.delete(e.pointerId))pinch=pairDistance();
  }
  for(const el of [canvas,pad]) {
    el.addEventListener('pointerdown',down,opts);
    el.addEventListener('pointermove',motion,opts);
    for(const event of ['pointercancel','pointerup','lostpointercapture'])el.addEventListener(event,up,opts);
    const preventGesture=e=>{if(active()&&e.cancelable)e.preventDefault();};
    for(const event of ['gesturestart','gesturechange'])el.addEventListener(event,preventGesture,{...opts,passive:false});
  }
  const queryChanged=()=>sync();
  coarse?.addEventListener?.('change',queryChanged,opts);
  window.addEventListener('blur',reset,opts);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();},opts);
  function dispose() {
    if(disposed)return;
    disposed=true;reset();own.abort();signal?.removeEventListener('abort',dispose);pad.remove();
  }
  signal?.addEventListener('abort',dispose,{once:true});
  idlePad();sync();
  if(signal?.aborted)dispose();
  return {sync,reset,dispose,get detected(){return Boolean(detected||coarse?.matches);}};
}
