// A five-landmark loop on Wellesley’s OSM footpaths and service roads. Local x/z coordinates are metres.

const routes = [
  {to:'davis-museum', line:[[-26.9,21.2],[-34.7,28.8],[-41.2,37.2],[-60.3,30.7],[-96.3,18.5],[-134.3,5.7],[-140.7,3.3],[-174.1,-9.0],[-173.1,-16.0]]},
  {to:'tower-court', line:[[-173.1,-16.0],[-174.1,-9.0],[-179.1,-10.2],[-183.5,-4.5],[-190.2,0.4],[-199.8,3.8],[-211.6,6.7],[-255.3,11.6],[-260.1,12.3],[-269.3,13.8],[-279.4,17.2],[-289.4,23.6],[-301.3,28.6],[-311.2,27.4],[-318.6,28.0],[-325.1,30.9],[-333.3,34.8],[-340.9,42.4],[-345.3,52.2],[-346.8,61.0],[-348.4,88.0],[-349.0,98.6],[-350.0,108.4],[-358.7,111.9],[-340.7,135.5],[-324.4,141.2],[-307.2,144.3],[-294.5,145.6],[-293.9,145.6],[-279.8,142.1],[-264.4,138.6],[-261.2,124.6],[-260.1,119.7],[-253.7,90.2],[-240.9,90.6],[-237.8,90.8]]},
  {to:'lake-waban', line:[[-237.8,90.8],[-240.9,90.6],[-253.7,90.2],[-260.1,119.7],[-261.2,124.6],[-264.4,138.6],[-259.9,139.0],[-236.5,146.0],[-184.7,148.6],[-171.7,146.9],[-181.8,154.2],[-194.1,157.8]]},
  {to:'clapp-library', line:[[-194.1,157.8],[-181.8,154.2],[-171.7,146.9],[-147.1,141.8],[-143.0,141.5],[-138.9,141.8],[-91.8,150.1],[-81.6,150.3],[-79.8,150.0]]},
  {to:'galen-stone-tower', line:[[-79.8,150.0],[-74.3,149.0],[-65.4,148.2],[-76.8,133.6],[-84.4,121.4],[-85.5,112.2],[-83.0,97.4],[-76.4,85.2],[-69.1,73.9],[-65.5,68.9],[-63.7,67.5],[-54.9,63.9],[-50.1,58.9],[-41.2,37.2],[-34.7,28.8],[-26.9,21.2]]},
];
const STORE = 'wellesley.landmark-circuit.v1';
const HIT_RADIUS = 8;
const distance = (p,q) => Math.hypot(p[0]-q[0],p[1]-q[1]);
const format = ms => {
  const tenths = Math.floor(Math.max(0,ms)/100);
  return Math.floor(tenths/600)+':'+String(Math.floor(tenths/10)%60).padStart(2,'0')+'.'+tenths%10;
};
export function createCourse(geo) {
  const byId = new Map(geo.landmarks.map(p=>[p.id,p]));
  return routes.map(({to,line})=>{
    const place = byId.get(to);
    const remaining = new Array(line.length).fill(0);
    for(let i=line.length-2;i>=0;i--)remaining[i]=remaining[i+1]+distance(line[i],line[i+1]);
    return {place,line,checkpoint:line.at(-1),remaining,length:remaining[0]};
  });
}
function positionOnLeg(leg,x,z) {
  let best = Infinity, along = 0, foot;
  for (let i=1;i<leg.line.length;i++) {
    const a=leg.line[i-1], b=leg.line[i], dx=b[0]-a[0], dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    const point=[a[0]+dx*t,a[1]+dz*t], d=distance([x,z],point);
    if (d<best) {best=d;along=i;foot=point;}
  }
  // Draw the bearing toward a point slightly ahead on the suggested walking path.
  const end=leg.line[along], tail=distance(foot,end);
  let target=foot;
  if (best<15) {
    let ahead=12, start=foot;
    for(let i=along;i<leg.line.length;i++){
      const next=leg.line[i], length=distance(start,next);
      if (length>ahead) {const f=ahead/length;target=[start[0]+(next[0]-start[0])*f,start[1]+(next[1]-start[1])*f];break;}
      target=next;ahead-=length;start=next;
    }
  }
  return {distance:best+tail+leg.remaining[along],target};
}

