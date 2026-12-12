import {modernContext} from './college-hall-overlay.js';
import {collegeHallAnchors as stops,collegeHallSources as sources,collegeHallTimeline as history} from './college-hall-site.js';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const held=new Map([['KeyW','up'],['KeyS','down'],['KeyA','left'],['KeyD','right'],
  ['ArrowUp','up'],['ArrowDown','down'],['ArrowLeft','turnLeft'],['ArrowRight','turnRight'],
  ['KeyQ','turnLeft'],['KeyE','turnRight'],['ShiftLeft','fast'],['ShiftRight','fast']]);

// Fit a soft contact patch to the ground without adding a shadow map.
async function footShadow(){
  const T=await import('./vendor/three.module.min.js');
  const geometry=new T.CircleGeometry(.37,16),vertices=geometry.getAttribute('position');
  const colours=new Float32Array(vertices.count*4);
  colours[3]=.36;
  geometry.setAttribute('color',new T.BufferAttribute(colours,4));
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
  const mesh=new T.Mesh(geometry,material);mesh.rotation.x=-Math.PI/2;
  return {
    place(scene,x,y,z,ground,visible){
      if(mesh.parent!==scene)scene.add(mesh);
      mesh.visible=visible;if(!visible)return;
      mesh.position.set(x,y+.012,z);
      for(let i=1;i<vertices.count;i++){
        const delta=ground(x+vertices.getX(i),z-vertices.getY(i))-y;
        vertices.setZ(i,Math.abs(delta)<.14?delta:0);
      }
      vertices.needsUpdate=true;
    },
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();}
  };
}

