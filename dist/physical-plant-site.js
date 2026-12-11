// Coordinates in the north equipment yard. u follows the main wall to the
// northwest, d runs out into the paved yard. The aerial resolves two separate
// units on a pad outside the roofed brick building.
const origin=[-228.7,-102.2],width=Math.hypot(8,4.6),ux=-8/width,uz=-4.6/width;
function point(u,d){return [origin[0]+ux*u-uz*d,origin[1]+uz*u+ux*d];}
function rectangle(l,r,near,far){return [point(l,near),point(r,near),point(r,far),point(l,far)];}
// The small state roofprint encloses the equipment pad in the 2025 aerial.
export const plantEquipmentPad=[[-229.86,-111.9],[-232.16,-107.15],[-236.54,-109.29],[-234.25,-114.03]];
function onPad(u,v){
  const [a,b,,d]=plantEquipmentPad;
  return [a[0]+u*(b[0]-a[0])+v*(d[0]-a[0]),a[1]+u*(b[1]-a[1])+v*(d[1]-a[1])];
}
const unit=(l,r)=>[onPad(l,.23),onPad(r,.23),onPad(r,.82),onPad(l,.82)];
export const plantYardParts=[
  {kind:'screen',rise:1.35,poly:rectangle(-.12,width+.12,12.35,12.68)},
  {kind:'unit',rise:1.7,poly:unit(.15,.45)},
  {kind:'unit',rise:1.75,poly:unit(.52,.82)}
];
export function plantPartTop(part,ground){
  return part.poly.reduce((sum,p)=>sum+ground(...p),0)/part.poly.length+part.rise;
}
export function plantYardBlocks(ground){
  return plantYardParts.map(part=>({poly:part.poly,roofY:plantPartTop(part,ground)}));
}

// The east end, in a frame on the long walls: u runs along bearing 118 (east-south-east), v along
// bearing 28 (north-north-east), from (-200, -80). The 2021 survey's building returns put the end of the
// tall 46.2 m block at u -5.3 (v -6.1 to 6.4), with the 44.2 m north range running on to u 4.2 from v 7.0
// and the 44.2 m south range ending at u -5.5. Between them, where 2021 has only canopy returns, the 2010
// FEMA survey has one flat roof at 41.7 m (83 returns, u -5.5 to 3.9, v -11.5 to 7.0). Both surveys sit
// about 1.2 m east of the mapped outline here, as across the campus, so its east wall (edge 6, u 2.9)
// is that roof's east wall; the outline's jog out to u 9.9 (edges 7 and 8) is lawn and trees in both
// surveys and is left off. The roof stored for the jog was canopy: a 49.4 m bump over the low roof.
const east={o:[-200,-80],u:[Math.sin(118*Math.PI/180),-Math.cos(118*Math.PI/180)],v:[Math.sin(28*Math.PI/180),-Math.cos(28*Math.PI/180)]};
const eu=(x,z)=>(x-east.o[0])*east.u[0]+(z-east.o[1])*east.u[1];
const ev=(x,z)=>(x-east.o[0])*east.v[0]+(z-east.o[1])*east.v[1];
const at=(u,v)=>[east.o[0]+u*east.u[0]+v*east.v[0],east.o[1]+u*east.u[1]+v*east.v[1]];
export const plantEast={blockEnd:-5.3,block:[-6.1,6.4],northRange:7.0,roof:41.7,band:.1};
// The Google Earth view from the east-south-east (2014 mesh) shows the block's exposed end above the low
// roof: brick under a pale coping, with one row of four mullioned windows about 1.7 m wide, heads
// about 1.5 m under the coping. Their height is cut off by the frame; 1.8 m is assumed.
export const plantBlockWindows={count:4,width:1.7,height:1.8,head:1.5};
// Edges of the drawn model: the service wall, the lower wing's south wall, the yard wall, the east end.
export const plantFaces={service:1,south:3,east:6,yard:10};

