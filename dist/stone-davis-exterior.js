import {createPavementSurface} from './path-surface.js';
import {Batch,triangles,lowestGround} from './landscape-kit.js';
import {diningLink,diningRotundas,stoneDavisApronHalfWidth,stoneDavisEntryPoint,stoneDavisSteps,stoneDavisThreshold} from './stone-davis-site.js';

// The foreground concrete in the College view runs all the way to the
// lowest tread. Let the first station meet that tread before following
// the surveyed descent to the drive. Both render and walking use these quads.
const aprons=new WeakMap();
export function createStoneDavisApron(ground){
  if(aprons.has(ground))return aprons.get(ground);
  const {front,apronEnd,rise,steps:treads}=stoneDavisSteps;
  const surface=createPavementSurface(),steps=16,across=10;
  const rows=Array.from({length:steps+1},(_,i)=>{
    const d=front+(apronEnd-front)*i/steps,width=stoneDavisApronHalfWidth(d),mix=Math.min(i/2,1);
    return Array.from({length:across+1},(_,j)=>{
      const [x,z]=stoneDavisEntryPoint(width*(2*j/across-1),d);
      const y=(stoneDavisThreshold-rise*treads)*(1-mix)+(ground(x,z)+.075)*mix;
      return [x,y,z];
    });
  });
  const faces=[];
  for(let i=0;i<steps;i++)for(let j=0;j<across;j++){
    const face=[rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]];
    faces.push(face);surface.quad(...face);
  }
  const height=(x,z)=>x>198&&x<212&&z>201&&z<218?surface.groundAt(x,z):null;
  const apron={height,faces};
  aprons.set(ground,apron);
  return apron;
}

const concrete='#b5af9f',cap='#c6c1b2',intrados='#858478',iron='#3d4440';

export function addStoneDavisDining(scene,ground,{bricks,trim,roofs}){
  const glass=new Batch();
  const linkBase=lowestGround(diningLink.poly,ground)-.35;
  const flat=(p,y)=>[p[0],y,p[1]];
  const {poly,roofY}=diningLink;
  poly.forEach((a,i)=>{
    const b=poly[(i+1)%poly.length],w=Math.hypot(b[0]-a[0],b[1]-a[1])/3.5;
    bricks.quad(flat(a,linkBase),flat(b,linkBase),flat(b,roofY-.21),flat(a,roofY-.21),'#a27160',[[0,0],[w,0],[w,1],[0,1]]);
    trim.quad(flat(a,roofY-.24),flat(b,roofY-.24),flat(b,roofY),flat(a,roofY),concrete);
  });
  for(const face of triangles(poly))roofs.tri(...face.map(p=>flat(p,roofY)),'#616564',face.map(([x,z])=>[x/3,z/3]));

  const bays=18,segments=8,step=2*Math.PI/bays;
  const paneTones=['#5d706d','#75857c','#645e51','#718680','#6e746c','#546560'];
  for(const {x,z,radius,roofY,base} of diningRotundas){
    const spring=roofY-1.28,inner=radius-.45,floor=base+.28;
    const p=(angle,r,y)=>[x+r*Math.cos(angle),y,z+r*Math.sin(angle)];
    for(let bay=0;bay<bays;bay++){
      const start=bay*step,end=start+step;
      const a=start+.027,b=end-.027;
      // Brick piers carry the concrete ring. Dark glazing extends behind
      // its openings so the crescent beneath each arch reads in silhouette.
      const bottom=Math.min(base-.3,ground(x+inner*Math.cos(start),z+inner*Math.sin(start))-.30);
      const pier='#aa7763';
      bricks.quad(p(start-.027,inner+.09,bottom),p(a,inner+.09,bottom),p(a,inner+.09,spring),p(start-.027,inner+.09,spring),
        pier,[[0,0],[.12,0],[.12,1.2],[0,1.2]]);
      for(const angle of [start-.027,a]){
        bricks.quad(p(angle,inner+.09,bottom),p(angle,inner,bottom),p(angle,inner,spring),p(angle,inner+.09,spring),
          pier,[[0,0],[.03,0],[.03,1.2],[0,1.2]]);
      }
      for(const [from,to] of [[a,(a+b)/2],[(a+b)/2,b]]){
        glass.quad(p(from,inner,floor),p(to,inner,floor),p(to,inner,roofY-.16),p(from,inner,roofY-.16),paneTones[(bay+Math.round(from/step))%paneTones.length]);
        trim.quad(p(from,inner+.025,bottom),p(to,inner+.025,bottom),p(to,inner+.025,floor),p(from,inner+.025,floor),'#8b8578');
        trim.quad(p(from,inner+.025,spring-.06),p(to,inner+.025,spring-.06),p(to,inner+.025,spring+.015),p(from,inner+.025,spring+.015),'#87877c');
      }
      const mid=(a+b)/2;
      trim.quad(p(mid-.006,inner+.018,floor),p(mid+.006,inner+.018,floor),p(mid+.006,inner+.018,spring),p(mid-.006,inner+.018,spring),'#8f8f81');
      for(let i=0;i<segments;i++){
        const f=i/segments,g=(i+1)/segments,aa=start+step*f,ab=start+step*g;
        const scallop=t=>spring+1.04*Math.sqrt(Math.max(0,1-((t-.5)/.465)**2));
        const ya=scallop(f),yb=scallop(g);
        trim.quad(p(aa,radius,ya),p(ab,radius,yb),p(ab,radius,roofY),p(aa,radius,roofY),concrete);
        trim.quad(p(aa,inner-.04,ya),p(ab,inner-.04,yb),p(ab,radius,yb),p(aa,radius,ya),intrados);
        trim.quad(p(aa,radius,roofY-.08),p(ab,radius,roofY-.08),p(ab,radius,roofY+.025),p(aa,radius,roofY+.025),cap);
        const topA=p(aa,radius,roofY),topB=p(ab,radius,roofY);
        roofs.tri([x,roofY,z],topB,topA,'#626763',[[x/3,z/3],[topB[0]/3,topB[2]/3],[topA[0]/3,topA[2]/3]]);
      }
    }
  }
  const mesh=glass.mesh(scene);mesh.name='Stone-Davis dining glazing';
}

