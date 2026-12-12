import {Batch,seeded,triangles} from './landscape-kit.js';
import {poolRim} from './landscape-sites.js';

// A section around a vertical axis. Sharp steps in the section leave
// narrow rings of shade under the successive cuts in a clipped evergreen.
function turn(batch,x,y,z,section,colour,sides,roughness=0,depth=1){
  const random=seeded(Math.round(284*x+373*z)),tint=batch.tint(colour);
  let prev;
  for(const [h,r] of section){
    const ring=Array.from({length:sides},(_,i)=>{
      const t=i*Math.PI*2/sides,radius=r*(1+roughness*(random()-.5));
      return [x+radius*Math.cos(t),y+h,z+depth*radius*Math.sin(t)];
    });
    if(prev)for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      const shade=roughness?tint.clone().multiplyScalar(.87+random()*.25):tint;
      if(!r)batch.tri(prev[i],ring[i],prev[j],shade);
      else batch.quad(prev[i],ring[i],ring[j],prev[j],shade);
    }
    prev=ring;
  }
}

const marble='#dacbb1',granite='#998e79';
function beam(batch,a,b,bottom,top,width,colour){
  const [x,z]=a,[u,v]=b,d=width*.5/Math.hypot(u-x,v-z),dx=(v-z)*d,dz=(x-u)*d;
  const run=[[x+dx,z+dz],[u+dx,v+dz],[u-dx,v-dz],[x-dx,z-dz]];
  const row=y=>run.map(([x,z])=>[x,y,z]);
  const low=row(bottom),high=row(top);
  for(let i=0;i<4;i++){const j=(i+1)%4;batch.quad(low[i],high[i],high[j],low[j],colour);}
  batch.quad(...high,colour);
}

// The small red-roofed garden pavilion occupies an existing survey footprint.
// Its long side is open. Keep the residence itself outside this model.
export function gardenPavilion(b,trim){
  const [x,z]=b.poly[0];
  if(x!==-38.7||z!==768.7)return false;
  const at=(u,v)=>[-39-.544*u+.839*v,764.9+.839*u+.544*v];
  const slab=(bottom,top,w,l,c)=>beam(trim,at(-l,0),at(l,0),bottom,top,w,c);
  slab(41,45.84,5.4,6.3,granite);slab(45.84,46.05,5.55,6.4,marble);
  for(const u of [-5.65,-3.4,-1.14,1.14,3.4,5.65])for(const v of [-2,2]){
    const [x,z]=at(u,v);
    turn(trim,x,46,z,[[0,.34],[.48,.34],[.6,.24],[3.04,.195],[3.25,.33],[3.45,.33]],marble,10);
  }
  slab(49.45,49.8,5.4,6.24,marble);slab(49.8,49.93,5.84,6.45,'#894c37');
  // Hip roof, with a ridge and four broad overhanging eaves.
  const roof=(u,v,h)=>{const [x,z]=at(u,v);return [x,h,z];};
  for(const sign of [-1,1]){
    trim.quad(roof(-6.45,2.92*sign,49.93),roof(6.45,2.92*sign,49.93),roof(3.8,0,51.1),roof(-3.8,0,51.1),'#c66b47');
    trim.tri(roof(sign*6.45,-2.92,49.93),roof(sign*6.45,2.92,49.93),roof(sign*3.8,0,51.1),'#af523a');
  }
  slab(51.06,51.19,.26,3.87,'#dc8e60');
  return true;
}

