import {createPavementSurface} from './path-surface.js';
import {Batch,triangles,lowestGround} from './landscape-kit.js';
import {fieldstone,layFieldstone,seeded,yardWallLawnHeight} from './yard-walls.js';
import {diningLink,diningRotundas,stoneDavisBedLevel,stoneDavisEntryFrame,stoneDavisEntryPoint,stoneDavisForecourtLevel,stoneDavisForecourtParts,stoneDavisSteps,stoneDavisThreshold} from './stone-davis-site.js';

// The concrete apron runs from the lowest tread to the forecourt's kerb between the setts.
// From the tread it runs evenly to the forecourt's level at the setts' back and on with the
// forecourt to the kerb; the College Road panorama shows it all but level.
// Both render and walking use these quads.
const aprons=new WeakMap();
export function createStoneDavisApron(ground){
  if(aprons.has(ground))return aprons.get(ground);
  const {front,apronEnd,setts,apronHalf,rise,steps:treads}=stoneDavisSteps,foot=stoneDavisThreshold-rise*treads;
  const surface=createPavementSurface(),across=10;
  const ds=[];for(let d=front;d<setts-1e-6;d+=(setts-front)/8)ds.push(d);for(let d=setts;d<=apronEnd+1e-6;d+=(apronEnd-setts)/3)ds.push(d);
  const lift=.1,level=(x,z)=>stoneDavisForecourtLevel(x,z)+lift;
  const rows=ds.map(d=>Array.from({length:across+1},(_,j)=>{
    const [x,z]=stoneDavisEntryPoint(apronHalf*(2*j/across-1),d);
    const [sx,sz]=stoneDavisEntryPoint(apronHalf*(2*j/across-1),setts),t=Math.min(1,(d-front)/(setts-front));
    return [x,d<setts?foot+(level(sx,sz)-foot)*t:level(x,z),z];
  }));
  const faces=[];
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<across;j++){
    const face=[rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]];
    faces.push(face);surface.quad(...face);
  }
  const height=(x,z)=>x>196&&x<213&&z>201&&z<218?surface.groundAt(x,z):null;
  const apron={height,faces,rows};
  aprons.set(ground,apron);
  return apron;
}

