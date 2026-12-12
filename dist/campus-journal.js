import {createJournal,clues,extras} from './journal.js';
import {huntStops} from './hunt-routes.js';
import {extraordinaryGems} from './extraordinary-gems.js';

// The image and title come from the campus atlas. Personal notes stay in the journal.
export async function downloadCard(image,stop,index){
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=1440;canvas.height=1040;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f9f4e5';ctx.fillRect(0,0,1440,1040);
  const factor=Math.max(1360/image.naturalWidth,800/image.naturalHeight);
  const w=1360/factor,h=800/factor;
  ctx.drawImage(image,(image.naturalWidth-w)/2,(image.naturalHeight-h)/2,w,h,40,40,1360,800);
  ctx.fillStyle='#173d66';ctx.font='54px Baskervville, Georgia, serif';
  ctx.fillText(stop.name,45,918,1000);
  ctx.font='28px Georgia, serif';ctx.fillText('Wellesley College · Extraordinary Gems',45,974);
  ctx.font='23px monospace';ctx.textAlign='right';
  ctx.fillText('CAMPUS WALK   /   0'+(index+1),1392,912);
  ctx.font='18px Arial';ctx.fillText('Wellesley Simulator · © OpenStreetMap contributors',1392,974);
  const blob=await new Promise(done=>canvas.toBlob(done,'image/png'));
  if(!blob)throw Error('No image');
  const link=document.createElement('a');
  link.download='wellesley-'+stop.id+'.png';link.href=URL.createObjectURL(blob);
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

export function campusJournal({showPanel,dialog,prompt,route,clear,active,viewMaze}){
  const journal=createJournal();
  const el=q=>dialog.querySelector(q);
  const measure=()=>journal.count+' of '+huntStops.length;
  let nearby=null,tracking=null;
  function notes(id){
    const field=el('#journalText'),state=el('.journal-saved');
    field.value=journal.note(id);
    const update=()=>state.textContent=journal.saved?'Saved in this browser.':'Storage unavailable. Notes and progress will last for this visit.';
    field.oninput=()=>{journal.write(id,field.value);update();};
    update();
  }
  const noteBox='<label class="journal-label" for="journalText">My notes</label><textarea id="journalText" rows="3" maxlength="1200" placeholder="What did you notice?"></textarea><small class="journal-saved" role="status"></small>';
  const home='<button class="paper-btn journal-home">All clues</button>';
  function panel(title,body){
    showPanel(title,'<div class="journal">'+body+'</div>');
    dialog.scrollTop=0;
    const back=el('.journal-home');
    if(back)back.onclick=open;
    el('#panelHeading').tabIndex=-1;el('#panelHeading').focus({preventScroll:true});
  }
  function open(){
    const started=journal.started,done=journal.complete;
    const list=huntStops.map((s,i)=>{
      const found=journal.found(s.id);
      return '<button type="button" data-stop="'+i+'" class="journal-item'+(found?' found':'')+'">'+
        (found?'<img src="./assets/view-'+s.id+'.webp" alt="">':'<span>0'+(i+1)+'</span>')+
        '<b>'+(found?s.name:clues[i][0])+'</b><small>'+(found?'Postcard':'Clue')+'</small></button>';
    }).join('');
    panel('Campus journal','<div class="journal-kicker">Extraordinary Gems · '+measure()+'</div>'+
      '<h3>'+(done?'All eight postcards collected':started?'Choose a clue':'A campus scavenger hunt')+'</h3>'+
      '<progress aria-label="Postcards found" value="'+journal.count+'" max="8"></progress>'+
      (started?'<p>'+(done?'Open any postcard to save a copy or add a note.':'Explore in any order. Choose Collect postcard when you reach a site.')+'</p><div class="journal-list">'+list+'</div>':
      '<p>Eight places are hidden in the gardens, courtyards and lakeshore. Solve each clue on foot or by bicycle. A hint and directions are available if you need them.</p><button class="primary" id="huntStart">Start the hunt</button>')+
      '<details class="journal-bonus"><summary>Optional challenges · '+extras.filter(([id])=>journal.visited(id)).length+' of '+extras.length+'</summary>'+
      extras.map(([id,label])=>'<p>'+(journal.visited(id)?'<b>Done</b> · ':'')+label+'</p>').join('')+'</details>'+noteBox+
      (started?'<details class="journal-reset"><summary>Restart the hunt</summary><p>This clears the eight discoveries. Your notes and optional challenges stay on this device.</p><button class="paper-btn">Clear discoveries and restart</button></details>':''));
    notes('campus');
    if(!started)el('#huntStart').onclick=()=>{journal.start();open();};
    else el('.journal-reset button').onclick=()=>{
      if(tracking&&active()===tracking)clear();
      tracking=null;journal.restart();open();
    };
    for(const b of dialog.querySelectorAll('[data-stop]'))b.onclick=()=>entry(Number(b.dataset.stop));
  }
  function entry(i,fresh=false){
    const s=huntStops[i],found=journal.found(s.id),[title,text,hint]=clues[i];
    const kicker='<div class="journal-kicker">'+(found?'Postcard':'Clue')+' 0'+(i+1)+' · '+measure()+'</div>';
    if(found){
      panel(s.name,kicker+(fresh?'<h3>'+(journal.complete?'You found all eight gems!':'Postcard collected')+'</h3>':'')+
        '<figure class="journal-card"><img src="./assets/view-'+s.id+'.webp" alt="'+s.name+' in the simulator">'+
        '<figcaption>Wellesley College · '+(i===7?'2020 garden walk':'Extraordinary Gems')+'</figcaption></figure>'+
        '<p>'+extraordinaryGems[i][2]+'</p><div class="journal-actions">'+home+
        '<button class="paper-btn journal-save">Save postcard</button>'+
        (i===7?'<button class="paper-btn journal-maze">See the 2020 path</button>':'')+
        '</div><p class="journal-status" role="status"></p>'+noteBox);
      notes(s.id);
      const image=el('.journal-card img'),status=el('.journal-status');
      el('.journal-save').onclick=()=>downloadCard(image,s,i).catch(()=>{status.textContent='Could not save this image. Try again when it finishes loading.';});
      if(i===7)el('.journal-maze').onclick=viewMaze;
      return;
    }
    panel(title,kicker+'<p class="journal-poem">'+text+'</p><details class="journal-hint"><summary>Hint</summary><p>'+hint+'</p></details>'+
      '<p>Directions reveal the location.</p><div class="journal-actions">'+home+'<button class="primary journal-route">Show the way</button></div><p class="journal-status" role="status"></p>');
    el('.journal-route').onclick=()=>{
      // A clue is session-local. It must not appear as a shareable building route in ?to=.
      const goal={...s,id:null,huntId:s.id};
      if(route(goal)){tracking=goal;dialog.close();}
      else el('.journal-status').textContent='No clear route from here. Try a nearby path.';
    };
  }
  prompt.onclick=()=>{
    if(!nearby||!journal.collect(nearby.id))return;
    if(tracking&&active()===tracking)clear();
    const index=huntStops.indexOf(nearby);
    prompt.hidden=true;nearby=tracking=null;entry(index,true);
  };
  function update(player,{hoop,landscape,historicalLabyrinth}){
    if(player.seated)journal.visit('bench');
    if(hoop?.run.phase==='done')journal.visit('hoop');
    if(landscape?.id==='tupelo-point')journal.visit('lake');
    if(tracking&&active()!==tracking)tracking=null;
    const stop=player.active&&!hoop?.active?journal.near(player,tracking?.huntId,historicalLabyrinth):null;
    if(stop===nearby)return;
    nearby=stop;prompt.hidden=!stop;
    if(stop)prompt.textContent='Collect postcard · '+(journal.count+1)+' of 8';
  }
  return {open,update,visit:id=>journal.visit(id)};
}