const cuts={
  cone:[[.05,.68],[.07,1],[.2,.9],[.89,.19],[.98,.09],[1,0]],
  globe:[[.16,.15],[.2,.55],[.32,.87],[.5,1],[.72,.96],[.86,.77],[.96,.46],[1,0]],
  column:[[.08,.74],[.1,.98],[.72,.98],[.92,.9],[.98,.61],[1,0]],
  urn:[[.06,.65],[.18,.9],[.24,.9],[.31,.5],[.48,.36],[.63,.93],[.81,1],[.94,.68],[1,0]],
  tiers:[[.04,.65],[.06,1],[.19,.93],[.24,.31],[.3,.21],[.33,.81],[.45,.76],
    [.5,.26],[.56,.18],[.59,.65],[.71,.6],[.75,.17],[.8,.12],[.84,.4],[.93,.36],[1,0]],
  spire:[[.04,.84],[.08,1],[.31,.65],[.34,.42],[.39,.79],[.59,.46],
    [.62,.3],[.65,.55],[.83,.25],[.84,.15],[.87,.29],[1,0]]
};
// The seven tallest crowns have laser heights. Smaller silhouettes and
// the choice of pruning pattern are an interpretation of the lake views.
const crowns=[
  [-60.8,747.8,14.3,2.4,'spire'],[-45.8,738.8,11.1,2.2,'tiers'],[-74.2,753.8,9.9,2.25,'cone'],
  [-65.2,785.2,9.2,2.05,'column'],[-54.8,789.8,9.4,2,'spire'],[-51.8,756.8,8.7,2.25,'urn'],[-77.2,765.8,8.5,1.68,'tiers'],
  [-91,752,5.5,2.55,'globe'],[-82,753,4.8,1.55,'column'],[-68,751.5,6.7,1.65,'tiers'],
  [-54,743,5,1.55,'globe'],[-50,740,5.3,1.38,'cone'],[-39,735,4.2,1.6,'urn'],[-33,732,4,1.7,'globe'],
  [-94,761,5.4,2.05,'spire'],[-88,762,4.5,1.65,'cone'],[-70,762.6,5.6,1.65,'urn'],
  [-65,765,6.5,1.73,'column'],[-59,764,7.1,1.75,'cone'],[-45,750,4.5,1.75,'globe'],
  [-39,748.5,5.25,1.2,'column'],[-35.5,743.7,4.8,1.8,'spire'],[-30,742,5.2,1.73,'tiers'],
  [-94,773,4.4,1.44,'urn'],[-87,773,3.8,1.6,'globe'],[-82,773,3.8,1.25,'spire'],[-75,775,4.2,1.39,'column'],
  [-68,776,4.2,1.25,'urn'],[-62,778,4.3,1.66,'globe'],[-56,777,6.2,1.7,'tiers'],[-94,782,5.6,1.4,'cone'],
  [-86,783,4.6,1.6,'urn'],[-77,786,4.8,1.68,'spire'],[-88,791,5,2,'globe'],[-79,792,4,1.4,'column']
];
export const clippedCrown=(x,z)=>x> -102&&x< -25&&z>709&&z<798&&crowns.some(c=>c[0]===x&&c[1]===z);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

function terraces(batch,ground){
  // Cast short rays up the slope. Each of the seven bench edges follows
  // a contour, so it meets the survey at both the steep and shallow ends.
  const rays=[[-97,752,-99,791],[-82,751,-79,795],[-67,746,-53,797],
    [-54,738,-37,772],[-42,730,-29,754],[-32,722,-18,735]];
  const sections=[];
  for(let i=1;i<rays.length;i++)for(let j=0;j<10;j++){
    const [x,z,u,v]=mix(rays[i-1],rays[i],j/10);
    const at=level=>{
      let low=0,high=1;
      for(let k=0;k<12;k++){
        const t=(low+high)/2;
        if(ground(x+(u-x)*t,z+(v-z)*t)<level)low=t;else high=t;
      }
      return [x+(u-x)*low,level,z+(v-z)*low];
    };
    sections.push(at);
  }
  for(let step=0;step<7;step++){
    const top=34.65+1.65*step;
    let prior;
    for(const section of sections){
      const a=section(top-.82),b=section(top+.1);
      const row=[a,[a[0],top,a[2]],b];
      if(prior){
        batch.quad(prior[0],row[0],row[1],prior[1],'#678041');
        batch.quad(prior[1],row[1],row[2],prior[2],step%2?'#a8b95f':'#97ad59');
      }
      prior=row;
    }
  }
  // Stair between the lower terrace and the long cross walk.
  for(let i=0;i<36;i++){
    const z=758+.46*i,x=-95.1-.118*i,y=ground(x,z+.46)+.86;
    beam(batch,[x-1.12,z],[x+1.12,z],y-1.55,y,.49,marble);
    for(const side of [-1,1]){
      const k=x+side*1.22;
      beam(batch,[k-.15,z],[k+.15,z],y-1.4,y+.24,.57,granite);
    }
  }
  for(const [a,b] of [[[-127,768],[-98.5,774]],[[-98.5,774],[-64,780]],[[-55,784],[-31.4,750]]]){
    let prior=a;
    for(let i=1;i<=18;i++){
      const p=mix(a,b,i/18),y=ground(...p)+1.18;
      beam(batch,prior,p,y-2,y,.62,granite);
      beam(batch,prior,p,y,y+.16,.78,marble);prior=p;
    }
  }
}

