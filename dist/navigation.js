import {privateShore} from './landscape-sites.js';
import {campusWays,stairIntervals} from './campus-ways.js';
import {createRouteNetwork,findRoute,routeInstructions} from './wayfinding.js';
import {campusDestinations,destinationAt,searchDestinations} from './destinations.js';
import {arrivalRadius,createWalkingTrail} from './walking-trail.js';
import {bikeTop,defaultPace,footSpeed,paceIndex} from './pace.js';
import {edgeDistance} from './walk-geometry.js';

// Directions to a chosen place. The way is found along the campus's walks, drawn on the maps and
// on the ground ahead, and found again from wherever the visitor strays to. The visitor does the walking.
const stray=2.5,between=1.5;

// onChange hears the place directions now lead to, or null; afterClose runs when the place finder shuts.
export function createNavigation({geo,game,world,minimap,dialog,onChange=()=>{},afterClose=()=>{}}){
  const ways=campusWays(geo),campus=createRouteNetwork(ways);
  // A tree visit may specify a gentler lawn approach. Only offer it on
  // that visit, so ordinary directions never cut across a tree marker.
  const approaches=new WeakMap();
  function networkTo({approach}){
    if(!approach)return campus;
    if(!approaches.has(approach))approaches.set(approach,createRouteNetwork([...ways,{kind:'link',points:approach}]));
    return approaches.get(approach);
  }
  // Whitin House stands only in the 2023 view, so directions never lead to it.
  const places=campusDestinations(geo,{activities:true}).filter(d=>d.id!=='whitin-house');
  // The world's own test of where the explorer can stand; the walking map has a simpler one.
  const height=world.routeHeight??world.landHeight??null;
  const walkable=world.canTraverse&&height
    ?(x,z)=>{const y=height(x,z);return world.canTraverse(x,z,y)&&!world.waterSample?.(x,z,y);}
    :world.canWalk??null;
  const placeNear=(x,z)=>{
    let best=null,reach=18;
    for(const d of places){
      if(!d.footprint)continue;
      const m=edgeDistance(d.footprint,x,z);
      if(m<reach){reach=m;best=d.name;}
    }
    return best;
  };
  let current=null;

  function plan(place,from,bike){
    const target=bike&&place.bikeTarget||place.target;
    const arrival=bike&&place.bikeTarget?'Dismount at the steps to '+place.name+'.':'You’ve reached '+place.name+'.';
    // The start and goal can coincide, including when recalculating a walk.
    if(Math.hypot(from[0]-target[0],from[1]-target[1])<arrivalRadius&&!stairIntervals(from,target,height).length){
      return {arrived:true,title:place.name,text:arrival,remaining:0,arrow:0};
    }
    const options={walkable,height,bike},network=networkTo(place);
    let route=findRoute(network,from,target,options),dismount=false;
    if(!route&&bike){
      route=findRoute(network,from,target,{...options,bike:false});
      dismount=true;
    }
    if(!route)return null;
    const trail=createWalkingTrail(route.points,routeInstructions(route,{name:place.name,height,placeNear}),
      {title:place.name,arrival,ending:'End directions to '+place.name});
    return {...trail,bike:Boolean(bike),dismount,steep:route.steep};
  }
  // A trail that finds the way again after the visitor has been off it for a few seconds.
  function guide(place,first){
    let inner=first,offSince=null,lastTry=0;
    return {
      place,title:inner.title,ending:inner.ending,
      get points(){return inner.points;},get total(){return inner.total;},
      next(state){
        const now=performance.now()/1000,bike=Boolean(state.riding);
        let step=inner.next(state);
        if(step.arrived)return step;
        if(step.off)offSince??=now;else offSince=null;
        if(bike!==inner.bike||step.off&&now-offSince>=stray&&now-lastTry>=between){
          lastTry=now;
          const fresh=plan(place,[state.x,state.z],bike);
          if(fresh?.arrived)return fresh;
          if(fresh){
            inner=fresh;offSince=null;
            step={...inner.next(state),rerouted:true};
          }else if(bike!==inner.bike){
            // If a rider is already on a flight, keep the known walk until
            // they dismount rather than recalculating on every animation frame.
            inner={...inner,bike,dismount:bike};
          }
        }
        if(inner.dismount)return {...step,text:'Dismount to follow this walking route.',distance:0};
        const index=paceIndex(state.pace),pace=index<0?defaultPace:index;
        const speed=state.travelSpeed??(bike?bikeTop:footSpeed)(pace,state.holdingRun);
        step.seconds=step.remaining/speed;
        if(inner.steep&&!step.off)step.text='Steep approach. '+step.text;
        return step;
      }
    };
  }
  // Begin directions to a place, from where the explorer stands. Returns false if no walk reaches it.
  function start(place){
    const state=game.state;
    if(!place||!state)return false;
    const first=plan(place,[state.x,state.z],state.riding);
    if(!first)return false;
    if(first.arrived){
      minimap.showArrival(first);
      onChange(null);
      return true;
    }
    // The minimap ends any walk already shown before it takes this one, so this one is noted after.
    const next=guide(place,first);
    minimap.startWalk(next);
    current=next;
    onChange(place);
    return true;
  }
  function startById(id){return start(places.find(d=>d.id===id));}
  // A pin on the campus map: the building under it, or the spot itself.
  function startAt(pin){
    if(privateShore(pin.x,pin.z))return false;
    // Several landmarks share a building outline. A named pin already tells us which one.
    if(pin.id)return startById(pin.id);
    const place=destinationAt(places,pin.x,pin.z,12);
    if(place)return start(place);
    const spot=world.findSpawn?.(pin.x,pin.z);
    return Boolean(spot)&&start({id:null,name:pin.name||'the pinned spot',target:[spot.x,spot.z]});
  }
  // Called by the minimap when directions stop, so the address stops naming the place.
  function ended(){
    if(!current)return;
    current=null;onChange(null);
  }
  function placeAt(x,z){return destinationAt(places,x,z,0)?.name??null;}

  // The place finder: type to narrow the list, then choose a place.
  const search=dialog.querySelector('input[type=search]'),list=dialog.querySelector('ul'),count=dialog.querySelector('[role=status]');
  let shown=[];
  function render(){
    const state=game.state,from=state?[state.x,state.z]:null;
    shown=searchDestinations(places,search.value,from);
    const items=shown.map(d=>{
      const li=document.createElement('li'),button=document.createElement('button'),name=document.createElement('span'),about=document.createElement('span');
      button.type='button';button.dataset.id=d.id;
      name.className='place-name';name.textContent=d.name;
      about.className='place-about';
      const metres=from?Math.hypot(d.target[0]-from[0],d.target[1]-from[1]):null;
      about.textContent=d.kind+(metres===null?'':' · '+(metres<1000?Math.round(metres/10)*10+' m away':(metres/1000).toFixed(1)+' km away'));
      button.append(name,about);li.append(button);
      button.onclick=()=>choose(d);
      return li;
    });
    list.replaceChildren(...items);
    count.textContent=shown.length?shown.length===1?'1 place':shown.length+' places':'No place by that name. Try a building, a hall or a landmark.';
  }
  function choose(place){
    if(start(place))dialog.close();
    else count.textContent='No walk reaches '+place.name+' from here.';
  }
  search.addEventListener('input',render);
  search.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'&&list.firstElementChild){e.preventDefault();list.querySelector('button').focus();}
    else if(e.key==='Enter'&&!e.isComposing){
      e.preventDefault();
      if(search.value.trim()&&shown.length)choose(shown[0]);
    }
  });
  list.addEventListener('keydown',e=>{
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
    const buttons=[...list.querySelectorAll('button')],i=buttons.indexOf(document.activeElement);
    if(i<0)return;
    e.preventDefault();
    if(e.key==='ArrowUp'&&i===0)search.focus();
    else buttons[Math.max(0,Math.min(buttons.length-1,i+(e.key==='ArrowDown'?1:-1)))].focus();
  });
  dialog.addEventListener('close',afterClose);
  function open(){
    if(dialog.open||document.querySelector('dialog[open]'))return;
    game.pause();
    search.value='';render();
    dialog.showModal();
    // Typing straight away suits a keyboard; on a phone the keyboard would cover the list.
    if(!matchMedia('(any-pointer:coarse)').matches)search.focus();
  }
  return {open,start,startById,startAt,ended,placeAt,places,get current(){return current?.place??null;}};
}