// Keep the parts of each triangle inside any of the convex regions (lists of planes, kept where f<=0).
function clipRegions(v,t,regions){
  const value=(id,f)=>{const s=f(v[id*3]/10,v[id*3+2]/10);return Math.abs(s)<1e-6?0:s;};
  const cache=new Map(),out=[];
  const cut=(a,b,plane)=>{
    const key=Math.min(a,b)+','+Math.max(a,b)+','+plane.key;
    if(!cache.has(key)){
      const fa=value(a,plane.f),fb=value(b,plane.f),s=fa/(fa-fb),id=v.length/3;
      for(let k=0;k<3;k++)v.push(v[a*3+k]+(v[b*3+k]-v[a*3+k])*s);
      cache.set(key,id);
    }
    return cache.get(key);
  };
  for(let i=0;i<t.length;i+=3)for(const region of regions){
    let ring=[t[i],t[i+1],t[i+2]];
    for(const plane of region){
      const next=[];
      for(let j=0;j<ring.length;j++){
        const a=ring[j],b=ring[(j+1)%ring.length],fa=value(a,plane.f),fb=value(b,plane.f);
        if(fa<=0)next.push(a);
        if(fa*fb<0)next.push(cut(a,b,plane));
      }
      ring=next;if(ring.length<3)break;
    }
    for(let j=1;j+1<ring.length;j++)if(new Set([ring[0],ring[j],ring[j+1]]).size===3)out.push(ring[0],ring[j],ring[j+1]);
  }
  return {t:out,cut};
}

function refitEastEnd(poly,v,t,ring){
  const {blockEnd:B,northRange:N,roof:A,band}=plantEast,E=eu(...poly[6]);
  const area=(a,b,c)=>(v[b*3]-v[a*3])*(v[c*3+2]-v[a*3+2])-(v[b*3+2]-v[a*3+2])*(v[c*3]-v[a*3]);
  const turn=Math.sign(area(t[0],t[1],t[2]));
  const lineB={key:'B',f:(x,z)=>eu(x,z)-B},backB={key:'B',f:(x,z)=>B-eu(x,z)};
  const lineE={key:'E',f:(x,z)=>eu(x,z)-E},lineN={key:'N',f:(x,z)=>N-ev(x,z)};
  const clipped=clipRegions(v,t,[[lineB],[backB,lineE,lineN]]),tris=clipped.t;
  const used=[...new Set(tris)],onLine=(id,f)=>Math.abs(f(v[id*3]/10,v[id*3+2]/10))<1e-6;
  const inside=id=>{const x=v[id*3]/10,z=v[id*3+2]/10;return eu(x,z)<=B+1e-6||(eu(x,z)<=E+1e-6&&ev(x,z)>=N-1e-6);};
  const add=([x,z],y)=>{const id=v.length/3;v.push(x*10,y*10,z*10);return id;};
  const face=(a,b,c)=>Math.sign(area(a,b,c))===turn?tris.push(a,b,c):tris.push(a,c,b);
  // The ring leaves the kept roof where the lower wing's south wall crosses the block's end line,
  // and comes back where the north wall crosses the east wall.
  const out=ring.findIndex((a,i)=>inside(a)&&!inside(ring[(i+1)%ring.length]));
  const back=ring.findIndex((a,i)=>!inside(a)&&inside(ring[(i+1)%ring.length]));
  const leave=clipped.cut(ring[out],ring[(out+1)%ring.length],lineB);
  const enter=clipped.cut(ring[back],ring[(back+1)%ring.length],lineE);
  const south=ev(v[leave*3]/10,v[leave*3+2]/10);
  const along=(f,key)=>used.filter(id=>onLine(id,f)).map(id=>[key(v[id*3]/10,v[id*3+2]/10),id]);
  const highB=along(lineB.f,ev).filter(([s])=>s>=south-1e-6&&s<=N+1e-6).sort((p,q)=>p[0]-q[0]);
  const highN=along(lineN.f,eu).filter(([s])=>s>=B-1e-6&&s<=E+1e-6).sort((p,q)=>p[0]-q[0]);
  const highE=along(lineE.f,ev).filter(([s])=>s>=N-1e-6).sort((p,q)=>p[0]-q[0]);
  const corner=add(at(B+band,N-band),A),northEast=add(at(E,N-band),A);
  const lowB=highB.map(([s])=>s>=N-band?corner:add(at(B+band,s),A));
  const lowN=highN.map(([s])=>s<=B+band?corner:s>=E-1e-6?northEast:add(at(s,N-band),A));
  // Upright bands where the low roof meets the block and the two ranges; the roof's step walls draw them.
  for(const [high,low] of [[highB,lowB],[highN,lowN]])for(let i=0;i+1<high.length;i++){
    const h0=high[i][1],h1=high[i+1][1],l0=low[i],l1=low[i+1];
    face(h0,h1,l1);if(l0!==l1)face(h0,l1,l0);
  }
  const southEast=add(poly[6],A),start=lowB[0];
  const loop=[start,southEast,northEast,...[...lowN].reverse().filter(id=>id!==northEast&&id!==corner),corner,
    ...[...lowB].reverse().filter(id=>id!==corner&&id!==start)];
  const centre=add(at((B+band+E)/2,(south+N-band)/2),A);
  for(let i=0;i<loop.length;i++)face(centre,loop[i],loop[(i+1)%loop.length]);
  const edges=[...ring.slice(0,out+1),leave,start,southEast,northEast,...highE.map(([,id])=>id).filter(id=>id!==enter),enter,
    ...ring.slice(back+1)];
  const top=highB.filter(([s])=>s>=plantEast.block[0]&&s<=plantEast.block[1]).map(([,id])=>v[id*3+1]/10);
  return {t:tris,edges,blockTop:top.reduce((a,b)=>a+b,0)/top.length};
}

