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
// Leafless trunk at the west end of the President's-side parapet in the owner photo.
export const clubBridgeTree=[280.85,447.41,16.3,7.2,6,28,5.8,.73,1.0,-.8];
export const clubApproachLamp=[285.75,429.1,0];
const clubShoreCache=new WeakMap();

// The ground returns and the two approach photographs put both abutments on
// dry land. The west side remains open water; the channel widens to the east.
export function clubShoreline(name,source){
  if(name!=='Lake Waban')return source;
  if(clubShoreCache.has(source))return clubShoreCache.get(source);
  const at=(x,z)=>source.findIndex(p=>p[0]===x&&p[1]===z);
  const northStart=at(277.9,426.6),northEnd=at(300.5,441.7);
  const southStart=at(289.7,453.9),southEnd=at(269.9,444.4);
  let shore=source;
  if(northStart>=0&&northEnd>northStart&&southStart>northEnd&&southEnd>southStart){
    shore=[...source.slice(0,northStart+1),
      [278.4,430.6],[279.9,434.0],[281.2,435.7],[282.2,436.75],[284.9,437],
      [287.6,437.5],[290.8,439.05],[294.2,440.26],[297.6,441.23],
      ...source.slice(northEnd,southStart+1),
      [287.0,452.9],[285.2,449.4],[283.4,447.34],[281.5,447.10],[279.2,446.80],
      [275.0,446.90],[272.5,446.08],...source.slice(southEnd)];
  }
  clubShoreCache.set(source,shore);
  return shore;
}

// Class-2 USGS 3DEP MA_CentralEastern_1_2021 ground medians, on the existing
// 2 m lattice (x 276–300, z 420–454). Omit cells without enough ground returns.
const clubGround=[
  [33.37,33.45,33.62,33.90,34.11,34.09,34.07,34.06,34.10,34.01,34.02,34.02,34.07],
  [33.31,33.38,33.50,33.73,34.10,34.13,34.05,34.04,34.04,33.97,33.97,33.96,33.98],
  [33.27,33.33,33.43,33.72,34.14,34.14,34.03,34.01,34.00,33.94,33.92,33.89,33.91],
  [33.17,33.29,33.36,33.72,34.21,34.17,33.95,33.81,33.77,33.87,33.86,33.85,33.84],
  [null,33.25,33.36,33.77,34.27,34.23,33.85,33.56,33.46,33.53,33.68,33.81,33.83],
  [null,null,33.42,33.94,34.32,34.21,33.80,33.39,33.25,33.23,33.34,33.53,33.66],
  [null,null,33.50,34.06,34.39,34.34,33.65,33.29,33.23,33.17,33.22,33.34,33.51],
  [null,null,null,34.27,34.52,34.53,33.47,33.28,33.22,33.20,33.23,33.35,null],
  [null,null,null,34.15,34.64,null,33.29,33.18,33.22,33.28,33.21,33.25,33.40],
  [null,null,null,33.76,34.86,null,null,null,null,33.31,33.21,33.18,33.24],
  [null,null,null,null,null,null,null,null,null,null,33.16,33.15,33.18],
  [],[],[null,null,33.42],
  [33.34,33.51,34.00,34.80,33.89,33.93],
  [33.76,34.06,34.50,34.61,34.52,34.19],
  [34.11,34.39,34.51,34.52,34.49,34.37,33.92],
  [34.22,34.40,34.46,34.50,34.49,34.35,34.09]
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const easing=t=>t*t*(3-2*t);

export function gradeClubBanks(grid,water){
  const {x,z,step,cols,rows,heights}=grid;
  const firstCol=Math.max(0,Math.ceil((270-x)/step)),lastCol=Math.min(cols-1,Math.floor((306-x)/step));
  const firstRow=Math.max(0,Math.ceil((412-z)/step)),lastRow=Math.min(rows-1,Math.floor((464-z)/step));
  for(let row=firstRow;row<=lastRow;row++)for(let col=firstCol;col<=lastCol;col++){
    const px=x+col*step,pz=z+row*step;
    const ix=clamp(Math.round((px-276)/2),0,12),iz=clamp(Math.round((pz-420)/2),0,17);
    const measured=clubGround[iz][ix];
    if(measured==null||water.waterBody(px,pz))continue;
    const dx=px-clamp(px,276,300),dz=pz-clamp(pz,420,454);
    const w=easing(1-clamp(Math.hypot(dx/6,dz/(dz>0?10:8)),0,1));
    const i=row*cols+col;
    heights[i]+=(measured-heights[i])*w;
  }
}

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
export function clubDeckAt(x,z,margin=0){
  if(x<280||x>286||z<435||z>449)return null;
  const {a,length,ux,uz}=spans[1],dx=x-a[0],dz=z-a[1],s=dx*ux+dz*uz;
  return s>=-.00001&&s<=length+.00001&&Math.abs(dx*uz-dz*ux)<=clubClearHalf+clubWallWidth+margin
    ?crossingLevel(1,s/length):null;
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
