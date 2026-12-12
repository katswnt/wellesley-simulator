import {createLandscapeGuide} from './landscape-guide.js';
import {nearbyArcadeDoor,arcadeDoorDestination} from './quad-plan.js';
import {campusSculptures} from './sculpture-sites.js';
import {crossesThreshold} from './walk-in.js';
import {davisWalkId,exteriorViews} from './exterior-views.js';
import {places,featuredRooms} from './places.js';
import {atlasMarkers} from './atlas-markers.js';
import {icon} from './icons.js';
import {createCampusClock} from './campus-time.js';
import {seasonChoice} from './season.js';
import {createVisitorCount,createCountLine} from './visitor-count.js';
import {interiorsOpen} from './release.js';
import {builds,seasons,hairStyles} from './explorer-outfit.js';
import {classPicker} from './class-colours.js';
import {pendletonChemistryArch} from './pendleton-site.js';
import {campusJournal} from './campus-journal.js';
import {landscapeVisit} from './landscape-sites.js';
import {campusLevel,exploreCampus,createLifeController} from './explore-campus.js';
import {classTrees} from './class-trees.js';
import {classTreeGuide} from './class-tree-guide.js';
import {outfitColours} from './outfit-colours.js';
import {createBenchPrompt} from './bench-prompt.js';
import {mountMovementSettings,movementKeyLabel,loadMovementSettings} from './movement-settings.js';
import {createSoundEngine,soundscape,defaultBirdActivity,defaultMix,defaultVolume} from './sound-engine.js';
import {createCarillon,tunes,hourStrike} from './carillon.js';
import {createCarillonConsole} from './carillon-console.js';
import {createRadio} from './wzly-radio.js';
import {visitorsAddress} from './visitors-config.js';
import {clearSpot} from './visitors-spot.js';
import {paces,paceIndex,paceForKey} from './pace.js';

const $ = id => document.getElementById(id);
// The room for Other visitors. The deployed room lets in only this site's own https pages, so a page
// served over plain http (a local preview) does not knock on its door and earn a refusal in the console.
const visitorsRoom=visitorsAddress&&(location.protocol==='https:'||!visitorsAddress.startsWith('wss:'))?visitorsAddress:'';
// The bar creeps forward in CSS before this script runs; here it starts over for each load and finishes at the first frame.
const loadBar={el:$('loadBar'),
  start(){const fill=this.el.firstElementChild;this.el.classList.remove('done');fill.style.transform='';fill.style.animation='none';fill.offsetWidth;fill.style.animation='';},
  done(){const fill=this.el.firstElementChild;if(this.el.classList.contains('done'))return;fill.style.transform=getComputedStyle(fill).transform;fill.style.animation='none';fill.offsetWidth;fill.style.transform='scaleX(1)';this.el.classList.add('done');}};
function trouble(text){$('troubleText').textContent=text;$('trouble').hidden=false;loadBar.done();}
$('troubleReload').onclick=()=>location.reload();
// A lost graphics context cannot be drawn to again. Capture is needed: the event does not bubble from the canvas.
$('viewport').addEventListener('webglcontextlost',e=>{if(e.target.isConnected)trouble('The browser stopped drawing the campus, usually to free graphics memory. Reload to carry on.');},true);
const atlas=$('atlas'), art=$('artLayer'), select=$('destination'), dialog=$('panel');
for(const slot of document.querySelectorAll('[data-i]')) slot.innerHTML=icon(slot.dataset.i);
let selected=places[0], zoom=1, panX=0, panY=0, drag=null;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// Times kept by an earlier release are no longer read, so they are cleared.
try{for(const kind of ['regular','fun'])localStorage.removeItem('wellesley.landmark-circuit.v1.'+kind)}catch{}
for (const p of places) {
  select.add(new Option(p.name,p.id));
  const pin=document.createElement('button');
  pin.className='pin'; pin.dataset.id=p.id; pin.setAttribute('aria-label','Choose '+p.name);
  const [u,v]=atlasMarkers[p.id];
  pin.style.left=u*100+'%'; pin.style.top=v*100+'%';
  pin.innerHTML='<span class="pin-name">'+p.name+'</span><span class="pin-body">'+icon(p.icon)+'</span>';
  pin.onclick=()=>choose(p.id);
  $('pins').append(pin);
}
let atlasDrawn=null;
function loadAtlasPhoto(){
  // The atlas sheet is drawn once from the map database.
  atlasDrawn??=Promise.all([import('./map-data.js'),import('./drawn-map.js')])
    .then(([source,chart])=>chart.paintAtlas($('mapArt'),source.geo)).catch(e=>{atlasDrawn=null;console.warn('Atlas unavailable',e);});
}
function choose(id) {
  selected=places.find(p=>p.id===id)||places[0];select.value=selected.id;
  const [,,lat,lon]=atlasMarkers[selected.id];
  $('photoCompare').href='./field-guide/#'+selected.id;
  $('photoCompare').setAttribute('aria-label','Read about '+selected.name+' in the field guide');
  $('earthCompare').href='https://earth.google.com/web/search/'+lat+','+lon;
  $('earthCompare').setAttribute('aria-label','View '+selected.name+' in Google Earth');
  for(const pin of $('pins').children) {
    const current=pin.dataset.id===selected.id;
    pin.classList.toggle('chosen',current);pin.setAttribute('aria-pressed',String(current));
  }
}
const launchParams=new URLSearchParams(window.location.search);
let viewId=launchParams.get('visit');
if(viewId==='green-hall-entry'){
  viewId='founders-hall-entry';
  const corrected=new URL(location.href);
  corrected.searchParams.set('visit',viewId);
  history.replaceState(history.state,'',corrected);
}
const exteriorView=Object.hasOwn(exteriorViews,viewId)?exteriorViews[viewId]:null;
const visit=places.find(place=>place.id===launchParams.get('visit'));
choose(visit?.id||launchParams.get('place')||selected.id);
select.onchange=()=>choose(select.value);
// Fit the eight starts to the part of the sheet that remains beside or above the card.
// Zoom keeps this centre, and dragging still reaches the edges of the full sheet.
const markerXs=places.map(p=>atlasMarkers[p.id][0]),markerYs=places.map(p=>atlasMarkers[p.id][1]);
const pinBounds=[Math.min(...markerXs),Math.min(...markerYs),Math.max(...markerXs),Math.max(...markerYs)];
function sizeArt(){
  if(atlas.hidden)return;
  const card=atlas.querySelector('.intro'),controls=atlas.querySelector('.zoom');
  const width=atlas.clientWidth,height=atlas.clientHeight;
  const above=card.offsetTop>height*.25;
  const left=above?8:card.offsetLeft+card.offsetWidth+8,right=above?width-8:Math.min(width-8,controls.offsetLeft-6);
  const bottom=above?card.offsetTop-8:height-12;
  const [x0,y0,x1,y1]=pinBounds;
  const fit=Math.min((right-left-52)/(x1-x0),(bottom-52)*1.5/(y1-y0));
  const w=Math.max(width,height*1.5,fit)*zoom,h=w/1.5;
  const originX=(left+right-width)/2+(.5-(x0+x1)/2)*w;
  const originY=(bottom+44-height)/2+(.5-(y0+y1)/2)*h;
  const extentX=(w-width)/2,extentY=(h-height)/2;
  panX=clamp(originX+panX,-extentX,extentX)-originX;panY=clamp(originY+panY,-extentY,extentY)-originY;
  Object.assign(art.style,{width:w+'px',height:h+'px',transform:'translate('+(originX+panX)+'px,'+(originY+panY)+'px)'});
  $('zoomIn').disabled=zoom>=2; $('zoomOut').disabled=zoom<=1;
}
function scale(delta){zoom=clamp(zoom+delta,1,2);sizeArt()}
$('zoomIn').onclick=()=>scale(.25);$('zoomOut').onclick=()=>scale(-.25);
$('resetMap').onclick=()=>{zoom=1;panX=panY=0;sizeArt()};
art.onpointerdown=e=>{if(e.target.closest('button'))return;drag={x:e.clientX,y:e.clientY,px:panX,py:panY};art.setPointerCapture(e.pointerId)};
art.onpointermove=e=>{if(drag){panX=drag.px+e.clientX-drag.x;panY=drag.py+e.clientY-drag.y;sizeArt()}};
art.onlostpointercapture=()=>drag=null;
art.onwheel=e=>{e.preventDefault();scale(e.deltaY<0?.1:-.1)};
window.addEventListener('resize',()=>{
  if(zoom===1)panX=panY=0;
  sizeArt();
  if(inGame){world?.resize();campusClock.tick(true);}
});
let world,game,geo,minimap,inGame=false,loading=false,fallback=false,frame=0,last=0,clock=0;
// Directions to a chosen place. ?to= names the place, so a link can share the way there.
let navigation=null,pendingRoute=launchParams.get('to');
let resumeOnClose=false;
let visitors=null;
let scenePromise, tourFrame=0, tourTime=0, previousTourFrame=0, hasExplored=false;
let hoop=null,life=null,hallVisit=null;
const journal=campusJournal({showPanel,dialog,prompt:$('cardPrompt'),
  route:place=>navigation.start(place),clear:()=>minimap.clearTrail(),active:()=>navigation?.current,
  viewMaze:()=>visitFromMenu({...exteriorViews['woodland-labyrinth'],comparison:true})});
