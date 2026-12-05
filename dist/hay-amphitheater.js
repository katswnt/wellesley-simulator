import {Batch,contains,extent,seeded,texture} from './landscape-kit.js';
import {drape} from './draped-surface.js';
import {createHayAmphitheater,hayAisleHalf,hayAisles,hayBench,hayBottom,hayEastWalk,hayEdges,hayPoint,haySkirt,hayTiers,hayTop,hayTreeBeds} from './hay-amphitheater-site.js';

export const hayTerraceTrees=[
  [12.2,10.3,19.9,7.2,5.8,61,7.1,.86,-.42,.19],
  [20.6,9.5,22.1,7.4,6.6,87,7.4,.93,.17,-.49],
  [41.3,10.48,19.3,7.9,6.1,19,7.5,.86,.29,.17]
].map(([u,d,...tree])=>[...hayPoint(u,d),...tree]);
const skirtOverlap=.10;
const stone='#b9b4a9',cap='#c8c4b8',tread='#aba99f',brick='#9c6657';
const flagstones=['#b6b7b0','#bbbcb5','#b8b8b1','#b3b5b1','#bab9b1'];

export function addHayAmphitheater(scene,ground,lawnMaterial){
  const site=createHayAmphitheater(ground);
  const masonry=new Batch(),paving=new Batch(),skirt=new Batch();
  const at=(u,d,y)=>{const [x,z]=hayPoint(u,d);return [x,y,z];};
  const intervals=(a,b,count)=>Array.from({length:count+1},(_,i)=>a+(b-a)*i/count);
  const row=(d,band)=>{
    const [left,right]=hayEdges(d),[west,east]=hayAisles(d);
    return [left,west-hayAisleHalf,west+hayAisleHalf,east-hayAisleHalf,east+hayAisleHalf,right].slice(band,band+2);
  };
  function run(batch,start,end,range,y,color,count=12){
    const a=intervals(...range(start),count),b=intervals(...range(end),count);
    for(let i=0;i<count;i++){
      batch.quad(at(a[i],start,y(a[i],start)),at(a[i+1],start,y(a[i+1],start)),
        at(b[i+1],end,y(b[i+1],end)),at(b[i],end,y(b[i],end)),color);
    }
  }
  function riser(batch,d,range,below,above,color,count=12){
    const a=intervals(...range(d),count);
    for(let i=0;i<count;i++){
      const station=a[i],next=a[i+1],w=(next-station)/2.5;
      batch.quad(at(station,d,below),at(next,d,below),at(next,d,above),at(station,d,above),color,
        [[0,below/2.5],[w,below/2.5],[w,above/2.5],[0,above/2.5]]);
    }
  }
  const riseDepth=(hayBottom-hayTop)/hayTiers;
  for(let n=0;n<hayTiers;n++){
    const a=hayTop+n*riseDepth,b=a+riseDepth;
    for(let band=0;band<5;band++){
      const range=d=>row(d,band),aisle=band%2===1,count=aisle?3:14;
      const top=site.level(n,hayTiers),bottom=site.level(n+1,hayTiers);
      if(aisle){
        const mid=(a+b)/2,half=site.level(2*n+1,2*hayTiers);
        run(paving,a,mid,range,()=>half,stone,count);
        run(paving,mid,b,range,()=>bottom,stone,count);
        riser(paving,a,range,half,top,tread,count);
        riser(paving,mid,range,bottom,half,tread,count);
        for(const edge of [0,1]){
          paving.quad(at(range(a)[edge],a,bottom),at(range(mid)[edge],mid,bottom),
            at(range(mid)[edge],mid,half),at(range(a)[edge],a,half),stone);
        }
      }else{
        run(paving,a,b-.19,range,()=>bottom,tread,count);
        run(paving,b-.19,b,range,()=>bottom,cap,count);
        riser(masonry,a,range,bottom,top-.063,brick,count);
        riser(paving,a,range,top-.063,top,cap,count);
      }
    }
  }
  const [left,right]=hayEdges(hayTop);
  const courses=intervals(haySkirt.near,hayTop,13),columns=intervals(left,right,58),joint=.023,mortar='#95978f';
  for(let i=0;i<courses.length-1;i++){
    const a=courses[i],b=courses[i+1],seam=b-joint;
    // All courses share these vertices along the curved landing. Stagger only
    // the mortar colour so adjoining flags meet even at the terrain cut.
    for(let c=0;c<columns.length-1;c++){
      const u=columns[c],v=columns[c+1],edge=v-joint,offset=c+(i%2);
      const shade=flagstones[(i*2+Math.floor(offset/2)*3)%flagstones.length];
      for(const [lo,hi,color] of [[u,edge,shade],[edge,v,offset%2===1?mortar:shade]]){
        const range=()=>[lo,hi];
        run(paving,a,seam,range,site.crossfall,color,1);
        run(paving,seam,b,range,site.crossfall,mortar,1);
      }
    }
  }
  const floor=(x,z)=>site.height(x,z)??ground(x,z);
  drape(paving,hayEastWalk,floor,.023,'#606260');
  const litter=seeded(723),leafColors=['#8a795f','#86745d','#a08a6b','#706954'];
  for(const bed of hayTreeBeds){
    drape(paving,bed,floor,.018,'#796f5b');
    const [west,north,east,south]=extent(bed);
    for(let n=0;n<180;n++){
      const x=west+litter()*(east-west),z=north+litter()*(south-north);
      if(!contains(bed,x,z))continue;
      const angle=litter()*Math.PI,dx=.075*Math.cos(angle),dz=.075*Math.sin(angle);
      const y=floor(x,z)+.030;
      paving.tri([x-dx,y,z-dz],[x-dz*.5,y+.008,z+dx*.5],[x+dx,y,z+dz],leafColors[n%4]);
    }
  }
  const toe=intervals(hayBottom,haySkirt.far+skirtOverlap,4);
  for(let i=0;i<toe.length-1;i++)for(let band=0;band<5;band++)
    run(skirt,toe[i],toe[i+1],d=>row(d,band),site.crossfall,'#8c845f',band%2===1?3:14);
  const rows=[...intervals(haySkirt.near,hayTop,20),...intervals(hayTop,hayBottom,hayTiers*2).slice(1),...intervals(hayBottom,haySkirt.far+skirtOverlap,5).slice(1)];
  for(const [edge,color] of [[0,'#818364'],[1,'#777c5d']]){
    const section=d=>{const x=hayEdges(d)[edge];return edge?[x,x+haySkirt.side+skirtOverlap]:[x-haySkirt.side-skirtOverlap,x];};
    for(let i=0;i<rows.length-1;i++){
      const a=rows[i],b=rows[i+1],mid=(a+b)/2;
      const get=(u,d)=>{
        const t=d===a?d+.00001:d-.00001;
        const [x,z]=hayPoint(u,t);
        return site.height(x,z)??ground(x,z);
      };
      run(skirt,a,b,section,get,color,4);
      if(mid>hayTop&&mid<hayBottom){
        const [u,v]=section(a);
        const prior=station=>site.height(...hayPoint(station,a-.00001))??ground(...hayPoint(station,a));
        skirt.quad(at(u,a,get(u,a)),at(v,a,get(v,a)),at(v,a,prior(v)),at(u,a,prior(u)),color);
      }
    }
  }
  // The pale low stone bench centered between the aisles faces the lawn.
  const {center:u,depth:d,width,thickness,height}=hayBench,y=site.benchY;
  const block=(a,b,n,f,lo,hi,color)=>{
    const p=at(a,n,lo),q=at(b,n,lo),r=at(b,f,lo),s=at(a,f,lo);
    const P=at(a,n,hi),Q=at(b,n,hi),R=at(b,f,hi),S=at(a,f,hi);
    paving.quad(p,q,Q,P,color);paving.quad(q,r,R,Q,color);
    paving.quad(r,s,S,R,color);paving.quad(s,p,P,S,color);
    paving.quad(P,Q,R,S,color);
  };
  const l=u-width/2,r=u+width/2,f=d+thickness/2,n=d-thickness/2;
  block(l,r,n,n+.19,y-.13,y+height,cap);
  block(l,r,n,f,y-.13,y+.44,stone);
  block(l-.025,r+.025,n-.025,f+.045,y+.42,y+.50,cap);
  for(let i=0;i<=4;i++){
    const a=l+(r-l-.15)*i/4;
    block(a,a+.15,n,f+.065,y-.13,y+.415,stone);
    block(a,a+.15,n,n+.26,y+.49,y+.97,stone);
  }
  const brickMap=typeof document==='undefined'?null:texture('brick');
  masonry.mesh(scene,brickMap).name='Hay Amphitheater · brick risers';
  paving.mesh(scene).name='Hay Amphitheater · seating, aisles and upper terrace';
  const lawn=skirt.mesh(scene);
  lawn.name='Hay Amphitheater · lawn junction';
  if(lawnMaterial){
    lawn.material.dispose();
    lawn.material=lawnMaterial;
  }
}
