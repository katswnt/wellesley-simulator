import {pendletonQuadWays} from './pendleton-front-site.js';
import {publicShoreWays,tupeloTrail} from './landscape-sites.js';
import {roadOutline} from './road-widths.js';
import {plantYardParts} from './physical-plant-site.js';
import {serviceCourts} from './service-courts.js';
import {clubBridgeWay,drawClubBridgePlan} from './college-club-site.js';
import {butlerDocks,butlerApproaches} from './butler-waterfront.js';
import {waterShoreline} from './swimming.js';
import {valleyMarsh,valleyMeadows} from './alumnae-valley.js';
import {stoneDavisDiningBlocks,stoneDavisEntryPavingPolys} from './stone-davis-site.js';
import {stoneDavisOrielBlock} from './stone-davis-oriel-site.js';
import {cheeverPorchColumns} from './cheever-porch-site.js';
import {presidentPorticoColumns} from './presidents-portico-site.js';
import {tzeShedBlock} from './tze-shed-site.js';
import {wabanPorchBlocks} from './waban-site.js';
import {westLodgeBayBlock} from './west-lodge-site.js';
import {davisServiceMap} from './davis-service-landing-site.js';
import {harambeePavingPlan} from './harambee-entry-site.js';
import {createBotanicMap} from './botanic-map.js';
import {pendletonBlocks,pendletonTerrace} from './pendleton-site.js';
import {houghtonPaving} from './campus-stairs.js';
import {arcadeBackings,arcadeGateApproach,arcadePaving,arcadePiers,quadResidenceWalks} from './quad-plan.js';
import {currentBuildingFootprint} from './kao-site.js';
import {longfellowBasinOutline} from './longfellow-basin.js';
import {createWalkDirections,drawWalkingTrail} from './walking-trail.js';
import { createCampusMap } from './campus-map.js';
import {nearestOn,tupeloLane,tupeloLaneName} from './tupelo-lane.js';

// Baked once from the same metre-based campus coordinates used by the 3D scene.
function drawCampus(geo) {
  const [west,north,east,south]=geo.bounds, scale=1;
  const map=document.createElement('canvas');
  map.width=Math.ceil((east-west)*scale);map.height=Math.ceil((south-north)*scale);
  const g=map.getContext('2d');g.scale(scale,scale);g.translate(-west,-north);
  g.fillStyle='#c8d2ae';g.fillRect(west,north,east-west,south-north);
  const trace=(points,close=false)=>{
    if(!points.length)return;
    g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);
    if(close)g.closePath();
  };
  const area=(features,color,outline)=>{
    g.fillStyle=color;g.strokeStyle=outline||color;g.lineWidth=1.3;
    for(const f of features){
      g.beginPath();trace(f.poly,true);for(const hole of f.holes||[])trace(hole,true);
      g.fill('evenodd');if(outline)g.stroke();
    }
  };
  area(geo.greens||[],'#b8cd9e');area(geo.woods,'#a5b995');
  area(valleyMeadows,'#c3bf88');area([valleyMarsh],'#9eae80');
  area(geo.water.map(b=>({...b,poly:waterShoreline(b)})),'#81a9ad','#779b95');
  area(serviceCourts,'#c8c3af');
  g.lineJoin=g.lineCap='round';
  for(const p of [...pendletonQuadWays(geo.paths).flatMap(publicShoreWays),tupeloTrail,...quadResidenceWalks]) {
    g.strokeStyle=p.width>=5?'#eae4cb':'#f8f2d9';g.lineWidth=Math.max(1.6,p.width||2);
    const outline=roadOutline(p);
    g.beginPath();trace(outline??p.points,Boolean(outline));
    if(outline){g.fillStyle=g.strokeStyle;g.fill();}else g.stroke();
    if(p.osmWay===clubBridgeWay)drawClubBridgePlan(g);
  }
  if(geo.paths.length)createBotanicMap(geo).draw(g);
  area([...butlerDocks,...butlerApproaches],'#c1b69b','#837b67');
  area([pendletonTerrace,arcadePaving,arcadeGateApproach,...houghtonPaving,...stoneDavisEntryPavingPolys].map(poly=>({poly})),'#d4d1be');
  area(geo.buildings.map(currentBuildingFootprint).concat(plantYardParts,pendletonBlocks,arcadePiers,arcadeBackings,[...stoneDavisDiningBlocks].reverse(),stoneDavisOrielBlock,cheeverPorchColumns,presidentPorticoColumns,tzeShedBlock,westLodgeBayBlock,wabanPorchBlocks),'#a09178','#7c786a');
  area(harambeePavingPlan.map(poly=>({poly})),'#d4d1be');
  area(davisServiceMap.map(poly=>({poly})),'#d4d1be');
  area([{poly:longfellowBasinOutline}],'#81a9ad','#686c62');
  return map;
}