// Time uses the wall clock even across the pause menu. Each run owns its split timestamps.
export function createRace(course, now=()=>performance.now()) {
  let run=null,previous=null;
  function start(state) {
    if(distance([state.x,state.z],course[0].line[0])>HIT_RADIUS) return false;
    run={step:0,started:now(),elapsed:0,mode:'regular',splits:[],done:false};
    previous={...state,t:run.started};
    return true;
  }
  function cancel(){run=previous=null;}
  function update(state){
    if(!run || run.done) return run;
    const t=now();
    run.elapsed=Math.round(t-run.started);
    if(!state.active) return run;
    const span=Math.max(0,(t-previous.t)/1000);
    // Normal movement may take several physics substeps per frame. A map warp ends the run.
    if(Math.hypot(state.x-previous.x,state.z-previous.z)>8+span*42){cancel();return null;}
    if(state.riding || state.swinging || state.gliding || state.assistCount>previous.assistCount || (state.airborne && previous.airborne && state.vy>previous.vy+2))
      run.mode='fun';
    previous={...state,t};
    const checkpoint=course[run.step].checkpoint;
    if(distance([state.x,state.z],checkpoint)<=HIT_RADIUS) {
      run.splits.push(run.elapsed);run.step++;
      if(run.step===course.length)run.done=true;
    }
    return run;
  }
  return {start,cancel,update,get state(){return run;}};
}
function readBest(mode) {
  try {
    const rows=JSON.parse(localStorage.getItem(STORE+'.'+mode)||'[]');
    return Array.isArray(rows)?rows.filter(Number.isFinite).sort((a,b)=>a-b).slice(0,5):[];
  } catch{return [];}
}
function saveBest(mode,ms) {
  const best=[...readBest(mode),ms].sort((a,b)=>a-b).slice(0,5);
  try{localStorage.setItem(STORE+'.'+mode,JSON.stringify(best));}catch{}
  return best;
}
let memoryDevice;
function deviceId(){
  let id=memoryDevice;
  try{id=localStorage.getItem(STORE+'.dev')||id;}catch{}
  if(!/^[0-9a-f]{32}$/.test(id||'')){
    id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    try{localStorage.setItem(STORE+'.dev',id);}catch{}
  }
  memoryDevice=id;
  return id;
}
async function boardRequest(mode,run,name) {
  const options={credentials:'same-origin',headers:{Accept:'application/json'},signal:AbortSignal.timeout(5000)};
  if(run) {
    options.method='POST'; options.headers['Content-Type']='application/json';
    options.body=JSON.stringify({name,ms:run.elapsed,dev:deviceId()});
  }
  const response=await fetch('/api/hop?mode='+mode,options);
  if(!response.headers.get('content-type')?.includes('application/json')) throw Error('offline');
  const data=await response.json();
  if(!response.ok || !Array.isArray(data.times)) throw Error(data.error||'offline');
  return data.times.filter(row=>typeof row.name==='string' && Number.isFinite(row.ms)).slice(0,10);
}

