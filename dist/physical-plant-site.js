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
  const model={...building,poly:building.poly.filter((_,i)=>i!==13&&i!==14),roofSurvey:{...source,v,t,edges:[edges]}};
  models.set(building,model);
  return model;
}