function balustrade(batch,lake){
  const shore=lake.poly.filter(([x,z])=>-101<x&&x<-26&&z>709&&z<750);
  for(const [i,p] of shore.entries()){
    const [x,z]=p;
    turn(batch,x,32,z,[[0,.51],[2.12,.51],[2.14,.62],[2.3,.62],[2.31,0]],marble,4);
    if(!i)continue;
    const a=shore[i-1];
    beam(batch,a,p,30.7,33.16,.67,granite);
    beam(batch,a,p,33.16,33.32,.78,marble);
    beam(batch,a,p,33.96,34.12,.52,marble);
    for(let j=1;j<7;j++){
      const [u,v]=mix(a,p,j/7);
      turn(batch,u,33.3,v,[[0,.15],[.19,.17],[.44,.08],[.66,.14]],marble,6);
    }
  }
}

function topiary(scene,ground,lake){
  const batch=new Batch(),hues=['#44652f','#355737','#486834','#274c36','#5c792d'];
  terraces(batch,ground);balustrade(batch,lake);
  for(const [i,[x,z,h,r,kind]] of crowns.entries()){
    const y=ground(x,z);
    turn(batch,x,y,z,[[-.6,.21],[h*.35,.16]],'#604c30',7);
    turn(batch,x,y,z,cuts[kind].map(([u,v])=>[u*h,v*r]),hues[i%hues.length],16,.075);
    // The evergreens stand in circular beds set into a sloping lawn.
    const edge=t=>{const a=t*Math.PI/8,u=x+Math.cos(a)*r*1.1,v=z+Math.sin(a)*r*1.1;return [u,ground(u,v)+.048,v];};
    for(let i=0;i<16;i++)batch.tri(edge(i),[x,y+.045,z],edge(i+1),'#71603b');
  }
  const mesh=batch.mesh(scene);mesh.name='Hunnewell · Italian garden';
}

function tupeloShore(scene,ground){
  const shore=new Batch(),rand=seeded(710);
  // Low weathered stones, clear of the walking line and its lake view.
  for(const [x,z,r] of [[-24,439,.86],[-24.8,438.5,.43],[-26,437.8,.56],[-22,441.6,.37],
    [-15.4,443.8,.55],[-12.4,440,.68],[-12.1,438,.29],[-12.5,436,.87],[-14.8,431.2,.47],[-31,434,.65]]){
    const y=ground(x,z);
    turn(shore,x,y,z,[[-.34,r*.7],[.02,r],[.25*r,r*.92],[.49*r,r*.53],[.53*r,0]],
      rand()<.5?'#99968a':'#817c69',9,.36,.76);
  }
  const mesh=shore.mesh(scene);mesh.name='Tupelo Point · shore stones';
}

function vernalPool(scene){
  // This is a shallow seasonal depression on the 3DEP grid, not a
  // permanent swimming pond. The terrain clips the water at its edge.
  const pool=new Batch(),level=35.24;
  for(const triangle of triangles(poolRim))pool.tri(...triangle.map(([x,z])=>[x,level,z]),'#699592');
  // Small, broken streaks of reflected sky run across the still water.
  const random=seeded(918);
  for(let i=0;i<68;i++){
    const x=358+random()*6,z=-184+random()*18;
    if(z< -178&&x<360)continue;
    const l=.1+random()*.56,y=level+.006;
    pool.quad([x-l,y,z],[x,y,z-.04],[x+l,y,z],[x,y,z+.032],i%3?'#7dab9f':'#a0bfaf');
  }
  const mesh=pool.mesh(scene);mesh.name='Ephemeral Pool · spring';
  mesh.geometry.userData.campusBatch=false;
  return season=>{mesh.visible=season==='spring';};
}

export function addLandscapes(scene,ground,lake){
  topiary(scene,ground,lake);
  tupeloShore(scene,ground);
  return vernalPool(scene);
}