// Instantiate once per game. The caller opens the dialog and calls update(game.state) each frame.
// cancel() on a destination change, atlas return or reset. dispose() removes the UI and scene marker.
export function createCircuit({container,geo,game,world}) {
  const course=createCourse(geo),race=createRace(course);
  const length=course.reduce((total,leg)=>total+leg.length,0);

  const doc=container.ownerDocument||document;
  const panel=doc.createElement('aside'),dialog=doc.createElement('dialog'),style=doc.createElement('style');
  const button=(text,handler)=>{const b=doc.createElement('button');b.type='button';b.className='paper-btn';b.textContent=text;b.onclick=handler;return b;};
  const line=(tag,text)=>{const el=doc.createElement(tag);el.textContent=text;return el;};
  style.textContent=`
    .circuit-hud{position:absolute;z-index:4;left:50%;top:76px;transform:translateX(-50%);display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:2px 10px;padding:8px 12px;background:var(--paper,#f9f6e9);color:var(--ink,#263f33);border:1px solid #979e83;border-radius:4px;font:14px "DM Sans",sans-serif;box-shadow:0 2px 10px #172c1a21}
    .circuit-hud[hidden]{display:none}.circuit-hud .bearing{grid-row:1/3;color:#99492e;font-size:21px;text-align:center}.circuit-hud .lap{grid-column:2;font-size:12px}.circuit-hud time{grid-row:1/3;grid-column:3;min-width:48px;text-align:right;font-variant-numeric:tabular-nums}
    .circuit-dialog ol{padding-left:23px}.circuit-dialog li{padding:3px 0}.circuit-dialog .board{border-top:1px solid #bfc4ae;margin-top:16px;padding-top:12px}.circuit-dialog .board p{margin:8px 0}.circuit-dialog .board ol{font-variant-numeric:tabular-nums}.circuit-dialog input,.circuit-dialog select{font:inherit;color:inherit;background:var(--paper);border:1px solid #8c9983;border-radius:3px;padding:7px}.circuit-dialog form{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.circuit-dialog form input{max-width:100%}.circuit-dialog .dismiss{float:right;margin:0;padding:5px 10px}.circuit-dialog .panel-actions{display:flex;gap:8px;flex-wrap:wrap}.circuit-dialog .panel-actions .primary{width:auto;padding:0 16px;margin:0}
    @media(max-width:700px){.circuit-hud{top:88px;min-width:215px;max-width:89vw}.circuit-dialog{padding:18px}}
  `;
  panel.className='circuit-hud';panel.hidden=true;panel.setAttribute('aria-label','Circuit progress');
  const arrow=line('span','▲');arrow.className='bearing';arrow.setAttribute('aria-hidden','true');
  const next=line('strong',''),details=line('span',''),clock=line('time','');details.className='lap';next.setAttribute('aria-live','polite');
  panel.append(arrow,next,details,clock);
  dialog.className='circuit-dialog';dialog.setAttribute('aria-label','Landmark circuit');
  container.append(style,panel,dialog);
  const marker=world.createCircuitMarker?.();
  if(marker){marker.rotation.x=Math.PI/2;marker.visible=false;world.scene.add(marker);}
  let resume=false,bestAfterFinish=null,lastStep=-1,version=0,disposed=false,lastDraw=-Infinity;
  function mark(){
    const checkpoint=course[race.state?.step]?.checkpoint;
    if(!marker)return;
    marker.visible=Boolean(checkpoint)&&Boolean(race.state);
    if(marker.visible){const [x,z]=checkpoint;marker.position.set(x,world.groundHeight(x,z)+.18,z);}
  }
  function close(){if(dialog.open)dialog.close();}
  function cancel(){
    race.cancel();panel.hidden=true;if(marker)marker.visible=false;
    lastStep=-1;lastDraw=-Infinity;bestAfterFinish=null;
    resume=false;close();version++;
  }
  dialog.addEventListener('close',()=>{version++;if(resume&&!disposed){resume=false;game.resume();}});
  function begin(){
    const [x,z]=course[0].line[0],nextPoint=course[0].line[1];
    const yaw=Math.atan2(nextPoint[0]-x,nextPoint[1]-z);
    resume=false;close();
    game.teleport(x,z,yaw);game.resume();
    if(!race.start(game.state))return;
    bestAfterFinish=null;lastStep=-1;lastDraw=-Infinity;mark();update(game.state);
  }
  function showMenu(){
    const run=race.state, finished=run?.done, active=run&&!finished;
    const closeButton=button('Close',close);closeButton.classList.add('dismiss');
    const heading=line('h2',finished?'Circuit complete':'Landmark circuit');
    const summary=finished?
      format(run.elapsed)+' · '+(run.mode==='fun'?'Abilities':'Regular')+' · Best on this device '+format((bestAfterFinish||[run.elapsed])[0]):
      active?'Your clock is running. Next checkpoint: '+course[run.step].place.name+'.':
      'Start at Galen Stone Tower and return there after four landmarks. The mapped paths cover '+(length/1000).toFixed(2)+' km.';
    const nodes=[closeButton,heading,line('p',summary)];
    if(!active&&!finished) nodes.push(line('p','Walk or run for a Regular time. Bicycling or using a traversal ability moves your run to the Abilities board.'));
    if(!active){
      const list=doc.createElement('ol');
      course.forEach((leg,i)=>list.append(line('li',leg.place.name+' · '+(finished?format(run.splits[i]):Math.round(leg.length)+' m'))));
      nodes.push(list);
    }
    const actions=doc.createElement('div');actions.className='panel-actions';
    if(active){
      actions.append(button('Continue circuit',close),button('End circuit',()=>{cancel();game.resume();}));
    }else {
      const start=button(finished?'Run again':'Start at Galen Stone Tower',begin);start.className='primary';actions.append(start);
    }
    nodes.push(actions);
    if(!active)nodes.push(leaderboard(finished?run:null));
    dialog.replaceChildren(...nodes);
  }
  function leaderboard(result){
    const section=doc.createElement('section');section.className='board';
    const modeSelect=doc.createElement('select');modeSelect.setAttribute('aria-label','Leaderboard category');
    for(const [key,label] of [['regular','Regular'],['fun','Abilities']]){
      const o=line('option',label);o.value=key;modeSelect.append(o);
    }
    modeSelect.value=result?.mode||'regular';
    const personal=line('p',''),scores=doc.createElement('ol'),status=line('p','');
    status.setAttribute('role','status');
    const form=doc.createElement('form'),name=doc.createElement('input');
    name.maxLength=24;name.placeholder='Leaderboard name';name.setAttribute('aria-label','Leaderboard name');name.required=true;
    const post=doc.createElement('button');post.type='submit';post.className='paper-btn';post.textContent='Post time';form.append(name,post);form.hidden=true;
    section.append(line('h3','Best times'),modeSelect,personal,scores,status,form);
    let request=0;
    function showRows(rows){scores.replaceChildren(...rows.map(r=>line('li',r.name+' · '+format(r.ms))));}
    async function load(){
      const token=++request,cv=version,mode=modeSelect.value,local=readBest(mode);
      personal.textContent=local.length?'On this device · '+local.map(format).join('  ·  '):'No times on this device yet.';
      form.hidden=true;scores.replaceChildren();
      if(!doc.querySelector('meta[name=mp]')){status.textContent='';return;}
      status.textContent='Loading campus times…';
      try{
        const rows=await boardRequest(mode);
        if(token!==request||cv!==version)return;
        showRows(rows);status.textContent=rows.length?'Campus leaderboard':'No campus times yet.';
        form.hidden=!(result&&result.mode===mode);
      }catch{if(token===request&&cv===version)status.textContent='Campus leaderboard is offline.';}
    }
    modeSelect.onchange=load;
    form.onsubmit=async e=>{
      e.preventDefault();const entered=name.value.trim();if(!entered||!result)return;
      const token=++request,cv=version;post.disabled=true;status.textContent='Posting time…';
      try{
        const rows=await boardRequest(result.mode,result,entered);
        if(token!==request||cv!==version)return;
        showRows(rows);status.textContent='Time posted.';form.hidden=true;
      }catch(err){
        if(token!==request||cv!==version)return;
        status.textContent=err.message==='name'?'Choose another leaderboard name.':'Posting failed. Your time is saved on this device.';
      }finally{post.disabled=false;}
    };
    load();return section;
  }
  function open(){
    if(disposed||dialog.open||container.hidden)return;
    resume=game.state.active;if(resume)game.pause();
    version++;showMenu();dialog.showModal();
  }
  function update(state){
    const started=race.state;
    if(disposed||!started||started.done)return;
    const run=race.update(state);
    if(!run){cancel();return;}
    if(run.done){
      bestAfterFinish=saveBest(run.mode,run.elapsed);
      panel.hidden=true;mark();open();return;
    }
    const changed=lastStep!==run.step;
    if(!changed && run.elapsed-lastDraw<80)return;
    lastDraw=run.elapsed;
    const leg=course[run.step],guide=positionOnLeg(leg,state.x,state.z);
    const bearing=Math.atan2(guide.target[0]-state.x,guide.target[1]-state.z);
    if(changed){lastStep=run.step;next.textContent=leg.place.name;mark();}
    const relative=state.yaw-bearing;
    arrow.style.transform='rotate('+relative+'rad)';
    const directions=['ahead','ahead and right','on your right','behind and right','behind you','behind and left','on your left','ahead and left'];
    const direction=directions[(Math.round(relative/(Math.PI/4))%8+8)%8];
    details.textContent=(run.step+1)+' / '+course.length+' · '+Math.round(guide.distance)+' m';
    details.setAttribute('aria-label','Checkpoint '+(run.step+1)+' of '+course.length+', '+Math.round(guide.distance)+' metres, '+direction);
    clock.textContent=format(run.elapsed);panel.hidden=false;
  }
  function shortcut(event){
    if(event.code!=='KeyH'||event.repeat||event.ctrlKey||event.metaKey||!game.state.active||container.hidden)return;
    if(event.target?.closest?.('input,textarea,select,[contenteditable=true],dialog'))return;
    event.preventDefault();open();
  }
  window.addEventListener('keydown',shortcut);
  function dispose(){
    disposed=true;cancel();window.removeEventListener('keydown',shortcut);
    if(marker){marker.removeFromParent();marker.geometry.dispose();marker.material.dispose();}
    panel.remove();dialog.remove();style.remove();
  }
  return {open,update,cancel,dispose,get state(){return race.state;},course};
}