let population=campusLevel(launchParams.get('life'));
const gathering={arrival:[-50.25,19.7],target:[-51.5,16],pitch:.24,comparison:true,name:"Academic Quad"};
let wasInLake=false,lakeTimer=0;
const TOWER_REACH=34;
let carillon=null,carillonConsole=null,carillonTimer=0;
// One engine carries the carillon and the campus soundscape. Sound is on, at the middle of its
// volume, unless the visitor has turned it off or muted it. A browser lets it start only from a
// click, tap or key press: the one that enters the campus starts it, and if the browser still
// holds it back, or the campus was opened by a link with no click at all, the next one does.
const sound=createSoundEngine();
let ambience=null,ambienceLoading=null,sky=['day',{}],soundDue=false;
function startSound(){
  soundDue=true;
  // A phone call or another app can stop the audio after it has started; the next gesture restarts it.
  if(sound.enabled&&(!sound.running||sound.context.state!=='running')&&(navigator.userActivation?.isActive??true))sound.wake();
}
for(const type of ['pointerdown','pointerup','keydown','touchend'])
  document.addEventListener(type,()=>{if(soundDue)startSound();},{capture:true,passive:true});
const directory=$('buildingDirectory');
if(!interiorsOpen){
  for(const id of ['titleBuildings','browseBuildings','roomDirectoryHeading'])$(id).textContent='Buildings';
  $('titleSoon').hidden=false;
}
let roomDirectory,placeNames,atDoor=null,nearDoor=null,indoorSession=null,indoorBuilding=null,indoorVisit=0,indoorAbort=null;
let directoryOrigin=null,priorWalk=null,nearPortal=null,returnPortal=null;
let historicalWhitinHouse=false,historicalLabyrinth=false,comparisonStation=null;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const titleScreen=$('title');
// The light and weather the clock gives the world are also what the soundscape goes by.
// The season the Menu or the date gives the trees is the one the animals call in. `early` is a
// season's first six weeks: the crickets stop with the first hard frosts of autumn.
const seasonStart={spring:59,summer:151,autumn:243,winter:334};
function soundSeason([,conditions]){
  if(!conditions?.season)return;
  const day=(conditions.yearProgress??0)*365;
  ambience?.setSeason(conditions.season,(day-seasonStart[conditions.season]+365)%365<45);
}
const skyAndSound={setTime(phase,conditions){sky=[phase,conditions];life?.setTime(phase,conditions);world.setTime(phase,conditions);soundSeason(sky);ambience?.setTime(phase,conditions);}};
const light=launchParams.get('light');
if(['day','dusk','night'].includes(light))$('light').value=light;
// season=spring, summer, autumn (or fall) or winter opens the campus in that season.
if(launchParams.has('season'))$('season').value=seasonChoice(launchParams.get('season'));
const campusClock=createCampusClock({world:()=>world&&skyAndSound,mode:$('light'),clockLabel:$('campusClock'),dateLabel:$('campusDate'),weatherLabel:$('weatherLine'),weatherChoice:$('weather'),initialWeather:launchParams.get('weather'),sharedSeason:launchParams.has('season'),seasonChoice:$('season'),active:()=>inGame});
// One line, on the title and in the map card, says how many are here: the room's count while
// Other visitors is connected, the heartbeat's otherwise.
const countLine=createCountLine({labels:[$('titleVisitors'),$('hudVisitors')],live:$('visitorsLive')});
createVisitorCount({onCount:n=>{
  countLine.beat(n);
  // A site with no heartbeat and no room has no count at all, and keeps no space for one.
  if(n===null&&!visitorsRoom)for(const id of ['titleVisitors','hudVisitors'])$(id).hidden=true;
}});
const visibleScreen=()=>document.body.dataset.screen;

function screen(name){
  if(name!=='play'){carillon?.stop();carillon?.silenceOthers();}
  visitors?.setPresent(name==='play');
  document.body.dataset.screen=name;
  titleScreen.hidden=name!=='title';
  atlas.hidden=name!=='atlas';
  $('play').hidden=name!=='play' && !(name==='title' && world && !fallback);
  $('play').inert=name!=='play';
  $('interior').hidden=name!=='interior';
  cancelAnimationFrame(tourFrame);
  previousTourFrame=0;
}

function drawTour(now){
  if(visibleScreen()!=='title'||loading||directory.open||document.hidden||!world||fallback)return;
  if(!previousTourFrame || now-previousTourFrame>=1000/30){
    const dt=previousTourFrame?Math.min(.2,(now-previousTourFrame)/1000):0;
    previousTourFrame=now;
    if(!reducedMotion.matches)tourTime+=dt;
    const walk=world.titleView(reducedMotion.matches?0:tourTime);
    world.update(0,tourTime);
    world.render();
    titleScreen.dataset.live='true';
    loadBar.done();
    if(walk && $('titlePlace').textContent!==walk)$('titlePlace').textContent=walk;
  }
  if(!reducedMotion.matches)tourFrame=requestAnimationFrame(drawTour);
}

async function startTour(){
  if(document.hidden||visibleScreen()!=='title'||loading||directory.open||fallback||navigator.connection?.saveData){if(!loading)loadBar.done();return;}
  try{
    if(!await prepareScene()||visibleScreen()!=='title'||loading||directory.open){if(!loading)loadBar.done();return;}
    $('play').hidden=false;
    // The reel is filmed in daylight whatever the campus clock says.
    world.setTime('day',campusClock.season());world.resize();
    cancelAnimationFrame(tourFrame);
    previousTourFrame=0;drawTour(performance.now());
  }catch(e){console.warn('Campus tour unavailable',e);loadBar.done()}
}
function home(){
  if(loading)return;
  hoop?.reset();life?.setLevel('off');
  minimap?.clearTrail();
  inGame=false;game?.title();cancelAnimationFrame(frame);
  $('osmCredit').hidden=true;
  screen('title');
  $('titlePlay').focus({preventScroll:true});
  world?.setTime('day',campusClock.season());
  startTour();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){cancelAnimationFrame(tourFrame);previousTourFrame=0}
  else if(visibleScreen()==='title')startTour();
});
reducedMotion.addEventListener('change',()=>{if(visibleScreen()==='title')startTour()});

