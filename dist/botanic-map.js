import {poolRim} from './landscape-sites.js';
import {classroomStones,gardenClassroom,oldLabyrinth} from './garden-classroom-plan.js';
import {arboretumBeds,botanicBeds,botanicCollections,mirrorPondCherry} from './botanic-beds.js';

// North-up, metre-registered transparent garden layer shared by the walking
// map and the navigation map. Paths are removed from this layer before use.
const maps=new WeakMap();
const colours={conifers:['#719591','#9fba67','#416b52'],juniper:['#628984','#9dbe9c'],
  flowers:['#efd574','#c4b5d9','#96ac5c'],pollinator:['#bd9cab','#dcc16d','#91a36e'],
  perennial:['#aca1c9','#c4aa74','#849766'],hydrangea:['#abb88a','#cad0b1'],
  smoke:['#a67d82','#846d71'],wetland:['#9b8d69','#769974']};
export function createBotanicMap(geo){
  if(maps.has(geo))return maps.get(geo);
  const left=26,top=-301,width=389,height=240,scale=2.5;
  const cv=document.createElement('canvas');cv.width=Math.ceil(width*scale);cv.height=Math.ceil(height*scale);
  const ctx=cv.getContext('2d');ctx.scale(scale,scale);ctx.translate(-left,-top);
  const trace=(points,close)=>{ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);if(close)ctx.closePath();};
  trace(poolRim,true);ctx.fillStyle='#8ba9a1';ctx.fill();
  ctx.lineWidth=.3;ctx.strokeStyle='#5d7a6b';ctx.stroke();
  for(const [i,b] of [...botanicBeds,...arboretumBeds].entries()){
    trace(b.poly,true);ctx.fillStyle='#426749';ctx.fill();ctx.strokeStyle='#c1ba88';ctx.lineWidth=.29;ctx.stroke();ctx.save();ctx.clip();
    const paint=colours[b.kind]||['#879c65','#758953','#657b4c'];
    const count=Math.ceil(b.rx*b.rz*1.95);
    for(let j=0;j<count;j++){
      const a=j*2.39996+i*1.7,r=Math.sqrt((j+.5)/count),u=Math.cos(a)*r*b.rx,v=Math.sin(a)*r*b.rz;
      const x=b.x+u*Math.cos(b.angle)-v*Math.sin(b.angle),z=b.z+u*Math.sin(b.angle)+v*Math.cos(b.angle);
      ctx.fillStyle=paint[(j+2*i)%paint.length];ctx.beginPath();ctx.ellipse(x,z,.65+.13*(j%3),.49+.08*(j%4),a,0,2*Math.PI);ctx.fill();
    }
    ctx.restore();
  }
  // The single wide crown is separate from the shorter Mirror Pond shrub
  // beds. Keep its center at the College's mapped trunk and roads legible.
  const cherry=mirrorPondCherry,canopy=[];
  for(let i=0;i<30;i++){
    const a=2*Math.PI*i/30,r=cherry.radius*(.95+.057*Math.sin(3*a+.88)+.044*Math.cos(5*a-.33));
    canopy.push([cherry.x+Math.cos(a)*r,cherry.z+Math.sin(a)*r]);
  }
  trace(canopy,true);ctx.fillStyle='#849547';ctx.fill();
  ctx.strokeStyle='#435b35';ctx.lineWidth=.46;ctx.stroke();
  ctx.beginPath();ctx.ellipse(cherry.x-.9,cherry.z-1.1,2.75,2.14,-.4,0,Math.PI*2);
  ctx.fillStyle='#abb96a';ctx.fill();
  ctx.beginPath();ctx.arc(cherry.x,cherry.z,.56,0,Math.PI*2);ctx.fillStyle='#324d2e';ctx.fill();
  ctx.fillStyle='#9d988d';
  for(const stone of classroomStones){trace(stone,true);ctx.fill();}
  ctx.globalCompositeOperation='destination-out';ctx.fillStyle=ctx.strokeStyle='#000';ctx.lineJoin=ctx.lineCap='round';
  for(const p of geo.paths){if(p.points.length<2)continue;trace(p.points,false);ctx.lineWidth=(p.width||2)+.4;ctx.stroke();}
  for(const item of [...geo.water,...geo.buildings]){trace(item.poly,true);ctx.fill();}
  const map={draw(target,opacity=1){target.save();target.globalAlpha=opacity;target.drawImage(cv,left,top,width,height);target.restore();}};
  maps.set(geo,map);return map;
}
export function nearbyBotanicCollection(x,z){
  let nearest=null,min=36;
  for(const b of botanicCollections){const distance=Math.hypot(x-b.x,z-b.z);if(distance<min){nearest=b;min=distance;}}
  if(Math.hypot(x-mirrorPondCherry.x,z-mirrorPondCherry.z)<Math.min(min,21))return mirrorPondCherry;
  for(const site of [gardenClassroom,oldLabyrinth]){
    const d=Math.hypot(x-site.x,z-site.z);
    if(d<9&&d<min){nearest=site;min=d;}
  }
  return nearest;
}