// No WebGL dependency for the illustrated version. Only the 3D visit constructs a second scene.
export async function openCollegeHall({world,geo,game,calm,container,fallback,leave,startAt,ghost}){
  const hall=fallback?null:(await import('./college-hall.js')).createCollegeHall();
  const figure=hall?(await import('./explorer.js')).createFigure(game.state.outfit):null;
  const contact=figure?await footShadow():null;
  if(figure)hall.scene.add(figure.root);
  let follow=game.cameraMode!=='first-person',facing=0,speed=0;
  const camera=world.camera,pose=camera&&{position:camera.position.clone(),rotation:camera.quaternion.clone(),near:camera.near};
  const route=document.createElement('section'),stopper=new AbortController(),{signal}=stopper;
  route.id='hallTour';route.setAttribute('aria-label','Then and now, College Hall');route.tabIndex=-1;
  route.innerHTML=`
    <div class="hall-stage" aria-label="Look around" role="group">${fallback?'<img class="hall-still" alt="">':''}</div>
    <div class="hall-head">
      <div class="hall-brand"><span>Reconstruction</span><strong>College Hall</strong></div>
      <button class="hall-read">Evidence</button><button class="hall-exit">Return to campus</button>
    </div>
    <aside class="hall-orient">
      <button aria-pressed="false" aria-controls="hallChart" class="hall-toggle">Modern outlines</button>
      <figure id="hallChart" hidden><canvas role="img" aria-label="North-up overlay of your position and heading, College Hall in rust and current buildings in blue"></canvas>
        <figcaption><span>1890</span><span>Today</span></figcaption></figure>
    </aside>
    <div class="hall-caption">
      <div class="hall-stop"><button class="hall-prev" aria-label="Previous viewpoint">‹</button>
        <select aria-label="Viewpoint">${stops.map((a,i)=>'<option value="'+i+'">'+(i+1)+' · '+a.label+'</option>').join('')}</select>
        <button class="hall-next" aria-label="Next viewpoint">›</button></div>
      <p aria-live="polite"></p>
      <div class="hall-actions"><span class="hall-year"></span><button class="hall-era"></button><button class="hall-reset">Recenter</button><button class="hall-view" title="Switch camera"></button></div>
    </div>
    <div class="hall-pad" aria-label="Walk around College Hall"><button data-move="up" aria-label="Walk forward">↑</button>
      <button data-move="left" aria-label="Step left">←</button><button data-move="down" aria-label="Walk backward">↓</button>
      <button data-move="right" aria-label="Step right">→</button></div>
    <div class="hall-help">Drag to look · WASD to walk · Shift to run</div>
    <dialog class="hall-book" aria-labelledby="hallTitle"><button class="hall-close">Close</button>
      <span>Then and now</span><h2 id="hallTitle">College Hall</h2>
      <p>Today’s Tower Court stands on the site of College Hall. Follow the viewpoints to see the front, walk through the doors and climb the stairs in Center.</p>
      <p><b>What we know.</b> Period photographs show arches, openwork gallery rails, a checkered floor, stairs and a planted basin. Contemporary accounts describe ten granite columns, gaslight, the skylight and a view of palms from the entrance.</p>
      <p><b>What we estimated.</b> The stair runs and step counts, gallery heights, room proportions, lighting, finishes and plant positions are interpretations. The frames stand in for pictures whose subjects are unclear. Only Center and one gallery are walkable. The wings are exterior views.</p>
      <p><a href="${sources[0].url}" target="_blank" rel="noopener">Compare the ground-floor photograph</a> · <a href="${sources[1].url}" target="_blank" rel="noopener">See the galleries</a></p>
      <p>${fallback?'This illustrated tour uses stills from the reconstruction. Open the 3D campus for a walk inside and a comparison with today.':'Drag to look. Move with WASD, the arrow keys or the touch pad. Q and E turn. At marked views, switch to today to compare the sites from the same angle. Press Escape to return.'}</p>
      <p>Modern outlines overlays the current campus in blue. The original Music Hall section of Schneider dates to 1880–81. Other familiar buildings came later, including the original library in 1910 and Lake House in 1912–13.</p>
      <h3>In this view</h3><p class="hall-detail"></p>
      <ol>${history.map(h=>'<li><span>'+h.date+'</span><strong>'+h.title+'</strong><p>'+h.detail+'</p></li>').join('')}</ol>
      <h3>Sources</h3><ul>${sources.map(s=>'<li><a href="'+s.url+'" target="_blank" rel="noopener noreferrer">'+s.label+'</a></li>').join('')}</ul>
    </dialog>`;
  const el=k=>route.querySelector(k),stage=el('.hall-stage'),pad=el('.hall-pad'),book=el('.hall-book');
  const keys=new Set(),touch=new Map(),selector=el('select'),era=el('.hall-era');
  let drag=null,i=0,x,z,yaw,pitch,today=false,atStop=true,closed=false;
  container.classList.add('hall-open');container.append(route);
  const toggle=el('.hall-toggle'),chart=el('#hallChart');
  let overlay=null,pending=false;
  async function toggleOutlines(){
    if(pending)return;
    if(overlay){overlay.dispose();overlay=null;chart.hidden=true;toggle.setAttribute('aria-pressed','false');return;}
    pending=true;
    try{
      const next=await modernContext(geo,hall,world.groundHeight,chart.querySelector('canvas'));
      if(closed){next.dispose();return;}
      overlay=next;chart.hidden=false;toggle.setAttribute('aria-pressed','true');
      overlay.update(x,z,yaw,today);
    }finally{pending=false;}
  }
  toggle.onclick=toggleOutlines;
  function reset(){keys.clear();touch.clear();drag=null;}
  function updateCaption(){
    route.classList.toggle("today",today);
    overlay?.update(x,z,yaw,today);
    const stop=stops[i];selector.value=String(i);
    el('.hall-year').textContent=today?'Today':'c. 1890';
    el('.hall-caption p').textContent=today?'Tower Court area · Return to 1890 to keep walking.':stop.detail;
    el('.hall-detail').textContent=stop.detail;
    era.hidden=fallback||!stop.compare;
    era.textContent=today?'See 1890':atStop?'See today':'Compare at stop';
    el('.hall-reset').hidden=fallback;
    el('.hall-view').hidden=fallback;
    el('.hall-view').textContent=follow?'First person':'Follow';
    pad.hidden=fallback||today;el('.hall-help').hidden=fallback||today;
    if(fallback){
      const still=el('img');still.alt=stop.label+' in the College Hall reconstruction';
      still.src='./assets/hall-'+stop.id+'.webp';
    }
  }
  function go(index){
    reset();i=(index+stops.length)%stops.length;
    ({x,z,yaw,pitch}=stops[i]);facing=yaw;speed=0;today=false;atStop=true;updateCaption();
  }
  function end(){
    if(closed)return;
    closed=true;stopper.abort();reset();
    if(book.open)book.close();
    route.remove();container.classList.remove('hall-open');
    if(camera){
      camera.position.copy(pose.position);camera.quaternion.copy(pose.rotation);
      camera.near=pose.near;camera.updateProjectionMatrix();
    }
    overlay?.dispose();contact?.dispose();figure?.dispose();hall?.dispose();leave();
  }
  el('.hall-prev').onclick=()=>go(i-1);el('.hall-next').onclick=()=>go(i+1);
  selector.onchange=()=>go(Number(selector.value));el('.hall-reset').onclick=()=>go(i);
  el('.hall-exit').onclick=end;
  el('.hall-view').onclick=()=>{follow=!follow;updateCaption();};
  el('.hall-read').onclick=()=>{reset();book.showModal();book.scrollTop=0;};
  el('.hall-close').onclick=()=>book.close();
  era.onclick=()=>{if(!atStop)go(i);today=!today;reset();updateCaption();};
  function listen(target,type,fn){target.addEventListener(type,fn,{signal,capture:true});}
  listen(window,'blur',reset);listen(document,'visibilitychange',reset);
  listen(window,'keydown',e=>{
    if(book.open||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.code==='KeyC'&&!fallback){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)el('.hall-view').click();return;}
    if(e.code==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();end();return;
    }
    if(e.target===selector&&e.code.startsWith('Arrow'))return;
    if(!held.has(e.code))return;
    e.preventDefault();e.stopImmediatePropagation();keys.add(e.code);
  });
  listen(window,'keyup',e=>keys.delete(e.code));
  stage.onpointerdown=e=>{
    if(fallback||drag||e.button!==0)return;
    route.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    yaw-=(e.clientX-drag.x)*.005;
    pitch=clamp(pitch+(e.clientY-drag.y)*.004,-1.32,1.32);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  stage.onlostpointercapture=()=>{drag=null;};
  for(const button of pad.querySelectorAll('button')){
    button.onpointerdown=e=>{
      button.setPointerCapture(e.pointerId);touch.set(e.pointerId,button.dataset.move);
    };
    button.onlostpointercapture=e=>touch.delete(e.pointerId);
    button.onclick=e=>{if(e.detail===0){step(.14,new Set([button.dataset.move]));}};
  }
  function step(dt,actions){
    speed=0;
    const on=key=>Number(actions.has(key));
    yaw+=1.6*dt*(on('turnLeft')-on('turnRight'));
    if(today)return;
    const f=on('up')-on('down'),r=on('right')-on('left');
    if(!f&&!r)return;
    const x0=x,z0=z;
    const scale=dt*(on('fast')?8:3.8)/Math.hypot(f,r);
    ({x,z}=hall.move(x,z,(f*Math.sin(yaw)-r*Math.cos(yaw))*scale,(f*Math.cos(yaw)+r*Math.sin(yaw))*scale));
    speed=Math.hypot(x-x0,z-z0)/Math.max(.001,dt);
    if(speed>.05)facing=Math.atan2(x-x0,z-z0);
    const near=hall.nearest(x,z);
    const exact=!!near&&Math.hypot(x-near.x,z-near.z)<.25;
    if(near&&near!==stops[i]||exact!==atStop){
      if(near)i=stops.indexOf(near);
      atStop=exact;updateCaption();
    }
  }
  function frame(dt,time){
    if(!hall||closed)return;
    if(!book.open&&!document.hidden)step(dt,new Set([...Array.from(keys,k=>held.get(k)),...touch.values()]));
    overlay?.update(x,z,yaw,today);
    const base=today?world.groundHeight(x,z):hall.groundHeight(x,z);
    const dx=Math.sin(yaw)*Math.cos(pitch),dz=Math.cos(yaw)*Math.cos(pitch),dy=-Math.sin(pitch);
    const y=base+(follow?1.36:1.62);
    let arm=0;
    if(follow){
      // Keep the same sightline in both eras. Do not back through the
      // gallery rail, stairs, walls or columns as the explorer turns.
      const reach=game.cameraMode==='tower'?8:game.cameraMode==='lawn'?5:3.45;
      for(let d=.12;d<=reach;d+=.12){
        const ax=x-dx*d,az=z-dz*d,ay=y-dy*d;
        if(!hall.canWalk(ax,az)||ay<hall.groundHeight(ax,az)+.38)break;
        if((today||atStop&&stops[i].compare)&&(!world.canWalk(ax,az)||ay-base<world.groundHeight(ax,az)-world.groundHeight(x,z)+.38))break;
        arm=d;
      }
    }
    const current=today?world.scene:hall.scene;
    if(figure.root.parent!==current)current.add(figure.root);
    figure.root.visible=follow&&arm>.62;
    figure.root.position.set(x,base,z);figure.root.rotation.y=facing;
    figure.pose(book.open?0:dt,{speed:book.open?0:speed,calm:calm.matches});
    contact.place(current,x,base,z,today?world.groundHeight:hall.groundHeight,figure.root.visible);
    // A little shoulder room keeps the middle of the façade in view.
    const side=arm>.65?Math.min(.74,arm*.21,arm*camera.aspect*.30):0;
    const sx=-Math.cos(yaw)*side,sz=Math.sin(yaw)*side;
    const clear=hall.canWalk(x-dx*arm+sx,z-dz*arm+sz)&&
      (!(today||atStop&&stops[i].compare)||world.canWalk(x-dx*arm+sx,z-dz*arm+sz));
    const shiftX=clear?sx:0,shiftZ=clear?sz:0;
    const lift=arm>.62&&camera.aspect<.8?-.19:0;
    camera.position.set(x-dx*arm+shiftX,y-dy*arm+lift,z-dz*arm+shiftZ);
    camera.lookAt(x+dx+shiftX,y+dy+lift,z+dz+shiftZ);
    if(camera.near!==.07){camera.near=.07;camera.updateProjectionMatrix();}
    if(today){world.update(0,time,{x,y,z,speed:0});world.render();}
    else world.renderer.render(hall.scene,camera);
  }
  go(Math.max(0,stops.findIndex(a=>a.id===startAt)));
  route.focus({preventScroll:true});
  if(ghost)toggleOutlines();
  return {frame,end};
}