function paint(){
  if(!inGame)return;
  const now=performance.now(),dt=Math.min(.075,(now-last)/1000);
  last=now;
  if(hallVisit){
    hallVisit.frame(dt,clock);
    frame=requestAnimationFrame(paint);return;
  }
  clock+=dt;
  campusClock.tick();
  game.update(dt,clock);
  hoop?.update(dt);
  if(hoop?.run.phase==='done')journal.visit('hoop');
  life?.update(dt,clock,population!=='off');
  visitors?.update(dt);
  if(ambience)ambience.update(dt);else if(sound.enabled)startAmbience();
  carillon.hear(game.state.x,game.state.z);
  if(!inGame)return;
  world.update(dt,clock,game.state);world.render();
  frame=requestAnimationFrame(paint);
}
// Holding Shift for a few seconds at a stroll, walk or jog: once a visit, say that the number keys go faster still.
let shiftSince=0,paceHintShown=false,paceHintTimer=0;
function showPaceHint(state){
  if(paceHintShown)return;
  if(!state.holdingRun||state.touchInput||state.speed<.5||paceIndex(state.pace)>=3){shiftSince=0;return;}
  const now=performance.now();
  shiftSince||=now;
  if(now-shiftSince<4000)return;
  const faster=paceShortcuts(currentBindings()).filter(([n])=>n>=4);
  if(!faster.length)return;
  $('paceHint').textContent='Go faster with '+faster.map(([n,name])=>n+' for '+name.toLowerCase()).join(' or ')+'.';
  paceHintShown=true;$('paceHint').hidden=false;
  paceHintTimer=setTimeout(()=>{$('paceHint').hidden=true},9000);
}
// A crew coming into sight on Lake Waban is named, whenever one is out: each boat once an outing,
// and no more than one note a minute.
const greetedCrews=new Set();
let lastCrewNote=-Infinity,crewTimer=0;
function greetCrew(state){
  const crew=world?.crewNear?.(state.x,state.z);
  if(!crew){if(!world?.crewNear?.(state.x,state.z,400))greetedCrews.clear();return;}
  const now=performance.now();
  if(greetedCrews.has(crew.id)||now-lastCrewNote<60000)return;
  greetedCrews.add(crew.id);lastCrewNote=now;
  $('crewNote').textContent=crew.crew==='team'?'Wellesley crew, out on Lake Waban in a '+crew.kind.toLowerCase()+'.':'A rowing class, out on Lake Waban in a barge.';
  $('crewNote').hidden=false;clearTimeout(crewTimer);crewTimer=setTimeout(()=>{$('crewNote').hidden=true},8000);
}
const currentBindings=()=>game?.getMovementSettings?.().bindings??loadMovementSettings().bindings;
const touchScreen=()=>matchMedia('(any-pointer:coarse)').matches;
function paceShortcuts(bindings){
  return paces.flatMap(({name},i)=>paceForKey('Digit'+(i+1),bindings)===null?[]:[[i+1,name]]);
}
function showControls(){
  const bindings=currentBindings(),key=action=>movementKeyLabel(bindings[action]);
  const move=['forward','left','back','right'].map(key).join(' ');
  const rows=[[move+' / ↑ ← ↓ →','Move'],[key('run'),'One pace faster'],[key('jump'),'Jump'],[key('bike'),'Bicycle'],
    [key('sit'),'Sit on a nearby bench or stand up'],['Drag / '+key('lookLeft')+' '+key('lookRight'),'Look around'],['Scroll','Camera distance']];
  if(!fallback){
    rows.push([key('view'),'Camera view'],[key('drop')+' / '+key('jump'),'Dive / surface'],
      [key('jump')+' / '+key('drop'),'Climb / drop from a ledge'],[key('wave'),'Wave to other visitors']);
  }
  rows.push(['M','Open campus map'],['Y','Toggle north-up minimap'],['Esc','Pause']);
  if(hoop)rows.push(['Enter','Take a hoop at the Tupelo Lane start ribbon']);
  for(const [number,name] of paceShortcuts(bindings))rows.push([number,name]);
  const keys=rows.map(([key,value])=>'<div class="keyline"><span>'+value+'</span><kbd>'+key+'</kbd></div>').join('');
  const touch='<p>Steer with the pad at bottom left. Tap the pace key beside it to go faster. Drag with one finger to look around and slide two fingers up or down together to zoom.</p>';
  const tips='<p>Walk up to a bench and choose Sit. Look around or move to stand up.</p><p>Choose Find a place on the campus map for directions. Walk into the water to wade and keep going to swim. On a bike, push forward to pedal, back to brake and sideways to steer.</p>';
  showPanel('Controls',touchScreen()?touch+tips+'<details class="guide-row"><summary>Keyboard controls</summary>'+keys+'</details>':keys+tips+touch);
}
function showPanel(heading,body){
  if(loading)return;
  if(inGame){game.pause();resumeOnClose=true}
  $('dialogBody').innerHTML='<h2 id="panelHeading">'+heading+'</h2>'+body;
  if(!dialog.open)dialog.showModal();
}
function guide(){
  showPanel('Field guide',places.map(p=>'<details class="guide-row" '+(p===selected?'open':'')+'><summary>'+icon(p.icon)+p.name+icon('down')+'</summary><p>'+p.description+'</p><button class="small-button" data-choose="'+p.id+'">Explore here</button></details>').join(''));
  if(!dialog.open)return;
  $('guideTab').classList.add('active');$('exploreTab').classList.remove('active');
  for(const b of dialog.querySelectorAll('[data-choose]')) b.onclick=()=>{resumeOnClose=false;dialog.close();choose(b.dataset.choose);enter()};
}
dialog.addEventListener('close',()=>{
  $('guideTab').classList.remove('active');$('exploreTab').classList.add('active');
  if(resumeOnClose && inGame&&!document.querySelector('dialog[open]'))game.resume();
  resumeOnClose=false;
});
$('guideTab').onclick=e=>{e.preventDefault();guide()};$('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
$('help').onclick=showControls;
$('about').onclick=()=>showPanel('About the map','<p>Made by <a href="https://x.com/katswint" target="_blank" rel="noopener">Kat Swint</a>.</p><p>An independent exploration of Wellesley College. Built with techniques described by the <a href="https://stanfordsimulator.com/" target="_blank" rel="noopener">Stanford Simulator</a> project.</p><p>The campus atlas and the 2D walking map are drawn from the map data. The walkable campus uses building footprints, paths, and shoreline from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> and elevations from USGS 3DEP. Campus geometry also incorporates MassGIS building data. Tree crowns follow a 2021 LiDAR survey, with selected trees identified by College and town inventories. '+(interiorsOpen?'In Buildings &amp; rooms, each interior links to its references and describes which details are known.':'Interiors are coming soon.')+'</p><p><a href="./map-data.js" download>Download the map data</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a> · <a href="./field-guide/">Read the sourced field guide</a></p>');
function campusMap(){
  if(loading)return;
  loadBar.done();
  minimap?.clearTrail();$('osmCredit').hidden=true;inGame=false;game?.title();cancelAnimationFrame(frame);
  screen('atlas');
  zoom=1;panX=panY=0;
  loadAtlasPhoto();
  sizeArt();
  select.focus({preventScroll:true});
}
$('exploreTab').onclick=campusMap;$('leave').onclick=campusMap;
// The depth of water under a swimmer, and how far down a diver is. It is not a live
// region: the figures change with every stroke.
const metres=new Intl.NumberFormat(undefined,{minimumFractionDigits:1,maximumFractionDigits:1});
function showWaterDepth(state){
  const readout=$('waterDepth');
  let text='';
  if(state.swimming&&state.waterDepth>0){
    const deep=metres.format(state.waterDepth)+'\u00a0m',keys=game?.getMovementSettings().bindings;
    text=state.underwater?metres.format(state.diveDepth)+'\u00a0m down · water '+deep+' deep':'Water '+deep+' deep';
    if(keys&&!state.touchInput)text+=state.diveDepth>.25
      ?'\nHold '+movementKeyLabel(keys.jump)+' to rise, '+movementKeyLabel(keys.drop)+' to dive'
      :'\nHold '+movementKeyLabel(keys.drop)+' to dive';
  }
  if(readout.textContent!==text)readout.textContent=text;
  readout.hidden=!text;
}
const showBench=createBenchPrompt($('benchAction'),$('benchHint'),$('viewport'),()=>game);
function stateUpdate(state){
  if(!geo||!inGame)return;
  const atHouseSite=Math.hypot(state.x-258,state.z+155)<32;
  $('houseHistory').hidden=!historicalWhitinHouse&&!atHouseSite;
  minimap?.update(state);
  ambience?.hear(state);
  visitors?.report(state);
  stepAside(state);
  showBench(state);
  updateEntrance(state);
  showTowerConsole(state);
  const classTree=showClassTree?.(state);
  const landscape=showLandscape?.(state);
  journal.update(state,{hoop,landscape,historicalLabyrinth});
  $('bike').disabled=Boolean(state.swimming||state.wading);
  if(state.pace&&$('pace').value!==state.pace)$('pace').value=state.pace;
  const jumpLabel=state.climbOut?'Climb out':'Jump';
  if($('jump').textContent!==jumpLabel)$('jump').textContent=jumpLabel;
  const waterAction=state.underwater?'Diving':state.swimming?'Swimming':state.wading?'Wading':'';
  showWaterDepth(state);
  // Easter egg: each time the explorer steps into Lake Waban, a warning shows for a few seconds.
  const inLake=Boolean(waterAction&&state.waterName==='Lake Waban');
  if(inLake&&!wasInLake){$('lakeWarning').hidden=false;clearTimeout(lakeTimer);lakeTimer=setTimeout(()=>{$('lakeWarning').hidden=true},8000);}
  wasInLake=inLake;
  showPaceHint(state);
  greetCrew(state);
  if(comparisonStation&&Math.hypot(state.x-comparisonStation.arrival[0],state.z-comparisonStation.arrival[1])>8)comparisonStation=null;
  const garden=nearbyGarden?.(state.x,state.z);
  const gardenName=historicalLabyrinth&&garden?.id==='woodland-labyrinth'?exteriorViews['woodland-labyrinth'].name:garden?.name;
  // An entrance shown from outside only (no rooms yet) is named by its approach.
  const formerDoor=Math.hypot(state.x-pendletonChemistryArch[0],state.z-pendletonChemistryArch[1])<10;
  const approachName=nearPortal?.exteriorOnly?nearPortal.approachLabel:formerDoor?'Pendleton · Former Chemistry entrance':null;
  $('chemistryWay').hidden=!formerDoor||!!nearPortal||!state.active||!!minimap?.trail;
  const place=(waterAction&&state.waterName)||approachName||classTree?.name||landscape?.name||placeNames?.at(state.x,state.z,{door:atDoor,garden:gardenName,station:comparisonStation?.name,
    approach:roomDirectory?.exteriorApproachAt?.(state.x,state.z)?.name})||'Wellesley College';
  const locationText=state.seated?(state.bench.kind==='path'?place:state.bench.name)+' · Seated':waterAction?place+' · '+waterAction:place;
  if($('currentPlace').textContent!==locationText)$('currentPlace').textContent=locationText;
}
function pauseMenu(){
  showPanel('Exploration paused','<button class="primary" id="resumeGame">Resume exploring</button><button class="paper-btn" id="backAtlas" style="width:100%;justify-content:center;margin-top:8px">Choose a starting point</button><button class="paper-btn" id="pauseHome" style="width:100%;justify-content:center;margin-top:8px">Main menu</button>');
  if(minimap?.trail)$('backAtlas').textContent='End directions and choose a starting point';
  $('pauseHome').onclick=()=>{resumeOnClose=false;dialog.close();home()};
  $('resumeGame').onclick=()=>dialog.close();$('backAtlas').onclick=()=>{resumeOnClose=false;dialog.close();campusMap()};
}
let nearbyGarden,showClassTree,showLandscape;
const callbacks={onState:stateUpdate,onBikeChange:riding=>{$('bike').querySelector('span').textContent=riding?'Dismount':'Bicycle'},onPause:pauseMenu};
// The room takes a wave every two seconds; alone, or with the room off, the explorer still waves.
callbacks.onWave=()=>link?link.wave():true;
callbacks.canSit=()=>!hoop?.active;
callbacks.hoopKey={label:()=>hoop?.keyLabel()??null,press:()=>hoop?.press()};
// The touch keys go in the same corner as the map card, so the page's layout keeps the two apart.
callbacks.keysHost=$('hudCorner');
async function prepareScene(){
  if(scenePromise)return scenePromise;
  scenePromise=(async()=>{
    const canvas=document.createElement('canvas');
    const options={alpha:false,antialias:true,powerPreference:'high-performance'};
    let context;
    try{
      context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
      if(!context)return false;
      const [source,scene]=await Promise.all([import('./map-data.js'),import('./world.js')]);
      geo=source.geo;world=scene.createWorld($('viewport'),context);
      return true;
    }catch(e){
      console.warn('Using campus walking map',e);
      world?.dispose();world=null;$('viewport').replaceChildren();
      context?.getExtension('WEBGL_lose_context')?.loseContext();return false;
    }
  })();
  return scenePromise;
}
async function enter(resume=false,building=null,view=null){
  if(loading)return;
  startSound();
  // Opened now, while the campus loads, so the first stride is not where the page stops to open it.
  sound.prepare();
  // A walk begun from a control takes that control's focus with it. A link straight into the campus has none to take.
  const fromControl=Boolean(document.activeElement&&document.activeElement!==document.body);
  minimap?.clearTrail();cancelAnimationFrame(tourFrame);
  loading=true;$('enter').disabled=$('titlePlay').disabled=true;
  loadBar.start();
  $('enter').textContent='Opening campus…';$('titleStatus').textContent='Opening campus…';$('loadStatus').hidden=true;
  try{
    if(!game){
      if(await prepareScene()){
        try{
          const control=await import('./game.js');
          game=control.createGame(world,callbacks);
        }catch(e){
          console.warn('Player graphics unavailable',e);
          game?.dispose();game=null;world?.dispose();world=null;$('viewport').replaceChildren();
          scenePromise=Promise.resolve(false);
        }
      }
      if(!game){
        const [source,map]=await Promise.all([import('./map-data.js'),import('./walk-map.js')]);
        geo=source.geo;({game,world}=map.createMapGame($('viewport'),geo,callbacks));fallback=true;delete titleScreen.dataset.live;
      }
    }
    if(!minimap){
      const {createMinimap}=await import('./minimap.js');
      minimap=createMinimap($('play'),geo,{game,world,onWalkRequest:startDavisWalk,
        onRouteRequest:pin=>navigation?.startAt(pin)??false,onTrailEnd:()=>navigation?.ended(),onFindPlace:()=>navigation?.open(),nameAt:(x,z)=>navigation?.placeAt(x,z)});
    }
    // Keep the bells in the session across deploys. Audio still starts only after a gesture.
    carillon??=createCarillon({tower:geo.landmarks.find(l=>l.id==='galen-stone-tower'),
      makeContext:sound.unlock,output:()=>sound.channel('carillon')});
    if(!navigation){
      const {createNavigation}=await import('./navigation.js');
      navigation=createNavigation({geo,game,world,minimap,dialog:$('placeFinder'),onChange:routeAddress,
        afterClose(){if(inGame&&!document.querySelector('dialog[open]'))game.resume();if(inGame)$('viewport').focus({preventScroll:true});}});
    }
    showLandscape??=createLandscapeGuide({world,prompt:$('landscapeInfo'),showPanel,dialog,route:site=>navigation.start(site)});
    showClassTree??=classTreeGuide({geo,prompt:$('classTree'),showPanel,dialog,read:()=>journal.visit('tree'),
      route:tree=>navigation.start({id:null,name:tree.name,target:tree.target,approach:tree.approach})});
    if(!nearbyGarden)({nearbyBotanicCollection:nearbyGarden}=await import('./botanic-map.js'));
    placeNames??=(await import('./place-name.js')).createPlaceNames(geo,id=>id!=='whitin-house'||historicalWhitinHouse);
    if(!hoop){
      const {createHoopRolling}=fallback?await import('./hoop-map.js'):await import('./hoop-rolling.js');
      hoop=createHoopRolling({container:$('play'),promptHost:$('playNotes'),geo,game,world,onStart:minimap.clearTrail});
    }
    $('hoopMenu').hidden=!hoop;
    if(!life){
      try{
        const actors=fallback?(await import('./campus-life-map.js')).createMapLife(world,geo)
          :(await import('./campus-life.js')).createCampusLife(world);
        life=createLifeController(actors,world,game,reducedMotion,$('lifeNote'));
      }catch(error){console.warn('Campus life unavailable',error);}
    }
    life?.setLevel(population);life?.setTime(...sky);showVisitors();
    const l=geo.landmarks.find(l=>l.id===selected.id);
    if(!l)throw new Error('Missing destination');
    const [x,z]=l.arrival||[l.x,l.z];
    const yaw=Math.hypot(l.x-x,l.z-z)>1?Math.atan2(l.x-x,l.z-z):Math.PI;
    priorWalk=null;nearPortal=null;
    if(!resume){
      historicalWhitinHouse=Boolean(view?.historicalWhitinHouse||building?.id==='whitin-house');
      world.setHistoricalWhitinHouse?.(historicalWhitinHouse);
      historicalLabyrinth=Boolean(view?.historicalLabyrinth);
      world.setHistoricalLabyrinth?.(historicalLabyrinth);
      $('houseHistory').textContent=historicalWhitinHouse?'Whitin House · 2023 | Return to today':'See Whitin House in 2023';
    }
    screen('play');inGame=true;world.resize();campusClock.tick(true);
    // View links choose a location and bearing. Keep the player's camera preference.
    if(view){
      const [vx,vz]=view.arrival;
      game.start({x:vx,z:vz,yaw:Math.atan2(view.target[0]-vx,view.target[1]-vz),facing:view.facing,pitch:view.pitch,mapZoom:view.mapZoom});
    }else if(building)game.start({x:building.arrival[0],z:building.arrival[1],yaw:building.yaw});
    else if(resume===true && hasExplored)game.resume();
    else game.start({x:l.x,z:l.z,yaw,pitch:selected.pitch});
    // Camera changes report the old position. Name this view once the walker has arrived.
    if(!resume)comparisonStation=view?.comparison?view:null;
    hasExplored=true;$('osmCredit').hidden=false;
    $('play').setAttribute('aria-label',fallback?'Campus walking map':'3D campus');
    cancelAnimationFrame(frame);last=performance.now();paint();
    $('settings').hidden=false;
    startVisitors();
    arrivalCheck=performance.now()+3000;
    stateUpdate(game.state);
    if(pendingRoute){const id=pendingRoute;pendingRoute=null;if(!navigation.startById(id))routeAddress(null);}
    if(!roomDirectory)loadRoomDirectory().then(()=>{if(inGame)updateEntrance(game.state)}).catch(()=>{});
    // The control is hidden by now, so its focus moves to the view. With no control, focusing the view
    // would draw a ring round the whole screen for a visitor who has pressed nothing.
    $('viewport').tabIndex=-1;
    if(fromControl)$('viewport').focus({preventScroll:true});
  }catch(err){
    console.error(err);inGame=false;game?.title();screen('atlas');loadAtlasPhoto();$('loadStatus').hidden=false;
    $('loadStatus').textContent='The campus could not load. Please try again.';sizeArt();
  }finally{loading=false;loadBar.done();$('enter').disabled=$('titlePlay').disabled=false;$('titleStatus').textContent='';$('enter').innerHTML=icon('walk')+'Enter campus'}
}
$('enter').onclick=()=>enter();
$('houseHistory').onclick=()=>{
  openExteriorView(historicalWhitinHouse?'whitin-house-site':'whitin-house-2023');
};

async function loadRoomDirectory(){
  roomDirectory??=await import('./room-directory.js');
  return roomDirectory;
}
let arcadeDoorSide=null;
function updateEntrance(state){
  const canEnter=state.active&&state.move==='ground'&&!directory.open&&!dialog.open;
  arcadeDoorSide=canEnter?nearbyArcadeDoor(state.x,state.z):null;
  $('arcadeDoor').hidden=!arcadeDoorSide;
  if(arcadeDoorSide)$('arcadeDoor').textContent=arcadeDoorSide==='street'?'Open door to Central Street':'Open door to Hazard Quad';
  // The card names the door a rider or a jumper is at too: only walking in needs feet on the ground.
  let portal=state.active?roomDirectory?.nearestPortal(state.x,state.z)??null:null;
  if(!historicalWhitinHouse&&portal?.building.id==='whitin-house')portal=null;
  atDoor=portal?.building??null;
  nearPortal=canEnter?portal:null;
  world?.setEntrancePortal?.(interiorsOpen&&!nearPortal?.exteriorOnly?nearPortal:null);
  const candidate=nearPortal?.building??null;
  const crossing=canEnter&&!loading&&crossesThreshold(nearPortal,priorWalk,state);
  priorWalk=canEnter?{x:state.x,z:state.z}:null;
  if(crossing&&interiorsOpen){
    visitInterior(candidate,roomDirectory.walkInRoom(candidate.id,nearPortal),nearPortal);
    return;
  }
  if(candidate!==nearDoor){
    // The notice stays until the walker leaves the door that prompted it.
    if(nearDoor)$('interiorsSoon').hidden=true;
    nearDoor=candidate;
    if(candidate)$('nearbyDoor').textContent='Enter '+candidate.name;
  }
  const button=$('nearbyDoor'),hidden=!candidate||!interiorsOpen||Boolean(nearPortal?.exteriorOnly);
  if(button.hidden!==hidden)button.hidden=hidden;
  if(crossing)$('interiorsSoon').hidden=false;
}
function dismissDirectory(){
  directoryOrigin=null;
  if(directory.open)directory.close();
}
async function openDirectory(buildingId,roomId){
  if(loading||directory.open)return;
  directoryOrigin=visibleScreen();
  if(inGame)game.pause();
  cancelAnimationFrame(tourFrame);
  $('roomDirectoryStatus').textContent='Loading buildings…';$('roomForm').hidden=true;
  directory.showModal();
  try{
    const catalog=await loadRoomDirectory();
    if(!directory.open)return;
    catalog.showRoomChoices(directory,{buildingId,roomId,
      canWalk:id=>inGame&&navigation?.places.some(place=>place.id===id),
      onWalk:id=>navigation.startById(id),
      onVisit:visitInterior,onOutside:(building,roomId)=>{dismissDirectory();enterAtRoomDoor(building,roomId);}
    });
    $(touchScreen()?'roomBuilding':'roomSearch').focus({preventScroll:true});
  }catch{
    if(directory.open)$('roomDirectoryStatus').textContent='Buildings could not load. Close the directory and try again.';
  }
}
directory.addEventListener('close',()=>{
  const origin=directoryOrigin;directoryOrigin=null;
  if(origin==='play'&&inGame&&!document.querySelector('dialog[open]'))game.resume();
  else if(origin==='title'&&visibleScreen()==='title')startTour();
});
$('closeDirectory').onclick=()=>directory.close();
$('titleBuildings').onclick=()=>openDirectory();
$('browseBuildings').onclick=()=>openDirectory(nearDoor?.id);
$('arcadeDoor').onclick=()=>{
  if(!arcadeDoorSide)return;
  const {point,yaw}=arcadeDoorDestination(arcadeDoorSide);
  game.teleport(...point,yaw);
};
$('nearbyDoor').onclick=()=>{if(nearDoor&&!nearPortal?.exteriorOnly)visitInterior(nearDoor,roomDirectory.walkInRoom(nearDoor.id,nearPortal),nearPortal);};

function enterAtRoomDoor(building,roomId){
  const portal=roomDirectory?.roomEntrance(building.id,roomId);
  return enter(false,building,portal?{name:building.name,arrival:portal.cameraArrival??portal.arrival,target:portal.door,pitch:portal.pitch??0,comparison:!!portal.cameraArrival}:null);
}
// While interiors are closed, a visit starts outside at the room's door instead.
async function startAtDoor(building,roomId){
  dismissDirectory();
  await enterAtRoomDoor(building,roomId);
  if(inGame)$('interiorsSoon').hidden=false;
}
async function visitInterior(building,roomId,approach=null,initialView=null){
  if(loading||visibleScreen()==='interior')return;
  if(!interiorsOpen)return startAtDoor(building,roomId);
  startSound();
  const visit=++indoorVisit;
  const controller=new AbortController();
  indoorAbort=controller;returnPortal=approach??roomDirectory?.roomEntrance(building.id,roomId);priorWalk=null;
  dismissDirectory();
  inGame=false;game?.stand();game?.pause();cancelAnimationFrame(frame);
  nearDoor=null;$('nearbyDoor').hidden=true;
  indoorBuilding=building;
  soundIndoors(true);
  screen('interior');
  const viewport=$('interiorViewport');
  $('roomLoad').textContent='Opening '+building.name+'…';
  try{
    const [catalog,{createInteriorSession}]=await Promise.all([loadRoomDirectory(),import('./interiors.js')]);
    if(indoorVisit!==visit)return;
    const session=await createInteriorSession(viewport,{place:building,rooms:catalog.roomsIn(building.id),
      initialRoomId:roomId,initialView:initialView??approach?.view,onExit:leaveInterior,signal:controller.signal});
    if(indoorVisit!==visit){session.dispose();return;}
    indoorSession=session;
    $('roomLoad').textContent='';
    viewport.querySelector('canvas')?.focus({preventScroll:true});
  }catch(error){
    if(indoorVisit!==visit)return;
    console.warn('Building interior unavailable',error);
    $('roomLoad').textContent='This interior could not load. Go outside to return to campus.';
    $('leaveBuilding').focus({preventScroll:true});
  }
}
function leaveInterior(){
  if(!indoorBuilding)return;
  indoorVisit++;
  indoorAbort?.abort();indoorAbort=null;
  const building=indoorBuilding;indoorBuilding=null;
  soundIndoors(false);
  indoorSession?.dispose();indoorSession=null;
  $('roomLoad').textContent='Returning to campus…';
  const approach=returnPortal;returnPortal=null;
  if(approach){
    const [x,z]=approach.arrival,[dx,dz]=approach.door;
    enter(false,null,{arrival:[x,z],target:[2*x-dx,2*z-dz],pitch:0,historicalWhitinHouse:building.id==='whitin-house'});
  }else enter(false,building);
}
const leaveButton=$('leaveBuilding');
leaveButton.onclick=leaveInterior;
// After panning a room, a touch can end on this button without a native click.
leaveButton.addEventListener('touchend',event=>{
  if(event.touches.length||event.changedTouches.length!==1)return;
  const {clientX,clientY}=event.changedTouches[0];
  if(!leaveButton.contains(document.elementFromPoint(clientX,clientY)))return;
  event.preventDefault();
  leaveInterior();
},{passive:false});
$('bike').onclick=()=>game?.toggleBike();$('jump').onclick=()=>game?.jump();
function showSound(){
  const on=sound.enabled;
  for(const id of ['sound','soundMenu'])$(id).setAttribute('aria-pressed',String(on));
  $('sound').title=on?'Turn campus sounds off':'Turn campus sounds on';
  $('sound').innerHTML=icon(on?'audio':'mute');
  $('soundStatus').textContent=on?'On':'Off';
  $('muteMenu').textContent=sound.muted?'Unmute all sound':'Mute all sound';
  $('muteMenu').setAttribute('aria-pressed',String(sound.muted));
}
// The birds, water and weather load on the first frame of a walk with sound on.
function startAmbience(){
  if(ambience||ambienceLoading||!geo||!game)return;
  ambienceLoading=Promise.all([import('./soundscape.js'),import('./sound-places.js'),import('./swimming.js')]).then(([scape,place,swim])=>{
    const water=swim.buildWaterQuery(geo,world?.groundHeight);
    ambience=scape.createSoundscape({engine:sound,places:place.buildSoundPlaces(geo,{shoreAt:water.shoreAt})});
    soundSeason(sky);ambience.setTime(...sky);ambience.hear(game.state);ambience.setIndoors(Boolean(indoorBuilding));
    soundscape.attach(ambience);
    // The animals on the ground are the ones heard: a goose that takes off honks from where it is.
    if(world.wildlife)world.wildlife.onVoice=(kind,x,z)=>soundscape.voice(kind==='frog'?'bullfrog':kind,x,z);
  }).catch(e=>console.warn('Campus sounds unavailable',e));
}
// Inside a building the campus frame loop is stopped, so the soundscape is stepped from here:
// the rain and the road come faintly through the walls.
let indoorSoundFrame=0,indoorSoundLast=0;
function soundIndoors(on){
  cancelAnimationFrame(indoorSoundFrame);indoorSoundFrame=0;
  ambience?.setIndoors(on);
  if(!on)return;
  indoorSoundLast=performance.now();
  const step=now=>{
    indoorSoundFrame=requestAnimationFrame(step);
    const dt=Math.min(.075,Math.max(0,(now-indoorSoundLast)/1000));
    indoorSoundLast=now;
    if(ambience)ambience.update(dt);else if(sound.enabled)startAmbience();
  };
  indoorSoundFrame=requestAnimationFrame(step);
}
// The buttons show the visitor's choice at once. They do not wait for the browser to start the
// audio, which it may put off, and a browser with no audio leaves them working and silent.
function toggleSound(){
  sound.setEnabled(!sound.enabled);
  showSound();
}
$('sound').onclick=$('soundMenu').onclick=toggleSound;
$('muteMenu').onclick=()=>{sound.setMuted(!sound.muted);showSound();radio.refresh();};
// WZLY, the College's radio station: off until the visitor turns it on, every visit.
const radioWords={off:'Off',tuning:'Tuning…',playing:'On',silent:'No signal'};
const radio=createRadio({engine:sound,onChange:state=>{$('radioStatus').textContent=radioWords[state];}});
$('radioMenu').onclick=()=>{radio.setOn(!radio.on);$('radioMenu').setAttribute('aria-pressed',String(radio.on));};
// Each slider answers with what it sets; the returned function moves it, as Reset levels does.
function soundSlider(id,initial,set,describe){
  const input=$(id);
  const describeValue=()=>input.setAttribute('aria-valuetext',describe(input.valueAsNumber));
  const show=value=>{input.value=String(Math.round(value*100));describeValue();};
  input.oninput=()=>{set(input.valueAsNumber/100);describeValue();};
  show(initial);
  return value=>{set(value);show(value);};
}
const percent=value=>value===0?'Off':value+'%';
const soundLevels=[
  [soundSlider('volume',sound.volume,value=>{sound.setVolume(value);radio.refresh();},value=>value+'%'),defaultVolume],
  [soundSlider('birdActivity',sound.birdActivity,sound.setBirdActivity,value=>value===0?'Off':value+'% of bird calls'),defaultBirdActivity],
  ...[...$('soundMixer').querySelectorAll('[data-mix]')].map(input=>{
    const name=input.dataset.mix;
    return [soundSlider(input.id,sound.mix[name],value=>{sound.setMix(name,value);if(name==='radio')radio.refresh();},percent),defaultMix];
  })];
$('resetMix').onclick=()=>{for(const [move,value] of soundLevels)move(value);};
// The walk goes on while the Sound window is open, so every change is heard as it is made.
// The game's windows open over the walk without pausing it. Settings leads to Sound, which opens over it
// and goes back to it when closed; once the last window closes, the walk has the keys again.
const openWindow=id=>{
  if(document.querySelector('dialog[open]:not(.game-window)'))return;
  game?.resetInput();
  if(id==='settingsWindow'){
    const bindings=currentBindings(),keys=paceShortcuts(bindings).map(([n,name])=>n+' '+name.toLowerCase());
    $('paceKeys').textContent=touchScreen()?'Tap the pace key by the pad to speed up. After Sprint, it returns to Stroll.':
      (keys.length?keys.join(', ')+'. ':'')+'Hold '+movementKeyLabel(bindings.run)+' to go one pace faster.';
  }
  $(id).showModal();
};
$('settingsMenu').onclick=()=>openWindow('settingsWindow');
$('timeButton').onclick=()=>openWindow('timeWindow');
$('soundWindow').onclick=()=>openWindow('soundMixer');
$('controlsWindow').onclick=()=>{$('settingsWindow').close();showControls();};
for(const id of ['settingsWindow','timeWindow','soundMixer'])$(id).addEventListener('close',()=>{if(inGame&&!document.querySelector('dialog[open]'))$('viewport').focus({preventScroll:true});});
showSound();
sizeArt();

// Other visitors, drawn as explorers in their own outfits. Off entirely, with no request made and
// the Menu controls hidden, until a room address is configured. The room is joined from the title
// screen, so the head count can show there; one connection per page load, idle while nobody moves.
// The explorers load with the 3D walk. The choices are kept like the other Menu choices.
const visitorsKey='wellesley.visitors',nameKey='wellesley.visitorName',namesKey='wellesley.visitorNames',othersBellsKey='wellesley.othersBells';
let visitorsOn=true,namesOn=true,myName='',othersBellsOn=true;
try{visitorsOn=localStorage.getItem(visitorsKey)!=='off';namesOn=localStorage.getItem(namesKey)!=='off';othersBellsOn=localStorage.getItem(othersBellsKey)!=='off';myName=(localStorage.getItem(nameKey)??'').slice(0,64);}catch{}
let link=null,linkReady=null,linkStatus='connecting',arrivalCheck=0;
// What the Menu says about the connection, in a few words. No dialogs: the walk carries on regardless.
const visitorsWords={connecting:'Connecting…',connected:'Connected',retrying:'Trying again…',full:'Full, trying later',limit:'Today’s limit reached',refused:'Unavailable'};
function showVisitors(){
  $('visitorsMenu').setAttribute('aria-pressed',String(visitorsOn));
  $('visitorsStatus').textContent=visitorsOn?visitorsWords[linkStatus]??'On':'Off';
  const shown=Boolean(visitorsRoom)&&visitorsOn;
  $('nameRow').hidden=$('namesMenu').hidden=!shown;
  $('wave').hidden=fallback||(!shown&&(!life||population==='off'));
  $('wave').setAttribute('aria-keyshortcuts',movementKeyLabel(currentBindings().wave));
  $('namesMenu').setAttribute('aria-pressed',String(namesOn));
  $('namesStatus').textContent=namesOn?'On':'Off';
  $('othersBellsMenu').hidden=!shown;
  $('othersBellsMenu').setAttribute('aria-pressed',String(othersBellsOn));
  $('othersBellsStatus').textContent=othersBellsOn?'On':'Off';
}
// Other visitors playing the carillon are heard from the tower, louder the nearer it is, while
// walking outside with campus sounds on. A line says who is playing, and what.
let othersNoteTimer=0;
function hearOthersBells(kind,id,value){
  if(kind!=='bells'&&kind!=='tune')return;
  if(!othersBellsOn||visibleScreen()!=='play'||!sound.running)return;
  if(!carillon)return;
  const tune=kind==='tune'&&value?tunes.find(t=>t.id===value):null;
  if(kind==='bells')carillon.echo(value);else carillon.echoTune(tune);
  if(kind==='tune'&&!tune)return;
  const who=(namesOn&&link?.known.get(id)?.name)||'Another visitor';
  const text=tune?.popup??(tune?who+' is playing “'+tune.title+'” on the carillon.':who+' is playing the carillon.');
  const note=$('carillonNote');
  if(note.textContent!==text||note.hidden){note.textContent=text;note.hidden=false;}
  clearTimeout(othersNoteTimer);othersNoteTimer=setTimeout(()=>{note.hidden=true;},tune?12000:6000);
}
function startLink(){
  if(!visitorsRoom)return Promise.resolve(null);
  linkReady??=import('./visitors-link.js').then(({createVisitorLink})=>{
    link=createVisitorLink({address:visitorsRoom,onCount:n=>countLine.room(n),
      onStatus:status=>{
        linkStatus=status;showVisitors();
        // A first join may find somebody standing exactly where this visitor arrived.
        if(status==='connected')arrivalCheck=performance.now()+3000;
      }});
    link.setName(myName);link.subscribe(hearOthersBells);link.setEnabled(visitorsOn);
    return link;
  }).catch(e=>{console.warn('Other visitors unavailable',e);return null;});
  return linkReady;
}
async function startVisitors(){
  if(!visitorsRoom||fallback||!game?.groundAt||visitors)return;
  const shared=await startLink();
  if(!shared||visitors||!inGame)return;
  try{
    const {createVisitors}=await import('./visitors.js');
    visitors??=createVisitors({link:shared,scene:world.scene,camera:world.camera,ground:game.groundAt,benches:world.benches,calm:()=>reducedMotion.matches,names:()=>namesOn});
    visitors.setPresent(visibleScreen()==='play');
  }catch(e){console.warn('Other visitors unavailable',e);}
}
// For a few seconds after arriving, and after joining the room, a visitor standing inside another
// takes a step to the side, onto ground the game says an explorer can stand on.
function stepAside(state){
  if(!arrivalCheck)return;
  if(performance.now()>arrivalCheck||!visitors||!game?.spotFree){if(performance.now()>arrivalCheck)arrivalCheck=0;return;}
  if(state.move!=='ground'||state.speed>.2)return;
  const spot=clearSpot({x:state.x,z:state.z,facing:state.facing},visitors.positions(),game.spotFree);
  if(spot){arrivalCheck=0;game.teleport(spot.x,spot.z,state.yaw,state.pitch,state.facing);}
}
$('visitorsMenu').hidden=!visitorsRoom;
$('visitorsMenu').onclick=()=>{
  visitorsOn=!visitorsOn;
  try{localStorage.setItem(visitorsKey,visitorsOn?'on':'off');}catch{}
  if(visitorsOn)linkStatus='connecting';
  (visitors??link)?.setEnabled(visitorsOn);
  showVisitors();
};
$('othersBellsMenu').onclick=()=>{
  othersBellsOn=!othersBellsOn;
  try{localStorage.setItem(othersBellsKey,othersBellsOn?'on':'off');}catch{}
  if(!othersBellsOn){carillon?.silenceOthers();clearTimeout(othersNoteTimer);$('carillonNote').hidden=true;}
  showVisitors();
};
$('namesMenu').onclick=()=>{
  namesOn=!namesOn;
  try{localStorage.setItem(namesKey,namesOn?'on':'off');}catch{}
  showVisitors();
};
$('wave').onclick=()=>game?.wave?.();
// The name is checked when it is saved (Enter, the Save button, or leaving the field), never while
// typing. The rules (with their word list) load when the field is first used. A saved name was
// checked when it was saved, and the link checks it again before sending it.
const nameField=$('visitorName'),nameNote=$('visitorNameNote'),nameHelp=nameNote.textContent;
nameField.value=myName;
const nameRules=()=>import('./visitor-names.js');
nameField.addEventListener('focus',()=>nameRules().catch(()=>{}),{once:true});
async function saveName(){
  let rules;
  try{rules=await nameRules();}catch{nameNote.textContent='Names can’t be checked right now. Try again in a moment.';return;}
  const {checkName,nameAdvice}=rules;
  const {name,problem}=checkName(nameField.value);
  nameNote.classList.toggle('error',Boolean(problem));
  if(problem){
    nameField.setAttribute('aria-invalid','true');nameNote.textContent=nameAdvice[problem];
    return;
  }
  nameField.removeAttribute('aria-invalid');nameField.value=name;
  myName=name;
  try{name?localStorage.setItem(nameKey,name):localStorage.removeItem(nameKey);}catch{}
  link?.setName(name);
  nameNote.textContent=name?'Saved. Others nearby see “'+name+'”.':'No name. You walk unnamed.';
}
nameField.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();saveName();}});
nameField.addEventListener('change',saveName);
nameField.addEventListener('input',()=>{if(nameField.hasAttribute('aria-invalid')){nameField.removeAttribute('aria-invalid');nameNote.classList.remove('error');nameNote.textContent=nameHelp;}});
$('visitorNameSave').onclick=saveName;
showVisitors();
startLink();

