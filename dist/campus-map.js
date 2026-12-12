import {privateShore,landscapeStops,landscapeVisit} from './landscape-sites.js';
import {davisWalkId} from './exterior-views.js';
import {drawWalkingTrail} from './walking-trail.js';
import {inventoryTrees,nearestTree,drawTreeLayer} from './tree-map.js';

// The full map and minimap share a single prepainted campus texture.
export function createCampusMap({container,geo,image,game,world,state,marker,setMarker,getNorthUp,setNorthUp,onWalkRequest,onRouteRequest,onFindPlace,nameAt,trail,clearTrail}) {
  const dialog=document.createElement('dialog');
  dialog.className='full-campus-map';
  dialog.setAttribute('aria-labelledby','full-map-title');
  dialog.innerHTML=`<div class="full-map-heading"><h2 id="full-map-title">Campus map</h2><button type="button" data-find aria-haspopup="dialog" hidden>Find a place…</button><button data-close aria-label="Close campus map">×</button></div>
    <div class="full-map-frame"><canvas tabindex="0" aria-label="Campus map. Arrow keys pan, plus and minus zoom, and Space pins the center."></canvas>
      <button class="tree-toggle" type="button" aria-pressed="false" aria-controls="full-map-trees">Trees</button>
      <div class="full-map-zoom"><button data-zoom="1.5" aria-label="Zoom in">+</button><button data-zoom="0.666667" aria-label="Zoom out">−</button><button data-fit>Fit</button></div>
    </div>
    <div class="full-map-controls"><label>Landmark <select><option value="">Choose a landmark</option></select></label><label class="map-orientation"><input type="checkbox"> North-up minimap</label><p role="status"></p><button type="button" data-clear hidden>Clear pin</button><button type="button" data-route>Show the way</button><button data-go>Teleport</button></div>
    <div class="full-map-walk"><a href="?visit=${davisWalkId}">Walk from Davis courtyard to Lulu</a><button type="button" data-fit-walk hidden>Fit marked walk</button><button type="button" data-end-walk hidden>End walk</button></div>
    <div id="full-map-trees" hidden>
      <div class="tree-picker"><select aria-label="Find an inventory tree"><option value="">Find a tree</option></select><button type="button" data-nearest>Nearest to me</button></div>
      <div class="tree-note" role="status" aria-live="polite" aria-atomic="true"></div>
    </div>`;
  const style=document.createElement('style');
  style.textContent=`
    dialog.full-campus-map{width:min(820px,calc(76dvh + 32px),calc(100vw - 28px));max-width:calc(100vw - 28px);max-height:calc(100dvh - 24px);padding:16px;overflow:auto;background:rgb(12 17 26 / .93);backdrop-filter:blur(18px);color:#fcf9f3;border:1px solid #ffffff40;border-radius:18px;box-shadow:0 12px 65px #0005;font:400 15px/1.3 var(--sans,system-ui)}
    dialog.full-campus-map::backdrop{background:rgb(5 10 21 / .44)}
    .full-campus-map .full-map-heading,.full-campus-map .full-map-controls{display:flex;align-items:center;gap:12px}
    .full-campus-map .full-map-heading{justify-content:space-between;padding:0 0 12px}
    dialog.full-campus-map h2{margin:0;color:inherit;font:500 22px var(--sans,system-ui);letter-spacing:0}
    .full-campus-map button,.full-campus-map select{min-height:36px;border-radius:8px;border:1px solid #fff5;background:#2a3238;color:#fff;padding:5px 10px;font:inherit}
    .full-campus-map .full-map-heading [data-close]{min-width:44px;min-height:44px;font-size:21px;line-height:1}
    .full-campus-map .full-map-heading [data-find]{min-height:44px;margin-left:auto}
    .full-campus-map button:disabled{opacity:.47}
    .full-campus-map .full-map-frame{position:relative;background:#c8d2ae;border-radius:9px;overflow:hidden}
    .full-map-frame canvas{display:block;width:100%;height:auto;aspect-ratio:185 / 171;min-height:165px;touch-action:none;cursor:crosshair}
    .full-map-zoom{position:absolute;top:8px;right:8px;display:flex;gap:4px}
    .full-map-zoom button{background:#17232cde;min-width:34px}
    .full-campus-map .full-map-controls{padding-top:12px;flex-wrap:wrap}
    .full-campus-map label{display:flex;align-items:center;gap:7px;font:inherit;text-transform:none;letter-spacing:0}.full-campus-map select{max-width:195px}.full-campus-map label.map-orientation{font-size:14px}.map-orientation input{width:16px;height:16px;margin:0;accent-color:#a6cda6}
    .full-campus-map .full-map-controls p{flex:1 1 175px;margin:0;color:#f8f6ef;font:inherit}
    .full-campus-map .full-map-controls[hidden]{display:none}
    .full-campus-map .tree-toggle{position:absolute;top:8px;left:8px;background:#17232cde;min-height:44px}
    .full-campus-map .tree-toggle[aria-pressed=true]{background:#cdebd4;color:#133f30;border-color:#193f31}
    .full-campus-map .tree-picker{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0 6px}
    .full-campus-map .tree-picker select{flex:1;min-width:125px;max-width:350px;width:0}
    .full-campus-map .tree-picker>*{min-height:44px}
    .full-campus-map .tree-note{color:#f1f4ec;font:inherit;font-size:14px;line-height:1.4}
    .full-campus-map .tree-note a{color:#bbe8ce;text-underline-offset:2px}
    .full-campus-map .tree-note .tree-visit{display:inline-flex;align-items:center;min-height:44px}
    .full-map-walk{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:5px}
    .full-map-walk a{display:inline-flex;align-items:center;min-height:44px;color:#c4eeeb;text-underline-offset:3px}
    .full-campus-map .full-map-walk button{min-height:44px}
    .full-campus-map [data-go]{background:#eee9df;color:#18242b}
    @media(max-width:600px){dialog.full-campus-map{padding:10px}.full-campus-map label{font-size:0}.full-campus-map select{font-size:14px;max-width:176px}.full-campus-map .full-map-controls p{font-size:13px;flex-basis:100%;order:3}.full-campus-map [data-go]{margin-left:auto}}
    @media(max-height:490px){dialog.full-campus-map{width:min(720px,calc(100vw - 24px))}.full-map-frame canvas{height:47dvh;min-height:115px}.full-campus-map .full-map-heading{padding-bottom:5px}.full-campus-map .full-map-controls{padding-top:5px}}
    /* On a touch screen every control is a 44 px target, and the landmark list takes 16 px text so iOS does not zoom into it. */
    @media(any-pointer:coarse){.full-campus-map :is(button,select),.full-campus-map label.map-orientation{min-height:44px}.full-map-zoom button{min-width:44px}.full-campus-map select{font-size:16px}}
    /* A toolbar outside the drawing keeps both the pin and its label tappable. */
    .full-campus-map .full-map-frame{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:5px;background:none}
    .full-campus-map .tree-toggle,.full-campus-map .full-map-zoom{position:static}
    .full-campus-map .full-map-frame canvas{order:1;min-width:0;max-height:54dvh}
    .full-campus-map .full-map-controls{gap:6px}
    .full-campus-map .full-map-controls p{order:4;flex-basis:100%}
    .full-campus-map .full-map-controls [data-clear]{font-size:13px;padding-inline:6px}
    @media(max-width:510px){
      .full-campus-map .full-map-heading{gap:4px;padding-bottom:5px}
      dialog.full-campus-map h2{font-size:17px}
      .full-campus-map .full-map-heading [data-find]{font-size:13px;padding-inline:6px}
      .full-campus-map .full-map-controls{gap:4px;padding-top:5px}
      .full-campus-map .full-map-controls label:first-child{width:100%;gap:0}
      .full-campus-map .full-map-controls select{max-width:none;width:100%}
      .full-campus-map .full-map-controls [data-clear]{margin-left:auto}
      .full-campus-map .full-map-controls:has([data-clear][hidden]) .map-orientation{width:100%}
      .full-campus-map .full-map-controls [data-route]{margin-right:auto}
      .full-campus-map .full-map-controls :is([data-route],[data-go]){width:48%;padding-inline:4px}
      .full-campus-map .full-map-frame canvas{max-height:calc(100dvh - 358px)}
      .full-campus-map .full-map-walk{margin-top:2px;font-size:13px}
    }
    @media(max-height:490px) and (min-width:530px){
      dialog.full-campus-map[open]{display:grid;grid-template-columns:minmax(0,1fr) 246px;grid-template-rows:auto auto 1fr;column-gap:12px;padding:9px}
      .full-campus-map .full-map-heading{grid-column:1/-1}
      .full-campus-map .full-map-frame{grid-row:2/4;align-self:start}
      .full-campus-map .full-map-frame canvas{height:calc(100dvh - 144px);min-height:110px;max-height:none}
      .full-campus-map .full-map-controls{padding-top:0;gap:3px}
      .full-campus-map .full-map-controls label:first-child{font-size:0;gap:0;width:100%}
      .full-campus-map .full-map-controls select{width:100%;max-width:none}
      .full-campus-map .full-map-controls p{font-size:13px}
      .full-campus-map .full-map-controls [data-clear]{margin-left:auto}
      .full-campus-map .full-map-controls [data-go]{margin-left:auto}
      .full-campus-map .full-map-walk{margin-top:2px;align-self:start;font-size:13px}
      .full-campus-map .full-map-walk button{font-size:13px}
    }
  `;
  dialog.prepend(style);container.append(dialog);
  const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d');
  const select=dialog.querySelector('select'),status=dialog.querySelector('[role=status]'),go=dialog.querySelector('[data-go]'),routeButton=dialog.querySelector('[data-route]');
  const clear=dialog.querySelector('[data-clear]');
  const travel=dialog.querySelector('.full-map-controls'),treePanel=dialog.querySelector('#full-map-trees');
  const treeToggle=dialog.querySelector('.tree-toggle'),treeSelect=treePanel.querySelector('select');
  const treeNote=treePanel.querySelector('.tree-note'),travelHint=canvas.getAttribute('aria-label');
  const walkBar=dialog.querySelector('.full-map-walk'),walkLink=walkBar.querySelector('a');
  const fitWalk=walkBar.querySelector('[data-fit-walk]'),endWalk=walkBar.querySelector('[data-end-walk]');
  const trees=inventoryTrees(geo);
  let treeMode=false,selectedTree=null;
  treeToggle.hidden=!trees.length;
  const treeTitle=tree=>tree.classYear?'Class of '+tree.classYear+' · '+tree.species:tree.name;
  for(const [i,tree] of trees.entries())treeSelect.add(new Option(treeTitle(tree)+' · '+tree.sourceName+' #'+tree.id,String(i)));
  const landmarks=[...geo.landmarks,...landscapeStops];
  for(const mark of landmarks)select.add(new Option(mark.name,mark.id));
  // At fit scale the northern landmarks compete for the same row.
  const northern=['hazard-quadrangle','whitin-observatory'];
  const labelOrder=[...landmarks].sort((a,b)=>Number(northern.includes(b.id))-Number(northern.includes(a.id)));
  const [west,north,east,south]=geo.bounds;
  canvas.style.aspectRatio=(east-west)+'/'+(south-north);
  const midX=(west+east)/2,midZ=(north+south)/2;
  let centerX=midX,centerZ=midZ,zoom=1,scale=1,width=1,height=1,resume=false;
  const pointers=new Map();let tap=null;
  const clamp=(x,l,r)=>Math.max(l,Math.min(r,x));
  function measure() {
    const box=canvas.getBoundingClientRect();width=Math.max(1,box.width);height=Math.max(1,box.height);
    const dpi=Math.min(window.devicePixelRatio||1,2);
    const w=Math.round(width*dpi),h=Math.round(height*dpi);
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
    scale=Math.min(width/(east-west),height/(south-north))*zoom;
    const rx=Math.min(width/(2*scale),(east-west)/2),rz=Math.min(height/(2*scale),(south-north)/2);
    centerX=clamp(centerX,west+rx,east-rx);centerZ=clamp(centerZ,north+rz,south-rz);
  }
  const screen=(x,z)=>[(x-centerX)*scale+width/2,(z-centerZ)*scale+height/2];
  const point=(u,v)=>({x:(u-width/2)/scale+centerX,z:(v-height/2)/scale+centerZ});
  function draw(){
    if(!dialog.open)return;
    measure();
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    ctx.fillStyle='#45525a';ctx.fillRect(0,0,width,height);
    const [left,top]=screen(west,north);
    ctx.drawImage(image,left,top,(east-west)*scale,(south-north)*scale);
    ctx.font=width<370?'600 11px system-ui':'600 13px system-ui';ctx.textBaseline='middle';ctx.lineJoin='round';
    const walk=trail?.();
    if(walk&&!treeMode)drawWalkingTrail(ctx,walk.points,screen);
    walkBar.hidden=treeMode;
    walkLink.hidden=Boolean(walk);fitWalk.hidden=endWalk.hidden=!walk;
    const pin=marker(),here=state(),used=[];
    if(here&&Number.isFinite(here.x)){
      const [u,v]=screen(here.x,here.z);
      used.push([u-6,v,u+6]);
    }
    const labelAt=(x,z,name,highlight=false)=>{
      const [u,v]=screen(x,z);
      if(u<0||v<0||u>=width||v>=height)return;
      const text=name.replace('Wellesley College ',''),w=ctx.measureText(text).width;
      // Try either side and then above or below, keeping a margin around other labels.
      for(const [a,b] of [[u+7,v],[u-w-8,v],[u-w/2,v+17],[u-w/2,v-18],[u+7,v+32],[u-w-8,v-33]]){
        if((a<5||a+w>width-5)&&b===v)continue;
        const tx=clamp(a,5,width-w-6),ty=clamp(b,11,height-11);
        if(used.some(([x,y,r])=>Math.abs(ty-y)<19&&tx<r+6&&tx+w>x-6))continue;
        used.push([tx,ty,tx+w]);
        if(Math.abs(ty-v)>12){
          ctx.beginPath();ctx.moveTo(u,v);
          ctx.lineTo(clamp(u,tx,tx+w),ty+Math.sign(v-ty)*6);
          ctx.strokeStyle='#614638';ctx.lineWidth=1;ctx.stroke();
        }
        if(highlight){
          ctx.fillStyle='#22454a';ctx.fillRect(tx-3,ty-9,w+7,18);ctx.fillStyle='#f8faf0';
        }else{
          ctx.strokeStyle='#e6e6d2';ctx.lineWidth=3;ctx.strokeText(text,tx,ty);ctx.fillStyle='#634844';
        }
        ctx.fillText(text,tx,ty);break;
      }
    };
    if(!treeMode&&pin?.name)labelAt(pin.x,pin.z,pin.name,true);
    if(!treeMode&&walk)labelAt(...walk.points.at(-1),walk.title==='Davis to Lulu'?'Lulu entrance':walk.title,true);
    for(const l of labelOrder){
      const [u,v]=screen(l.x,l.z);
      if(u<0||v<0||u>=width||v>=height)continue;
      ctx.fillStyle='#634844';ctx.beginPath();ctx.arc(u,v,2.5,0,2*Math.PI);ctx.fill();
      if(treeMode||l.id!==pin?.id&&l.id!==walk?.place?.id)labelAt(l.x,l.z,l.name);
    }
    if(treeMode)drawTreeLayer(ctx,trees,selectedTree,screen,width,height);
    if(here&&Number.isFinite(here.x)){
      const [u,v]=screen(here.x,here.z);ctx.save();ctx.translate(u,v);ctx.rotate(Math.PI-(here.yaw||0));
      ctx.fillStyle='#a03b38';ctx.strokeStyle='#fff9ec';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,6);ctx.lineTo(0,3);ctx.lineTo(-6,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }
    if(pin&&!treeMode){
      const [u,v]=screen(pin.x,pin.z);ctx.fillStyle='#183e56';ctx.strokeStyle='#fff';ctx.lineWidth=1.7;
      ctx.beginPath();ctx.moveTo(u,v);ctx.bezierCurveTo(u-2,v-5,u-7,v-7,u-7,v-12);ctx.arc(u,v-12,7,Math.PI,0);ctx.bezierCurveTo(u+7,v-7,u+2,v-5,u,v);ctx.closePath();ctx.fill();ctx.stroke();
    }
    go.disabled=routeButton.disabled=!pin;clear.hidden=!pin;
    status.textContent=pin?pin.name||'Pinned location':'Tap the map to place a pin.';
  }
  function reset(){centerX=midX;centerZ=midZ;zoom=1;draw();}
  function fitTrail(){
    const route=trail?.();if(!route)return reset();
    const xs=route.points.map(p=>p[0]),zs=route.points.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
    const base=Math.min(width/(east-west),height/(south-north));
    const topPad=18,bottomPad=18,sidePad=Math.min(22,width*.08);
    zoom=clamp(Math.min((width-2*sidePad)/Math.max(1,x1-x0),(height-topPad-bottomPad)/Math.max(1,z1-z0))/base,1,12);
    centerX=(x0+x1)/2;centerZ=(z0+z1)/2-(topPad-bottomPad)/(2*base*zoom);draw();
  }
  fitWalk.onclick=fitTrail;endWalk.onclick=()=>{clearTrail?.();draw();};
  walkLink.addEventListener('click',event=>{
    if(!onWalkRequest||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();close();onWalkRequest();
  });
  function zoomAt(u,v,factor){
    const before=point(u,v);zoom=clamp(zoom*factor,1,12);
    scale=Math.min(width/(east-west),height/(south-north))*zoom;
    centerX=before.x-(u-width/2)/scale;centerZ=before.z-(v-height/2)/scale;draw();
  }
  function treeDetails(tree,focus=false) {
    selectedTree=tree;
    treeSelect.value=tree?String(trees.indexOf(tree)):'';
    treeNote.replaceChildren();
    if(tree){
      const name=document.createElement('strong'),source=document.createElement('a');
      name.textContent=tree.classYear?treeTitle(tree)+' · '+tree.colour.name:tree.name;source.href=tree.url;source.target='_blank';source.rel='noreferrer';
      source.textContent=tree.sourceName+' #'+tree.id;
      treeNote.append(name,' · ',source,document.createElement('br'),
        (tree.heightNote??('Estimated height '+Math.round(tree.height)+' m in the 2021 lidar survey.'))+' '+tree.position);
      if(tree.visitUrl){
        const visit=document.createElement('a');visit.className='tree-visit';visit.href=tree.visitUrl;visit.textContent='Visit this tree';
        treeNote.append(document.createElement('br'),visit);
      }
      if(focus){centerX=tree.x;centerZ=tree.z;zoom=Math.max(zoom,5);}
    }else{
      treeNote.textContent='Tap a dot or choose one of the '+trees.length+' inventory trees.';
    }
    draw();
  }
  function setTreeMode(enabled) {
    treeMode=enabled;
    treeToggle.setAttribute('aria-pressed',String(enabled));treePanel.hidden=!enabled;travel.hidden=enabled;
    canvas.setAttribute('aria-label',enabled?'Inventory tree map. Arrow keys pan, plus and minus zoom, and Space identifies a tree near the center.':travelHint);
    if(enabled)treeDetails(selectedTree);
    else draw();
  }
  treeToggle.onclick=()=>setTreeMode(!treeMode);
  treeSelect.onchange=()=>treeDetails(treeSelect.value===''?null:trees[Number(treeSelect.value)],true);
  treePanel.querySelector('[data-nearest]').onclick=()=>{
    const here=state();if(here)treeDetails(nearestTree(trees,here.x,here.z),true);
  };
  const landmarkPin=({id,x,z,name})=>({id,x,z,name});
  function drop(u,v){
    const {x,z}=point(u,v);
    if(x<west||x>east||z<north||z>south){
      (treeMode?treeNote:status).textContent='Tap inside the campus map.';
      return;
    }
    if(treeMode){
      const tree=nearestTree(trees,x,z,20/scale);
      treeDetails(tree);
      if(!tree)treeNote.textContent='No inventory tree here. Tap a green dot or choose Nearest to me.';
      return;
    }
    if(privateShore(x,z)){
      setMarker(null);select.value='';draw();
      status.textContent='This shore is private. Choose Hunnewell topiary overlook to see the garden from Tupelo Point.';
      return;
    }
    const near=landmarks.filter(l=>Math.hypot(x-l.x,z-l.z)<Math.min(18,8/scale))
      .sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0];
    // A tap on a building names it, so the pin can be walked to as that building.
    setMarker(near?landmarkPin(near):{x,z,name:nameAt?.(x,z)??undefined});
    select.value=near?.id||'';draw();
  }
  function teleport(){
    const pin=marker();if(!dialog.open||treeMode||!pin||!world||!game)return false;
    if(privateShore(pin.x,pin.z))return false;
    const safe=world.findSpawn(pin.x,pin.z);
    if(!safe||!Number.isFinite(safe.x)||!Number.isFinite(safe.z)||!world.canWalk(safe.x,safe.z)){
      status.textContent='Choose a spot closer to a campus path.';return false;
    }
    const [tx,tz]=landscapeVisit(pin.id)?.target??[pin.x,pin.z];
    const dx=tx-safe.x,dz=tz-safe.z;
    const yaw=Math.hypot(dx,dz)>2?Math.atan2(dx,dz):state()?.yaw;
    if(game.teleport(safe.x,safe.z,yaw)===false)return false;
    clearTrail?.();setMarker(null);close();return true;
  }
  function open(){
    if(dialog.open)return true;
    if(container.hidden||!game?.state?.active||document.querySelector('dialog[open]'))return false;
    resume=true;game.pause();if(document.pointerLockElement)document.exitPointerLock();
    dialog.showModal();orientation.checked=getNorthUp();select.value=marker()?.id||'';reset();if(trail?.()&&!treeMode)fitTrail();canvas.focus({preventScroll:true});return true;
  }
  function close(){if(dialog.open)dialog.close();}
  dialog.addEventListener('close',()=>{pointers.clear();if(resume){resume=false;if(!document.querySelector('dialog[open]'))game?.resume();}});
  // Find a place searches every building and landmark by name, and marks the way there; it opens in place of the map.
  const find=dialog.querySelector('[data-find]');
  find.hidden=!onFindPlace;find.onclick=()=>{close();onFindPlace?.();};
  dialog.querySelector('[data-close]').onclick=close;dialog.querySelector('[data-fit]').onclick=reset;
  dialog.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>zoomAt(width/2,height/2,Number(b.dataset.zoom)));
  const orientation=dialog.querySelector('.map-orientation input');
  orientation.onchange=()=>setNorthUp(orientation.checked);
  select.onchange=()=>{
    const mark=landmarks.find(l=>l.id===select.value);
    setMarker(mark?landmarkPin(mark):null);
    if(mark){centerX=mark.x;centerZ=mark.z;}
    draw();
  };
  clear.onclick=()=>{setMarker(null);select.value='';draw();canvas.focus({preventScroll:true});};
  go.onclick=teleport;
  routeButton.hidden=!onRouteRequest;
  routeButton.onclick=()=>{
    const pin=marker();if(!pin||treeMode||!onRouteRequest)return;
    if(onRouteRequest(pin)===false){status.textContent='No walk reaches that spot. Choose one nearer a campus path.';return;}
    setMarker(null);close();
  };
  const local=e=>{const box=canvas.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top];};
  const pair=()=>{const [a,b]=pointers.values();return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])];};
  canvas.onpointerdown=e=>{if(e.button!==0)return;const p=local(e);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,p);tap=pointers.size===1?p:null;};
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    const next=local(e),oldPair=pointers.size===2?pair():null;pointers.set(e.pointerId,next);
    if(oldPair){const now=pair();centerX-=(now[0]-oldPair[0])/scale;centerZ-=(now[1]-oldPair[1])/scale;zoomAt(now[0],now[1],now[2]/Math.max(oldPair[2],1));}
    else if(pointers.size===1){
      if(tap&&Math.hypot(next[0]-tap[0],next[1]-tap[1])<5)return;
      const from=tap||old;tap=null;centerX-=(next[0]-from[0])/scale;centerZ-=(next[1]-from[1])/scale;draw();
    }
  };
  canvas.onpointerup=e=>{if(pointers.has(e.pointerId)&&tap)drop(...local(e));tap=null;pointers.delete(e.pointerId);};
  canvas.onpointercancel=e=>{tap=null;pointers.delete(e.pointerId);};
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoomAt(...local(e),Math.exp(clamp(-e.deltaY*.002,-1,1)));},{passive:false});
  dialog.addEventListener('keydown',e=>{
    if(e.target?.closest?.('select,input')||e.isComposing)return;
    if(e.code==='KeyM'||e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
    if(e.target!==canvas)return;
    const step=Math.min(width,height)*.12/scale;
    switch(e.key){
      case 'ArrowLeft':centerX-=step;break;case 'ArrowRight':centerX+=step;break;
      case 'ArrowUp':centerZ-=step;break;case 'ArrowDown':centerZ+=step;break;
      case '+':case '=':zoomAt(width/2,height/2,1.5);break;case '-':zoomAt(width/2,height/2,1/1.5);break;
      case 'Home':reset();break;case ' ':drop(width/2,height/2);break;case 'Enter':if(treeMode)drop(width/2,height/2);else teleport();break;default:return;
    }
    e.preventDefault();e.stopPropagation();draw();
  });
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();});
  const observer=new ResizeObserver(()=>draw());observer.observe(canvas);
  return {open,close,teleport,draw,get isOpen(){return dialog.open;},dispose(){resume=false;close();observer.disconnect();dialog.remove();}};
}
