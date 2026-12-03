import {Batch,triangles} from './landscape-kit.js';
import {
  batesApproachHeight,batesCourtyard,batesCourtyardApproach,batesCourtyardParapets,
  batesCourtyardLevel,batesCourtyardPlanter,batesCourtyardTables,batesKitchenProjection,
  batesKitchenRoofLevel,batesTablePoint
} from './bates-courtyard-site.js';

const point=([x,z],y)=>[x,y,z];
const mix=([ax,az],[bx,bz],t)=>[ax+(bx-ax)*t,az+(bz-az)*t];

export function addBatesCourtyard(scene,ground) {
  const surfaces=new Batch(), details=new Batch();
  const wall='#77716a', cap='#aba69a';
  function top(batch,poly,y,color){
    for(const tri of triangles(poly))batch.tri(...tri.map(p=>point(p,y)),color);
  }
  function raised(batch,poly,base,high,sides,color){
    top(batch,poly,high,color);
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length];
      batch.quad(point(a,base(...a)),point(b,base(...b)),point(b,high),point(a,high),sides);
    }
  }
  raised(surfaces,batesCourtyard,(x,z)=>ground(x,z)-.18,batesCourtyardLevel,wall,'#b4b3ae');
  raised(surfaces,batesKitchenProjection,(x,z)=>ground(x,z)-.18,batesKitchenRoofLevel,wall,'#646761');

  const [nw,ne,se,sw]=batesCourtyardApproach;
  const approach=(u,v)=>{
    const p=mix(mix(nw,ne,u),mix(sw,se,u),v);
    return point(p,batesApproachHeight(...p,ground)+.018*u);
  };
  for(let row=0;row<24;row++)for(let col=0;col<14;col++){
    const u=col/14,v=row/24,uu=(col+1)/14,vv=(row+1)/24;
    surfaces.quad(approach(u,v),approach(u,vv),approach(uu,vv),approach(uu,v),'#a19f99');
  }

  // The east apron has a raised edge above the north service slope.
  // Close both side faces into the original terrain, including at DEM seams.
  for(const side of [0,1])for(let col=0;col<14;col++){
    const a=approach(col/14,side),b=approach((col+1)/14,side);
    surfaces.quad([a[0],ground(a[0],a[2])-.05,a[2]],[b[0],ground(b[0],b[2])-.05,b[2]],b,a,wall);
    if(side===0){
      const curb=p=>[p[0],p[1]+.15,p[2]];
      const inner=col=>approach(col/14,.009);
      const c=inner(col),d=inner(col+1);
      details.quad(a,b,curb(b),curb(a),wall);
      details.quad(curb(a),curb(b),curb(d),curb(c),cap);
      details.quad(curb(c),curb(d),d,c,wall);
    }
  }

  const floor=()=>batesCourtyardLevel;
  const [deckNW,deckNE,deckSE,deckSW]=batesCourtyard;
  const tile=(u,v)=>point(mix(mix(deckNW,deckNE,u),mix(deckSW,deckSE,u),v),batesCourtyardLevel+.005);
  const seam='#96938c';
  for(const u of [.47,.83])details.quad(tile(u-.001,0),tile(u-.001,1),tile(u+.001,1),tile(u+.001,0),seam);
  for(const v of [.33,.57,.83])details.quad(tile(0,v-.001),tile(0,v+.001),tile(1,v+.001),tile(1,v-.001),seam);

  for(const [a,b] of batesCourtyardParapets){
    const dx=b[0]-a[0],dz=b[1]-a[1],size=Math.hypot(dx,dz);
    const nx=-dz/size*.118,nz=dx/size*.118;
    const rail=[[a[0]-nx,a[1]-nz],[b[0]-nx,b[1]-nz],[b[0]+nx,b[1]+nz],[a[0]+nx,a[1]+nz]];
    raised(details,rail,floor,batesCourtyardLevel+.93,wall,cap);
  }

  raised(details,batesCourtyardPlanter,floor,batesCourtyardLevel+.46,wall,cap);
  const planterSoil=batesCourtyardPlanter.map(([x,z],i)=>[x+(i%3===0?.19:-.19),z+(i<2?.19:-.19)]);
  top(details,planterSoil,batesCourtyardLevel+.467,'#655f4b');

  // Four light picnic benches are visible in the current aerial.
  for(const table of batesCourtyardTables){
    const board=(l,r,n,s,low,high,color)=>{
      const poly=[[l,n],[r,n],[r,s],[l,s]].map(([u,v])=>batesTablePoint(table,u,v));
      raised(details,poly,()=>batesCourtyardLevel+low,batesCourtyardLevel+high,color,color);
    };
    for(const u of [-.73,.73]){
      for(const v of [-.54,.54])board(u-.046,u+.046,v-.046,v+.046,0,.43,'#555450');
      board(u-.045,u+.045,-.63,.63,.35,.42,'#555450');
      board(u-.055,u+.055,-.13,.13,.39,.74,'#555450');
    }
    for(const v of [-.66,.49])board(-1.08,1.08,v,v+.17,.42,.47,'#d0cdc1');
    for(const v of [-.31,-.15,.01,.17])board(-1.08,1.08,v,v+.14,.74,.81,'#d5d1c5');
  }
  surfaces.mesh(scene).name='Bates courtyard · kitchen roof and turnaround approach';
  details.mesh(scene).name='Bates courtyard · parapets, tables and planter';
}
