// MassGIS structure 216384_893269, spring 2025 ortho and USGS 3DEP
// MA_CentralEastern_1_2021. In the unobstructed central roof sample,
// 1,300 class-6 returns have median 39.95 m (east-side ground 36.63 m).
// Register the shifted state roofprint to the returns and the existing seam.
export const clubRoofLevel=40;
export const clubWing=[[355.5,404.5],[357.35,404.07],[360.36,416.94],[346.45,420.29],[343.43,407.31]];
export function clubOutline(building){
  return [...building.poly.slice(0,6),...clubWing,...building.poly.slice(7)];
}

// OSM 501767546 includes both asphalt approaches. Only the short section
// between the two banks has flagstones and parapets in the owner's photos.
// USGS deck returns rise to 35.19 m at midspan. The fitted profile, 0.72 m
// parapets and their masonry courses approximate the visible construction.
export const clubBridgeWay=501767546;
export const clubCrossing=[[284,425.9],[283.7,436.5],[282.3,447.7],[281.7,450],[276.8,452.4]];
const spans=clubCrossing.slice(1).map((b,i)=>{
  const a=clubCrossing[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  return {a,length,ux:dx/length,uz:dz/length};
});
export const clubClearHalf=.71,clubWallWidth=.44;
export const clubStoneSpan=spans[1].length;
export function crossingPoint(index,t,v=0){
  const {a,length,ux,uz}=spans[index];
  // Adjacent ribbons share an offset at each bend, including the asphalt
  // joints at both abutments.
  const previous=spans[index-1]??spans[index],next=spans[index+1]??spans[index];
  const left=(1-t)/(1+ux*previous.ux+uz*previous.uz),right=t/(1+ux*next.ux+uz*next.uz);
  const nx=(uz+previous.uz)*left+(uz+next.uz)*right,nz=-(ux+previous.ux)*left-(ux+next.ux)*right;
  return [a[0]+ux*t*length+nx*v,a[1]+uz*t*length+nz*v];
}
export function crossingLevel(index,t,ground){
  if(index===0)return (1-t)*(ground(...clubCrossing[0])+.145)+t*34.78;
  if(index===1)return 34.78+.17*t+1.32*t*(1-t);
  if(index===2)return 34.95-.32*t;
  return (1-t)*34.63+t*(ground(...clubCrossing.at(-1))+.145);
}
export function clubDeckAt(x,z,ground,margin=0){
  if(x<275||x>286||z<425||z>453)return null;
  for(const [index,{a,length,ux,uz}] of spans.entries()){
    const dx=x-a[0],dz=z-a[1],s=dx*ux+dz*uz;
    if(s>=-.00001&&s<=length+.00001&&Math.abs(dx*uz-dz*ux)<=(index===1?clubClearHalf+clubWallWidth:1.1)+margin)
      return crossingLevel(index,s/length,ground);
  }
  return null;
}
export function clubBridgeBarrier(x,z,margin=.25,feet){
  if(x<280||x>286||z<435||z>449)return false;
  const {a,length,ux,uz}=spans[1],dx=x-a[0],dz=z-a[1],s=dx*ux+dz*uz,v=Math.abs(dx*uz-dz*ux);
  if(feet!==undefined){
    const deck=crossingLevel(1,s/length);
    if(feet+1.6<deck||feet>deck+.74)return false;
  }
  return s>=0&&s<=length&&v>=clubClearHalf-margin&&v<=clubClearHalf+clubWallWidth+margin;
}

export function drawClubBridgePlan(ctx){
  const line=(offset,width,color)=>{
    const a=crossingPoint(1,0,offset),b=crossingPoint(1,1,offset);
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  };
  ctx.save();ctx.lineCap='butt';
  line(0,clubClearHalf*2,'#aaa99e');
  for(const side of [-1,1])line(side*(clubClearHalf+clubWallWidth/2),clubWallWidth,'#777970');
  ctx.restore();
}