// The block's end wall above the low roof, from its south corner to its north corner, facing east-south-east.
export function plantBlockEnd(model){
  const [from,to]=plantEast.block;
  return {from:at(plantEast.blockEnd,from),to:at(plantEast.blockEnd,to),foot:plantEast.roof,top:model.blockTop};
}

const models=new WeakMap();
export function physicalPlantFootprint(building){
  if(models.has(building))return models.get(building);
  const source=building.roofSurvey;
  if(!source||building.poly.length!==16)return building;
  const v=source.v.slice(),t=[],joins=new Map(),cuts=new Set();
  const along=id=>(v[id*3]/10-origin[0])*ux+(v[id*3+2]/10-origin[1])*uz;
  // Clip only the projecting north pad. The eastern service wing extends
  // past this same infinite line on the far side of the main building.
  const depth=id=>{
    if(along(id)<-1||along(id)>width+1)return -1;
    const d=-(v[id*3]/10-origin[0])*uz+(v[id*3+2]/10-origin[1])*ux;
    return Math.abs(d)<.001?0:d;
  };
  function cut(a,b){
    const da=depth(a),db=depth(b);
    if(!da)return a;
    if(!db)return b;
    const key=[Math.min(a,b),Math.max(a,b)].join(',');
    if(!joins.has(key)){
      const u=da/(da-db),id=v.length/3;
      for(let k=0;k<3;k++)v.push(v[a*3+k]+(v[b*3+k]-v[a*3+k])*u);
      joins.set(key,id);cuts.add(id);
    }
    return joins.get(key);
  }
  for(let i=0;i<source.t.length;i+=3){
    const tri=source.t.slice(i,i+3),kept=[];
    for(let j=0;j<3;j++){
      const a=tri[j],b=tri[(j+1)%3],inside=depth(a)<=0;
      if(inside)kept.push(a);
      if(inside!==(depth(b)<=0))kept.push(cut(a,b));
    }
    for(let j=1;j+1<kept.length;j++)if(new Set([kept[0],kept[j],kept[j+1]]).size===3)t.push(kept[0],kept[j],kept[j+1]);
  }
  const ring=source.edges[0],edges=[];
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    if(depth(a)<=0)edges.push(a);
    if(depth(a)===0&&depth(b)>0)edges.push(...[...cuts].sort((p,q)=>along(p)-along(q)));
  }
  const poly=building.poly,refit=refitEastEnd(poly,v,t,edges);
  // The east wall runs on from the south-east corner to the north wall; the yard's two edges are left off.
  const [p9,p10]=[poly[9],poly[10]],s=(eu(...poly[6])-eu(...p9))/(eu(...p10)-eu(...p9));
  const corner=[p9[0]+(p10[0]-p9[0])*s,p9[1]+(p10[1]-p9[1])*s];
  const model={...building,poly:[...poly.slice(0,7),corner,...poly.slice(10,13),poly[15]],
    roofSurvey:{...source,v,t:refit.t,edges:[refit.edges]},blockTop:refit.blockTop};
  models.set(building,model);
  return model;
}