$('settings').onclick=()=>{
  if(!game?.setAppearance){
    if(fallback&&game){
      game.pause();
      import('./character.js').then(({openCharacter})=>openCharacter({onClose:()=>{game.resume();$('viewport').focus();}}))
        .catch(()=>showPanel('Your explorer','<p>The outfitting desk could not load.</p>'));
    }
    return;
  }
  showPanel('Explorer settings','<div id="outfitPreview" role="group" aria-label="Explorer preview"></div><div id="preferences"></div>');
  const form=$('preferences'),stage=$('outfitPreview');
  let preview;
  dialog.addEventListener('close',()=>preview?.dispose(),{once:true});
  game.previewAppearance(stage).then(made=>{
    if(!stage.isConnected||!dialog.open){made.dispose();return;}
    preview=made;
    preview.setOutfit(game.appearance);
    const turn=document.createElement('button');
    turn.type='button';turn.textContent='Turn';turn.onclick=()=>preview.rotate(Math.PI/2);
    stage.append(turn);
  }).catch(()=>{stage.textContent='Preview unavailable';});
  function applyAppearance(change){
    game.setAppearance(change);
    preview?.setOutfit(game.appearance);
  }
  function setting(label,options,current,change) {
    const row=document.createElement('label');
    row.className='preference';
    row.append(document.createTextNode(label));
    const input=document.createElement('select');
    for(const [key,name] of options)input.add(new Option(name,key));
    input.value=current;
    input.onchange=()=>change(input.value);
    row.append(input);form.append(row);
  }
  const look=game.appearance,pickers=[];
  function colourSetting(label,key){
    const row=document.createElement('details'),summary=document.createElement('summary');
    row.className='colour-preference';row.name='explorer-colour';
    summary.className='preference';summary.textContent=label;
    const chip=document.createElement('span');
    chip.className='preference-chip';chip.style.backgroundColor=look[key];summary.append(chip);
    const {field,setValue}=outfitColours(label,key,look[key],colour=>{
      classes.custom(key);
      applyAppearance({[key]:colour});
      chip.style.backgroundColor=colour;
    });
    pickers.push({key,chip,setValue});
    row.append(summary,field);form.append(row);
  }
  setting('Camera',[['walk','Walk'],['lawn','Lawn'],['tower','Tower'],['first-person','First person']],game.cameraMode,v=>game.setCamera(v));
  setting('Build',builds,look.build,v=>applyAppearance({build:v}));
  setting('Dressed for',seasons,look.season,v=>applyAppearance({season:v}));
  const classes=classPicker(form,()=>game.appearance,change=>{
    applyAppearance(change);
    for(const {key,chip,setValue} of pickers)if(change[key]){
      setValue(change[key]);chip.style.backgroundColor=change[key];
    }
  });
  colourSetting('Skin tone','skin');
  setting('Hair style',hairStyles,look.hairStyle,v=>applyAppearance({hairStyle:v}));
  colourSetting('Hair colour','hair');
  colourSetting('Coat or top colour','coat');
  colourSetting('Hat and scarf colour','hat');
  colourSetting('Trousers or shorts colour','legs');
  colourSetting('Boots or shoes colour','shoes');
  setting('Backpack',[['on','Carried'],['off','Left behind']],look.pack?'on':'off',v=>applyAppearance({pack:v==='on'}));
  colourSetting('Backpack colour','bag');
  if(world.setQuality)setting('Graphics',[['auto','Automatic'],['low','Low'],['high','High']],world.quality||'auto',v=>world.setQuality(v));
  if(game.getMovementSettings){
    mountMovementSettings(form,game);
    dialog.addEventListener('close',showVisitors,{once:true});
  }
};