// The setts either side of the apron, the planted beds behind them, the low stone cheeks
// along the apron's sides where it and the beds part, and the bike-rack rail at the setts' back.
export function addStoneDavisForecourt(batch,ground){
  const {front,apronEnd,setts,lowWall,apronHalf,halfWidth}=stoneDavisSteps;
  const p=(u,d,y)=>{const [x,z]=stoneDavisEntryPoint(u,d);return [x,y,z];};
  const level=(u,d)=>stoneDavisForecourtLevel(...stoneDavisEntryPoint(u,d));
  const bed=(u,d)=>stoneDavisBedLevel(...stoneDavisEntryPoint(u,d));
  const tones=['#8d8b84','#87857e','#939089'];
  for(const [lo,hi] of stoneDavisForecourtParts.setts){
    const n=8;
    for(let i=0;i<n;i++)for(let k=0;k<3;k++){
      const d0=setts+(apronEnd-setts)*k/3,d1=setts+(apronEnd-setts)*(k+1)/3;
      const u=(d,t)=>lo(d)+(hi(d)-lo(d))*t,a=i/n,b=(i+1)/n;
      const q=[[u(d0,a),d0],[u(d0,b),d0],[u(d1,b),d1],[u(d1,a),d1]];
      batch.part('pavement').quad(...q.map(([uu,dd])=>p(uu,dd,level(uu,dd)+.1)),tones[(i+k)%3]);
    }
  }
  // The setts' back stands a few centimetres over the bed's foot, and their front and the apron's
  // meet the asphalt along a granite kerb; both edges are closed down to the cut ground.
  const kerb='#a9a69d',edge=(u0,u1,d,lo,hi,color)=>batch.quad(p(u0,d,level(u0,d)+lo),p(u1,d,level(u1,d)+lo),p(u1,d,level(u1,d)+hi),p(u0,d,level(u0,d)+hi),color);
  for(const [lo,hi] of stoneDavisForecourtParts.setts)edge(lo(setts),hi(setts),setts,-.1,.1,tones[0]);
  const west=stoneDavisForecourtParts.setts[0][0](apronEnd),east=stoneDavisForecourtParts.setts[1][1](apronEnd);
  edge(west,east,apronEnd,-.15,.112,kerb);
  for(let k=0;k<8;k++){
    const u0=west+(east-west)*k/8,u1=west+(east-west)*(k+1)/8,d0=apronEnd-.15;
    batch.quad(p(u0,d0,level(u0,d0)+.112),p(u1,d0,level(u1,d0)+.112),p(u1,apronEnd,level(u1,apronEnd)+.112),p(u0,apronEnd,level(u0,apronEnd)+.112),kerb);
  }
  for(const [lo,hi] of stoneDavisForecourtParts.beds){
    const n=6,m=10;
    for(let i=0;i<n;i++)for(let k=0;k<m;k++){
      const d0=lowWall+(setts-lowWall)*k/m,d1=lowWall+(setts-lowWall)*(k+1)/m;
      const u=(d,t)=>lo(d)+(hi(d)-lo(d))*t,a=i/n,b=(i+1)/n;
      const q=[[u(d0,a),d0],[u(d0,b),d0],[u(d1,b),d1],[u(d1,a),d1]];
      batch.quad(...q.map(([uu,dd])=>p(uu,dd,bed(uu,dd)+.02)),(i+k)%2?'#59633f':'#535d3a');
    }
  }
  // The apron's sides from the lowest tread to the setts: a low stone cheek a little over the
  // higher of the apron and the bed beside it, laid in the low walls' fieldstone on its face to the apron.
  const {rows}=createStoneDavisApron(ground),stone=fieldstone.face,cap='#a49e90',random=seeded(3301);
  const [ex,ez]=stoneDavisEntryPoint(1,0),[ox,oz]=stoneDavisEntryPoint(0,0);
  for(const [side,j] of [[-1,0],[1,rows[0].length-1]]){
    const u=side*apronHalf,first=rows[0][j],last=rows.find(row=>stoneDavisEntryFrame(row[j][0],row[j][2])[1]>=setts-1e-6)[j];
    const top=row=>Math.max(row[1],bed(u,stoneDavisEntryFrame(row[0],row[2])[1]))+.15;
    layFieldstone(batch,[first[0],first[2]],[last[0],last[2]],[-side*(ex-ox),-side*(ez-oz)],first[1],last[1],top(first),top(last),random);
    for(let i=0;i<rows.length-1;i++){
      const a=rows[i][j],b=rows[i+1][j];
      const da=stoneDavisEntryFrame(a[0],a[2])[1],db=stoneDavisEntryFrame(b[0],b[2])[1];
      if(da>=setts-1e-6)break;
      const u=side*apronHalf,ba=bed(u,da),bb=bed(u,db);
      const ta=Math.max(a[1],ba)+.15,tb=Math.max(b[1],bb)+.15,la=Math.min(a[1],ba)-.15,lb=Math.min(b[1],bb)-.15;
      const o=side*.14;
      batch.quad(p(u,da,la),p(u,db,lb),p(u,db,tb),p(u,da,ta),stone);
      batch.quad(p(u+o,da,la),p(u+o,db,lb),p(u+o,db,tb),p(u+o,da,ta),stone);
      batch.quad(p(u,da,ta),p(u,db,tb),p(u+o,db,tb),p(u+o,da,ta),cap);
    }
  }
  // The bike racks: low black hoops along the setts' back, as photographed on both sides.
  const iron='#262a28';
  for(const [lo,hi] of stoneDavisForecourtParts.setts){
    const u0=lo(setts)+.5,u1=hi(setts)-.5,count=Math.floor((u1-u0)/.9);
    for(let k=0;k<=count;k++){
      const uu=u0+(u1-u0)*k/count,d=setts+.15,y=level(uu,d)+.1,top=y+.78;
      for(const e of [-.25,.25])batch.quad(p(uu+e-.02,d,y),p(uu+e+.02,d,y),p(uu+e+.02,d,top),p(uu+e-.02,d,top),iron);
      batch.quad(p(uu-.27,d,top-.04),p(uu+.27,d,top-.04),p(uu+.27,d,top),p(uu-.27,d,top),iron);
    }
    batch.quad(p(u0-.25,setts+.15,level(u0,setts)+.5),p(u1+.25,setts+.15,level(u1,setts)+.5),p(u1+.25,setts+.15,level(u1,setts)+.54),p(u0-.25,setts+.15,level(u0,setts)+.54),iron);
  }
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
  const slab=(a,b,y,color='#b3afa1')=>trim.part('pavement').quad(point(-w,a,y),point(w,a,y),point(w,b,y),point(-w,b,y),color);
  const face=(l,r,d,lo,hi,color)=>trim.quad(point(l,d,lo),point(r,d,lo),point(r,d,hi),point(l,d,hi),color);
  // Each side stands to the higher of the tread and the lawn or bed beside the flight, which
  // the panorama shows held level with the landing by stone cheeks. Beside the landing the lawn
  // is the strip drawn behind the low walls (dist/yard-walls.js), over the ground.
  const beside=(u,d)=>{const p=stoneDavisEntryPoint(u,d);return yardWallLawnHeight(...p)??ground(...p);};
  const cheek=(u,a,b,y)=>{
    const bottom=d=>Math.min(y,ground(...stoneDavisEntryPoint(u,d))-.12);
    const top=d=>Math.max(y,beside(u+Math.sign(u)*.3,d)+.1);
    trim.quad(point(u,a,bottom(a)),point(u,b,bottom(b)),point(u,b,top(b)),point(u,a,top(a)),'#a3a094');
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
  for(const face of faces)trim.part('pavement').quad(...face,'#a3a094');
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