// onTrailEnd hears when a marked walk or directions end: 'arrived', or 'ended' by the visitor or a jump elsewhere.
export function createMinimap(container,geo,{game,world,onWalkRequest,onRouteRequest,onTrailEnd,onFindPlace,nameAt}={}) {
  const width=184,height=128,radius=142,[west,north]=geo.bounds,dpi=Math.min(window.devicePixelRatio||1,2);
  const outline=document.createElement('aside'),canvas=document.createElement('canvas'),button=document.createElement('button');
  outline.className='walking-minimap';outline.setAttribute('aria-label','Nearby campus map');
  canvas.width=Math.round(width*dpi);canvas.height=Math.round(height*dpi);canvas.setAttribute('aria-hidden','true');
  button.type='button';button.textContent='Map';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-label','Open campus map');
  // The map sits in the HUD's card when the page provides one.
  outline.append(canvas,button);(container.querySelector('#mapSlot')||container).append(outline);
  const ctx=canvas.getContext('2d'),image=drawCampus(geo),lane=tupeloLane(geo);
  let trail=null,directions=null;
  let state=null,marker=null,northUp=true,lastX=NaN,lastZ=NaN,lastYaw=NaN;
  try{northUp=localStorage.getItem('wellesley.minimap.north')!=='false';}catch{}
  const full=createCampusMap({container,geo,image,game,world,onWalkRequest,onRouteRequest,onFindPlace,nameAt,trail:()=>trail,clearTrail,getNorthUp:()=>northUp,setNorthUp,state:()=>game?.state||state,marker:()=>marker,
    setMarker(value){marker=value;lastX=NaN;update(game?.state||state);}
  });
  function setTrail(value){
    trail=value;lastX=NaN;
    world?.setWalkingTrail?.(value?.points??null);
  }
  function clearTrail(){
    const had=Boolean(trail);
    setTrail(null);directions?.hide();update(game?.state??state);full.draw();
    if(had)onTrailEnd?.('ended');
  }
  function showArrival(step){
    clearTrail();
    directions??=createWalkDirections(container,clearTrail);
    directions.describe(step);directions.show(step);
  }
  function startWalk(value){
    directions??=createWalkDirections(container,clearTrail);
    if(trail&&trail!==value)onTrailEnd?.('replaced');
    directions.hide();directions.describe(value);setTrail(value);update(game?.state??state);full.draw();
  }
  function update(next) {
    state=next;
    if(!state||!Number.isFinite(state.x)||!Number.isFinite(state.z))return;
    const {x,z}=state,yaw=state.yaw||0;
    if(trail&&state.active){
      const step=trail.next(state);
      // Directions found afresh from where the visitor strayed: draw the new way.
      if(step.rerouted)setTrail(trail);
      directions.show(step);
      if(step.arrived){setTrail(null);onTrailEnd?.('arrived');}
    }
    if(marker&&state.active&&!full.isOpen&&Math.hypot(marker.x-x,marker.z-z)<15){marker=null;lastX=NaN;}
    if(Math.abs(lastX-x)<.3&&Math.abs(lastZ-z)<.3&&Math.abs(lastYaw-yaw)<.009)return;
    lastX=x;lastZ=z;lastYaw=yaw;
    const heading=Math.PI-yaw,rotation=northUp?0:-heading,scale=height/(2*radius);
    ctx.setTransform(dpi,0,0,dpi,0,0);ctx.fillStyle='#c8d2ae';ctx.fillRect(0,0,width,height);
    ctx.translate(width/2,height/2);ctx.save();ctx.rotate(rotation);ctx.scale(scale,scale);
    // Draw only the local crop, padded to cover the corners of the rotated view.
    const r=Math.hypot(width,height)/2/scale+2,srcX=x-west-r,srcZ=z-north-r;
    ctx.drawImage(image,srcX,srcZ,2*r,2*r,-r,-r,2*r,2*r);
    if(trail)drawWalkingTrail(ctx,trail.points,(tx,tz)=>[tx-x,tz-z],2.6/scale);
    ctx.restore();
    const cos=Math.cos(rotation),sin=Math.sin(rotation);
    if(lane?.points.length) {
      const point=nearestOn(lane.points,x,z);
      if(point.gap<90) {
        const dx=(point.x-x)*scale,dz=(point.z-z)*scale;
        const u=dx*cos-dz*sin,v=dx*sin+dz*cos;
        ctx.save();
        ctx.font='600 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
        const half=ctx.measureText(tupeloLaneName).width/2+4;
        const labelX=Math.max(-width/2+half,Math.min(width/2-half,u));
        const labelZ=Math.max(-height/2+10,Math.min(height/2-10,v+16));
        ctx.strokeStyle='#f8f5e8';ctx.lineWidth=3;ctx.lineJoin='round';
        ctx.strokeText(tupeloLaneName,labelX,labelZ);
        ctx.fillStyle='#294536';ctx.fillText(tupeloLaneName,labelX,labelZ);
        ctx.restore();
      }
    }
    if(marker) {
      const dx=(marker.x-x)*scale,dz=(marker.z-z)*scale;
      let u=dx*cos-dz*sin,v=dx*sin+dz*cos;
      const held=Math.min(1,(width/2-12)/Math.abs(u||1e-9),(height/2-12)/Math.abs(v||1e-9));u*=held;v*=held;
      ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u-5,v-8);ctx.arc(u,v-8,5,Math.PI,0);ctx.closePath();
      ctx.fillStyle='#19445b';ctx.strokeStyle='#fff7e9';ctx.lineWidth=1.5;ctx.fill();ctx.stroke();
    }
    ctx.save();ctx.rotate(heading+rotation);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,6);ctx.lineTo(0,3);ctx.lineTo(-6,6);ctx.closePath();
    ctx.lineWidth=2.7;ctx.strokeStyle='#fffbed';ctx.stroke();ctx.fillStyle='#9e4634';ctx.fill();ctx.restore();
    const nu=Math.sin(rotation),nv=-Math.cos(rotation),rim=Math.min((width/2-13)/Math.abs(nu||1e-9),(height/2-13)/Math.abs(nv||1e-9));
    const nx=nu*rim,nz=nv*rim;
    ctx.fillStyle='#f8f5e8';ctx.beginPath();ctx.arc(nx,nz,8,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#294536';ctx.textAlign='center';ctx.font='bold 11px Arial';ctx.fillText('N',nx,nz+4);
  }
  function setNorthUp(value) {
    northUp=Boolean(value);lastX=NaN;update(game?.state||state);
    try{localStorage.setItem('wellesley.minimap.north',String(northUp));}catch{}
  }
  function shortcuts(e) {
    if(e.defaultPrevented||e.repeat||e.altKey||e.metaKey||e.ctrlKey||full.isOpen||container.hidden||!game?.state?.active)return;
    if(e.target?.matches?.('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open]'))return;
    if(e.code==='KeyM'){if(!full.open())return;}
    else if(e.code==='KeyY')setNorthUp(!northUp);
    else return;
    e.preventDefault();e.stopImmediatePropagation();
  }
  window.addEventListener('keydown',shortcuts,true);button.onclick=full.open;
  return {open:full.open,close:full.close,update,setNorthUp,startWalk,clearTrail,showArrival,get trail(){return trail;},get northUp(){return northUp;},get isOpen(){return full.isOpen;},
    dispose(){window.removeEventListener('keydown',shortcuts,true);directions?.dispose();full.dispose();outline.remove();image.width=image.height=1;}
  };
}