$('titlePlay').onclick=()=>enter(true);

$('titleAtlas').onclick=campusMap;
$('atlasHome').onclick=home;
$('menuHome').onclick=home;
$('fullMap').onclick=()=>minimap?.open();
for(const p of paces)$('pace').add(new Option(p.name,p.id));
$('pace').onchange=()=>game?.setPace?.(paceIndex($('pace').value));
// The address names the place directions lead to, so the way there can be shared, and forgets it when they end.
function routeAddress(place){
  const url=new URL(location.href);
  if(place?.id)url.searchParams.set('to',place.id);else url.searchParams.delete('to');
  if(url.href!==location.href)history.replaceState(history.state,'',url);
}
// The menu, its native controls and any open dialog take precedence over play shortcuts.
$('hudOptions').addEventListener('toggle',()=>{
  if(!$('hudOptions').open)return;
  game?.resetInput();
  $('leave').textContent=minimap?.trail?'End directions and choose a starting point':'Choose a starting point';
});
window.addEventListener('keydown',event=>{
  if(!$('hudOptions').open||document.querySelector('dialog[open]'))return;
  if(event.key==='Escape'){
    event.preventDefault();
    $('hudOptions').open=false;
    $('hudOptions').querySelector('summary').focus({preventScroll:true});
  }
  event.stopImmediatePropagation();
},true);
$('hudOptions').addEventListener('click',e=>{if(e.target.closest('button'))$('hudOptions').open=false});
function visitFromMenu(view,after){
  if(hoop?.active)return;
  resumeOnClose=false;dialog.close();minimap?.clearTrail();
  enter(false,null,view).then(()=>{if(inGame){$('viewport').focus({preventScroll:true});after?.();}});
}
async function topiaryView(){
  if(!inGame)return;
  try{
    const {openTopiaryView}=await import('./landscape-guide.js');
    if(inGame)openTopiaryView(world,showPanel,dialog);
  }catch{showPanel('Hunnewell topiary','<p>This view could not load. You can still look across the lake from Tupelo Point.</p>');}
}
function clappVisit(){
  showPanel('Clapp Library','<h3>Special Collections · Fourth floor</h3>'+
    '<p>The library reopened in 2025. Removing a wall turned the narrow teaching room into a larger space with movable furniture.</p>'+
    '<p>The layout is still being verified. This visit stops outside the library.</p>'+
    '<p><a href="https://magazine.wellesley.edu/issues/summer-2026/reimagined" target="_blank" rel="noopener">Read about the renovation</a> · '+
    '<a href="https://library.wellesley.edu/special-collections/" target="_blank" rel="noopener">Explore the collections</a></p>'+
    '<button class="primary" id="walkClapp">Walk outside Clapp</button>');
  $('walkClapp').onclick=()=>visitFromMenu(exteriorViews['clapp-library-front']);
}
async function beginHall(startAt){
  if(!inGame||loading||hallVisit||hoop?.active)return;
  resumeOnClose=false;dialog.close();game.pause();visitors?.setPresent(false);
  $('hudOptions').open=false;
  const leave=()=>{
    hallVisit=null;game.setVisiting?.(false);
    visitors?.setPresent(true);game.resume();world.resize();last=performance.now();
    $('viewport').focus({preventScroll:true});
  };
  try{
    game.setVisiting?.(true);
    const {openCollegeHall}=await import('./college-hall-visit.js');
    hallVisit=await openCollegeHall({world,geo,game,ghost:launchParams.get('ghost')==='1',calm:reducedMotion,container:$('play'),fallback,leave,startAt});
    journal.visit('hall');
  }catch(error){
    leave();console.warn('College Hall unavailable',error);
    showPanel('College Hall','<p>This visit could not load. You can keep walking on campus.</p>');
  }
}
function showExplore(){
  $('hudOptions').open=false;
  const choices=[
    ['Scavenger hunt & journal','Follow eight clues, collect postcards and keep notes.',journal.open],
    ['Then and now · College Hall','Explore the green, Center and its galleries circa 1890.',()=>beginHall()],
    ['Academic Quad','Watch campus life between classes.',()=>visitFromMenu(gathering)],
    ['Tupelo Point','Follow the woodland trail to Lake Waban.',()=>visitFromMenu(landscapeVisit('tupelo-point'))],
    ['H. H. Hunnewell Arboretum','Visit the Kettle and look for the spring pool.',()=>visitFromMenu(landscapeVisit('hunnewell-arboretum'))],
    ['Hunnewell topiary','See the private Italian garden from across the lake.',()=>visitFromMenu(landscapeVisit('hunnewell-topiary'),topiaryView)],
    ['Clapp Library','Read about Special Collections and visit the exterior.',clappVisit],
    ['Class trees','Choose a class year and walk to its tree.',()=>showClassTree.open()]
  ];
  exploreCampus({showPanel,dialog,level:population,choices,fallback,
    setLevel(value){population=value;life?.setLevel(value);showVisitors();}});
  if(hoop?.active){
    const list=dialog.querySelector('.explore-choices');
    list.textContent='Finish the race to visit another part of campus.';
  }
}
$('exploreMenu').onclick=showExplore;
$('chemistryWay').onclick=()=>{
  if(!navigation.startById('pendleton-west'))navigation.open();
  else $('viewport').focus({preventScroll:true});
};
$('hoopMenu').onclick=()=>{$('hudOptions').open=false;hoop?.goToStart();$('viewport').focus();};
// The report records where the explorer stands when the menu item is chosen. The dialog loads on first use.
let bugReport=null;
$('reportBug').onclick=async()=>{
  if(loading||!inGame||!game)return;
  const {x,z,yaw,facing,pitch}=game.state;
  game.pause();
  try{
    bugReport??=(await import('./bug-report-dialog.js')).createBugReportDialog({onClosed:()=>{
      if(inGame)game.resume();
      $('viewport').focus({preventScroll:true});
    }});
    bugReport.open({x,z,yaw,facing,...(fallback?{}:{pitch}),mode:fallback?'map':'3d'});
  }catch(e){
    console.warn('Bug reporter unavailable',e);
    showPanel('Report a bug','<p>The bug reporter could not load. Check your connection and try again.</p>');
  }
};
// The console opens from the Menu, or from the button at the foot of the tower. While it is
// open the walk is paused and the bells are heard as the player in the cabin hears them.
function openCarillonConsole(){
  $('hudOptions').open=false;
  if(!carillon)return;
  try{
    carillonConsole??=createCarillonConsole({carillon,sound,onSound(){
      showSound();radio.refresh();
      for(const [input,value] of [[$('volume'),sound.volume],[$('mixCarillon'),sound.mix.carillon]]){
        input.value=String(Math.round(value*100));input.setAttribute('aria-valuetext',percent(input.valueAsNumber));
      }
    },
      onRing:bell=>link?.ring(bell),onTune:id=>link?.playTune(id),heard:()=>Boolean(link?.heard),onClose(){
      carillon.seat(false);
      if(inGame)game.resume();
      if(carillon.playing){
        $('carillonNote').textContent=carillonConsole.tune.popup??'The carillon in Galen Stone Tower plays “'+carillonConsole.tune.title+'”.';
        $('carillonNote').hidden=false;clearTimeout(carillonTimer);carillonTimer=setTimeout(()=>{$('carillonNote').hidden=true},9000);
      }
      $('viewport').focus({preventScroll:true});
    }});
    if(inGame)game.pause();
    $('carillonNote').hidden=true;
    carillon.seat(true);
    carillonConsole.open();
  }catch(e){console.warn('Carillon unavailable',e)}
}
$('carillonMenu').onclick=openCarillonConsole;
$('towerConsole').onclick=openCarillonConsole;
// Standing at the foot of the tower offers its console.
function showTowerConsole(state){
  const tower=geo.landmarks.find(l=>l.id==='galen-stone-tower');
  const hidden=!(tower&&state.active&&state.move==='ground'&&Math.hypot(state.x-tower.x,state.z-tower.z)<TOWER_REACH);
  if($('towerConsole').hidden!==hidden)$('towerConsole').hidden=hidden;
}
// The hour, struck at the real hour in Wellesley whatever time of day the sky shows. A strike that
// falls during a tune waits for the tune to end, for up to two minutes.
let hourChecked=Date.now(),hourWaiting=null;
setInterval(()=>{
  const now=Date.now(),last=hourChecked;hourChecked=now;
  if(!carillon)return;
  const due=hourStrike(last,now);
  if(due)hourWaiting={count:due.count,until:now+120000};
  if(!hourWaiting)return;
  if(now>hourWaiting.until||!sound.running||!['play','interior'].includes(visibleScreen())){hourWaiting=null;return;}
  if(carillon.playing)return;
  carillon.strikeHour(hourWaiting.count);hourWaiting=null;
},1000);
async function startHoop(){
  if(loading)return;
  await enter(true);
  if(inGame)hoop?.goToStart();
}
$('titleHoop').onclick=startHoop;
$('titleCustomize').onclick=async()=>{
  if(loading||visibleScreen()!=='title')return;
  screen('character');
  try{
    const {openCharacter}=await import('./character.js');
    await openCharacter({game,onClose:home});
  }catch(e){
    console.warn('Character editor unavailable',e);
    home();$('titleStatus').textContent='Character editor could not open. Please try again.';
  }
};
async function startDavisWalk(){
  if(loading)return;
  try{
    const {davisToLulu}=await import('./davis-to-lulu.js');
    await enter(false,null,davisToLulu.departure);
    if(inGame)minimap?.startWalk(davisToLulu.trail);
  }catch(error){
    console.warn('Davis walk unavailable',error);
    showPanel('Davis to Lulu','<p>The marked walk could not load. Open the campus map to try again.</p>');
  }
}
async function openExteriorView(id){
  const v=exteriorViews[id];
  await enter(false,null,{...v,comparison:true});
  if(!fallback||!inGame)return;
  showPanel(v.name,'<img class="walk-scene-still" src="./assets/view-'+id+'.webp" alt="'+v.name+' in the 3D simulator"><button class="primary" id="walkFromView">Walk from here</button>');
  $('walkFromView').onclick=()=>dialog.close();
}
// A bug report link keeps camera yaw, avatar facing and (in 3D) camera pitch separate.
// Both heading values must be valid for the link to count; otherwise it is ignored.
const reportedSpot=launchParams.has('at')
  ? await import('./bug-report-shared.js').then(({parseReportLink})=>parseReportLink(location.search)).catch(()=>null)
  : null;