export function addStoneDavisSteps(trim,ground){
  const {halfWidth:w,landing,run,rise,steps,front}=stoneDavisSteps;
  const point=(u,d,y)=>{const [x,z]=stoneDavisEntryPoint(u,d);return [x,y,z];};
  const slab=(a,b,y,color='#b3afa1')=>trim.quad(point(-w,a,y),point(w,a,y),point(w,b,y),point(-w,b,y),color);
  const face=(l,r,d,lo,hi,color)=>trim.quad(point(l,d,lo),point(r,d,lo),point(r,d,hi),point(l,d,hi),color);
  const cheek=(u,a,b,y)=>{
    const bottom=d=>Math.min(y,ground(...stoneDavisEntryPoint(u,d))-.12);
    trim.quad(point(u,a,bottom(a)),point(u,b,bottom(b)),point(u,b,y),point(u,a,y),'#a3a094');
  };
  slab(-.02,landing,stoneDavisThreshold);
  for(const u of [-w,w])cheek(u,-.02,landing,stoneDavisThreshold);
  for(let i=0;i<steps;i++){
    const back=landing+i*run,y=stoneDavisThreshold-(i+1)*rise;
    slab(back,back+run,y);
    slab(back+run-.042,back+run+.012,y+.007,'#c4bfae');
    face(-w,w,back,y,y+rise,'#9d9989');
    for(const u of [-w,w])cheek(u,back,back+run,y);
  }
  const {faces}=createStoneDavisApron(ground);
  for(const face of faces)trim.quad(...face,'#a3a094');
  for(const u of [-w+.10,w-.10]){
    for(let i=0;i<4;i++){
      const d=i===0?.41:landing+(front-landing)*(i-1)/2-.02;
      const y=stoneDavisThreshold-rise*Math.max(0,i===0?0:Math.ceil((d-landing)/run));
      face(u-.024,u+.024,d,y,y+.93,iron);
      trim.quad(point(u,d-.026,y),point(u,d+.026,y),point(u,d+.026,y+.93),point(u,d-.026,y+.93),iron);
    }
    const rail=(a,b,y,hi)=>{
      trim.quad(point(u-.023,a,y),point(u+.023,a,y),point(u+.023,b,hi),point(u-.023,b,hi),iron);
      trim.quad(point(u,a,y-.041),point(u,b,hi-.041),point(u,b,hi),point(u,a,y),iron);
    };
    rail(.40,landing,stoneDavisThreshold+.93,stoneDavisThreshold+.93);
    rail(landing,front,stoneDavisThreshold+.93,stoneDavisThreshold-(steps*rise)+.93);
  }
}
