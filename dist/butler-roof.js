// Local axes run south along the launch doors and east through the building.
// Fitted to 4,584 classified 2021 roof returns, including the two flat wings.
// Peterson describes seven 60-foot glulams supporting this alternating saddle.
const southX=.1298,southZ=.99154;
export function butlerPoint(s,t,y){
  return [-418.5+southX*s+southZ*t,y,51.5+southZ*s-southX*t];
}
export const butlerWalls=[[3.6,3.65],[3.6,22.1],[37,22.1],[37,3.65]].map(([s,t])=>{
  const [x,,z]=butlerPoint(s,t,0);
  return [+x.toFixed(2),+z.toFixed(2)];
});
export const lakeRidge=12.024,bayPitch=5.514,low=36.82;
const waterEdge=2.7,landEdge=23,half=bayPitch/2,shear=-.00869;
export function butlerRib(index,t){
  const u=(t-waterEdge)/(landEdge-waterEdge);
  const waterHigh=index%2===1,landHigh=!waterHigh&&index>0&&index<8;
  return [lakeRidge+(index-1)*half+shear*(t-waterEdge),
    low+(waterHigh?2.15*(1-u):landHigh?2.13*u:0)];
}
// One continuous indexed sheet, with a twist between each adjacent pair of
// glulams. A gable on the lake faces a valley across the building.
function fittedRoof(){
  const v=[],t=[],cache=new Map(),boundary=new Map();
  function vertex(s,depth,h){
    const xyz=butlerPoint(s,depth,h).map(x=>Math.round(x*10)),key=xyz.join(',');
    if(!cache.has(key)){cache.set(key,v.length/3);v.push(...xyz);}
    return cache.get(key);
  }
  function quad(a,b,c,d){
    t.push(a,b,c,a,c,d);
    for(const [i,j] of [[a,b],[b,c],[c,d],[d,a]]){
      if(!boundary.delete(j+','+i))boundary.set(i+','+j,[i,j]);
    }
  }
  const depths=[waterEdge,3.4,5.8,8.7,11.6,14.5,17.4,20.2,22.2,landEdge];
  for(let i=0;i<8;i++){
    const at=(u,d)=>{
      const [s,h]=butlerRib(i,d),[ss,hh]=butlerRib(i+1,d);
      return vertex(s+(ss-s)*u,d,h+(hh-h)*u);
    };
    for(let j=0;j+1<depths.length;j++)for(let k=0;k<3;k++){
      const a=depths[j],b=depths[j+1];quad(at(k/3,a),at((k+1)/3,a),at((k+1)/3,b),at(k/3,b));
    }
  }
  for(const [edge,end] of [[0,3.6],[8,37]]){
    for(let j=1;j<depths.length-2;j++){
      const a=depths[j],b=depths[j+1],sa=butlerRib(edge,a)[0],sb=butlerRib(edge,b)[0];
      const first=[vertex(end,a,low),vertex(sa,a,low),vertex(sb,b,low),vertex(end,b,low)];
      quad(...(edge===0?first:first.reverse()));
    }
  }
  const links=new Map(boundary.values()),edge=[],start=links.keys().next().value;
  let cur=start;
  do{edge.push(cur);cur=links.get(cur);}while(cur!==undefined&&cur!==start&&edge.length<=links.size);
  return {v,t,edges:[edge]};
}
export const butlerRoof=fittedRoof();
