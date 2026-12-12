// Simulated students never join a visitor room. All preferences stay in this browser.
const key='wellesley.campusLife';
const levels=['quiet','lively','off'];
export function campusLevel(query,storage){
  let saved;
  try{saved=(storage??localStorage).getItem(key);}catch{}
  return [query,saved].find(value=>levels.includes(value))??'quiet';
}

export function exploreCampus({showPanel,dialog,level,setLevel,choices,fallback}){
  showPanel('Explore campus','<div class="explore-campus"><div class="explore-choices"></div>'+
    '<section><label>Campus life<select id="lifeLevel" aria-describedby="lifeSummary">'+
    '<option value="quiet">Quiet</option><option value="lively">Lively</option><option value="off">Off</option></select></label>'+
    '<p id="lifeSummary">Simulated students and professors follow campus routines. '+
    (fallback?'Look for them on the paths.':'Wave near a group to say hello.')+
    ' Other visitors have a separate setting.</p></section></div>');
  const list=dialog.querySelector('.explore-choices');
  for(const [title,summary,action] of choices){
    const b=document.createElement('button'),desc=document.createElement('span');
    b.type='button';b.textContent=title;desc.textContent=summary;b.append(desc);
    b.onclick=action;list.append(b);
  }
  const select=dialog.querySelector('#lifeLevel');
  select.value=level;
  select.onchange=()=>{
    if(!levels.includes(select.value))return;
    setLevel(select.value);
    try{localStorage.setItem(key,select.value);}catch{}
  };
  list.firstChild?.focus({preventScroll:true});
}

export function createLifeController(life,world,game,calm,note){
  let nextDraw=0,lastWave=false,showUntil=0,heardLocal=false;
  function say(person,line,time){
    const role=person.role==='professor'?'Professor':person.role==='local'?'Local':'Student';
    note.textContent=(person.name?person.name+' · ':'')+role+' — '+line;
    showUntil=time+5;
  }
  if(life.draw)world.setLifeOverlay((ctx,project,angle)=>life.draw(ctx,project,angle));
  function update(dt,clock,enabled){
    const player=game.state,waving=Boolean(game.waving);
    life.update(dt,clock,{...player,waving,reducedMotion:calm.matches});
    if(life.draw&&enabled&&player.active&&!calm.matches&&life.people.length&&clock>=nextDraw){
      world.refreshLife();nextDraw=clock+.085;
    }
    if(waving&&!lastWave&&player.active&&enabled){
      let nearest=null,range=9;
      for(const p of life.people){
        const distance=Math.hypot(p.x-player.x,p.z-player.z);
        if(distance<range&&p.greeting){range=distance;nearest=p;}
      }
      if(nearest)say(nearest,nearest.greeting,clock);
    }else if(!heardLocal&&enabled&&player.active&&!player.riding&&player.move==='ground'&&player.speed>11){
      const local=life.people.find(p=>p.sprintComment&&Math.hypot(p.x-player.x,p.z-player.z)<6);
      if(local){say(local,local.sprintComment,clock);heardLocal=true;}
    }
    lastWave=waving;
    if(!enabled||!player.active||player.celebrating)showUntil=0;
    if(note.hidden!==(clock>=showUntil))note.hidden=clock>=showUntil;
  }
  return {update,setTime:(...args)=>life.setTime(...args),get people(){return life.people;},
    setLevel(level){life.setLevel(level);world.refreshLife?.();}};
}