const classVisit=launchParams.has('classTree')
  ?classTrees((await import('./map-data.js')).geo).find(t=>String(t.year)===launchParams.get('classTree'))
  :null;
if(reportedSpot){
  const {x,z,yaw,facing,pitch}=reportedSpot;
  enter(false,null,{arrival:[x,z],target:[x+Math.sin(yaw),z+Math.cos(yaw)],facing,pitch:pitch??.18});
}else if(classVisit)enter(false,null,{arrival:classVisit.arrival,target:classVisit.marker,pitch:.46,comparison:true,name:classVisit.name});
else if(/^rare-books(?:-manuscript|-botanical|-blake|-letters)?$/.test(viewId)){
  enter(false,null,exteriorViews['clapp-library-front']).then(()=>{if(inGame)clappVisit();});
}
else if(landscapeVisit(viewId)){
  enter(false,null,landscapeVisit(viewId)).then(()=>{if(viewId==='hunnewell-topiary')topiaryView();});
}
else if(viewId==='scavenger-hunt')enter().then(()=>{if(inGame)journal.open();});
else if(viewId==='college-hall')enter(false,null,{arrival:[-260.1,119.7],target:[-264,92],pitch:.12}).then(()=>beginHall(launchParams.get('stop')));
else if(viewId==='academic-quad')enter(false,null,gathering);
else if(viewId==='hoop-rolling')startHoop();
else if(viewId===davisWalkId)startDavisWalk();
else if(exteriorView){openExteriorView(viewId);
}else if(Object.hasOwn(featuredRooms,viewId)){
  const [buildingId,roomId,initialView]=featuredRooms[viewId];
  screen('title');
  loadRoomDirectory().then(({buildings})=>{
    const building=buildings.find(b=>b.id===buildingId);
    if(building)return visitInterior(building,roomId,null,initialView);
    return openDirectory(buildingId,roomId);
  }).catch(()=>openDirectory(buildingId,roomId));
}else if(launchParams.has('facade')){
  const id=launchParams.get('facade');
  if(id==='whitin-house'){
    openExteriorView('whitin-house-2023');
  }else{
    Promise.all([import('./exterior-lookouts.js'),loadRoomDirectory()]).then(([{exteriorLookouts,portraitLookouts},{buildings}])=>{
      if(!Object.hasOwn(exteriorLookouts,id))return openDirectory();
      const narrow=Object.hasOwn(portraitLookouts,id)&&matchMedia('(max-aspect-ratio: 1/1)').matches;
      const [x,z,tx,tz,pitch]=narrow?portraitLookouts[id]:exteriorLookouts[id];
      const building=buildings.find(b=>b.id===id);
      if(!building)return openDirectory();
      return enter(false,null,{name:building.name,arrival:[x,z],target:[tx,tz],pitch,comparison:true}).then(()=>{
        if(!fallback||!inGame)return;
        const i=Object.keys(exteriorLookouts).indexOf(id);
        const preview=narrow
          ? '<img class="walk-scene-still" src="./assets/view-'+id+'-portrait.webp" alt="'+building.name+' from the walking viewpoint">'
          : '<div class="exterior-thumb '+({'houghton-chapel':'facade-houghton ','pendleton-east':'facade-pendleton-east '}[id]??'')+'facade-col-'+(i%9)+' facade-row-'+Math.floor(i/9)+'" role="img" aria-label="Street-level simulator view"></div>';
        showPanel(building.name,'<div id="review-'+id+'">'+preview+'</div><button class="primary" id="walkFromView">Walk from here</button>');
        $('walkFromView').onclick=()=>dialog.close();
      });
    }).catch(()=>openDirectory());
  }
}else if(launchParams.has('outside')||launchParams.has('inside')||!interiorsOpen&&launchParams.has('building')){
  screen('title');
  const outside=launchParams.has('outside'),id=launchParams.get(outside?'outside':launchParams.has('inside')?'inside':'building');
  loadRoomDirectory().then(catalog=>{
    const building=catalog.buildings.find(b=>b.id===id);
    if(!building)return openDirectory();
    const requested=launchParams.get('room');
    if(!interiorsOpen&&(requested||!outside))return startAtDoor(building,requested);
    if(outside)return enterAtRoomDoor(building,requested);
    const roomId=requested&&catalog.roomsIn(id).some(room=>room.id===requested)?requested:catalog.walkInRoom(id);
    return visitInterior(building,roomId,null,launchParams.get('view'));
  }).catch(()=>openDirectory());
}else if(campusSculptures.some(s=>s.id===launchParams.get('art'))){
  const work=campusSculptures.find(s=>s.id===launchParams.get('art'));
  enter(false,null,{arrival:work.arrival,target:[work.x,work.z],pitch:-.07}).then(()=>{
    if(!inGame)return;
    showPanel(work.name,'<p id="artCredit"></p><p>'+work.representation+' · '+work.placement+
      '</p><button class="primary" id="walkFromArt">Walk from here</button>');
    $('artCredit').textContent=work.artist+' · '+work.year+' · '+work.material+' · '+work.location;
    $('walkFromArt').onclick=()=>dialog.close();
  });
}else if(visit||pendingRoute)enter();
else if(places.some(place=>place.id===launchParams.get('place')))campusMap();
else{
  screen('title');
  if(launchParams.has('building')){loadBar.done();openDirectory(launchParams.get('building'),launchParams.get('room'));}
  else if('requestIdleCallback' in window)window.requestIdleCallback(startTour,{timeout:1200});
  else setTimeout(startTour,100);
}
