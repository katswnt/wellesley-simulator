import {Batch,foot} from './landscape-kit.js';
import {wildlifeSites} from './wildlife-sites.js';

// Small true things at recorded places: trees the beavers have cut by the lake,
// bird houses on posts, and the Botanic Gardens' named benches. The positions are
// the field layers' own. The shapes are generic: no layer row says what one looks like.

const TAU=Math.PI*2;
// A stable number in [0,1) for a place, so a site looks the same on every visit.
const chance=(x,z,salt=0)=>{const v=Math.sin(x*12.9898+z*78.233+salt*37.719)*43758.5453;return v-Math.floor(v);};

// A shape turned on a vertical axis: rings are [height, radius, colour of the band above].
function lathe(batch,x,y,z,rings,sides=6,turn=0){
  const at=([h,r],k)=>{const t=turn+k*TAU/sides;return [x+Math.cos(t)*r,y+h,z+Math.sin(t)*r];};
  for(let i=0;i<rings.length-1;i++)for(let k=0;k<sides;k++){
    if(rings[i+1][1]<.002)batch.tri(at(rings[i],k),at(rings[i],k+1),[x,y+rings[i+1][0],z],rings[i][2]);
    else batch.quad(at(rings[i],k),at(rings[i],k+1),at(rings[i+1],k+1),at(rings[i+1],k),rings[i][2]);
  }
}
// A box with its base centre at (x,y,z), turned by angle about the vertical.
function box(batch,x,y,z,length,height,depth,angle,tint,top=tint){
  const c=Math.cos(angle),s=Math.sin(angle);
  const corner=(u,v,h)=>[x+c*u*length/2+s*v*depth/2,y+h,z-s*u*length/2+c*v*depth/2];
  const low=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>corner(u,v,0)),high=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>corner(u,v,height));
  for(let k=0;k<4;k++)batch.quad(low[k],low[(k+1)%4],high[(k+1)%4],high[k],tint);
  batch.quad(high[0],high[1],high[2],high[3],top);
}
// A log lying along a heading, from its butt to a gnawed point.
function log(batch,x,y,z,length,radius,angle,bark,wood,pointed=true){
  const c=Math.sin(angle),s=Math.cos(angle),sides=5;
  const ring=(along,r)=>Array.from({length:sides},(_,k)=>{
    const t=k*TAU/sides,u=Math.cos(t)*r;
    return [x+c*along+s*u,y+radius+Math.sin(t)*r,z+s*along-c*u];
  });
  const butt=ring(0,radius),far=ring(pointed?length-radius*2.2:length,radius*.8),tip=[x+c*length,y+radius,z+s*length];
  for(let k=0;k<sides;k++){
    const n=(k+1)%sides;
    batch.quad(butt[k],butt[n],far[n],far[k],bark);
    batch.tri([x,y+radius,z],butt[k],butt[n],wood);
    if(pointed)batch.tri(far[k],far[n],tip,wood);else batch.tri([x+c*length,y+radius,z+s*length],far[k],far[n],wood);
  }
}

const bark='#5b5045',wood='#c9a877',chips='#d6bd8f';
function stump(batch,x,y,z,seed){
  const r=.06+seed*.09,h=.22+chance(x,z,2)*.2;
  // Beavers cut a trunk to a point, like a sharpened pencil.
  lathe(batch,x,y-.05,z,[[0,r*1.15,bark],[h,r,wood],[h+r*1.5,0]],6,seed*TAU);
  for(let i=0;i<3;i++){
    const t=seed*TAU+i*2.1,d=r+.1+i*.05,cx=x+Math.cos(t)*d,cz=z+Math.sin(t)*d;
    batch.tri([cx-.04,y+.02,cz],[cx+.04,y+.02,cz+.02],[cx,y+.02,cz-.05],chips);
  }
}
// A tree still standing, bitten part of the way through near its foot. Where the tree
// survey has a trunk at the spot the bite goes round that trunk; elsewhere it is a sapling.
function gnawedTree(batch,x,y,z,seed,trunk){
  if(trunk){
    const r=trunk.radius;
    lathe(batch,trunk.x,y,trunk.z,[[.24,r*1.02,wood],[.34,r*1.05,wood],[.52,r*1.05,wood],[.62,r*1.01,wood]],8,seed*TAU);
    for(let i=0;i<4;i++){
      const t=seed*TAU+i*1.7,d=r+.12+i*.04,cx=trunk.x+Math.cos(t)*d,cz=trunk.z+Math.sin(t)*d;
      batch.tri([cx-.05,y+.03,cz],[cx+.05,y+.03,cz+.03],[cx,y+.03,cz-.06],chips);
    }
    return;
  }
  const r=.05+seed*.04;
  const top=1.7+seed*.8;
  lathe(batch,x,y-.05,z,[[0,r*1.2,bark],[.3,r,wood],[.43,r*.45,wood],[.56,r,bark],[top,r*.4,bark],[top+.3,0]],6,seed*TAU);
  // A few bare twigs, so that it reads as a young tree and not a stake.
  for(let i=0;i<4;i++){
    const t=seed*TAU+i*2.1,h=y+top*(.55+i*.12),reach=.55-i*.08,c=Math.cos(t),w=Math.sin(t);
    batch.tri([x,h,z],[x,h+.07,z],[x+c*reach,h+reach*.9,z+w*reach],bark);
    batch.tri([x+c*reach*.5,h+reach*.45,z+w*reach*.5],[x+c*reach*.5,h+reach*.45+.04,z+w*reach*.5],[x+c*reach*.5-w*reach*.4,h+reach*.85,z+w*reach*.5+c*reach*.4],bark);
  }
}
function birdHouse(batch,x,y,z,angle){
  const post='#7b6b56',board='#a08a6c',roof='#5a4a3b',c=Math.cos(angle),s=Math.sin(angle);
  box(batch,x,y-.05,z,.07,1.62,.07,angle,post);
  box(batch,x,y+1.5,z,.15,.24,.15,angle,board,roof);
  // A lean-to roof and the round door, facing the way the box does.
  const at=(u,v,h)=>[x+c*u+s*v,y+h,z-s*u+c*v];
  batch.quad(at(-.1,-.1,1.8),at(.1,-.1,1.8),at(.1,.13,1.72),at(-.1,.13,1.72),roof);
  batch.quad(at(-.02,.078,1.63),at(.02,.078,1.63),at(.02,.078,1.67),at(-.02,.078,1.67),'#1d1815');
}
const seats={
  // A plain slatted garden bench in cedar.
  bench(batch,x,y,z,angle){
    const cedar='#a27c55',dark='#7c5d40',c=Math.cos(angle),s=Math.sin(angle);
    const at=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
    for(const u of [-.62,.62])for(const v of [-.17,.17]){const [px,pz]=at(u,v);box(batch,px,y-.04,pz,.07,.46,.07,angle,dark);}
    for(const v of [-.15,0,.15]){const [px,pz]=at(0,v);box(batch,px,y+.42,pz,1.5,.04,.12,angle,cedar);}
    for(const h of [.6,.76]){const [px,pz]=at(0,-.22);box(batch,px,y+h,pz,1.5,.11,.04,angle,cedar);}
    for(const u of [-.62,.62]){const [px,pz]=at(u,-.22);box(batch,px,y+.42,pz,.06,.48,.05,angle,dark);}
  },
  // A granite slab on two blocks.
  'stone-bench'(batch,x,y,z,angle){
    const c=Math.cos(angle),s=Math.sin(angle);
    for(const u of [-.55,.55])box(batch,x+c*u,y-.05,z-s*u,.2,.43,.36,angle,'#a8a59d');
    box(batch,x,y+.38,z,1.6,.11,.44,angle,'#b9b6ae','#c4c1b9');
  },
  // A rough natural stone, low enough to sit on.
  'stone-seat'(batch,x,y,z,angle){
    lathe(batch,x,y-.08,z,[[0,.46,'#93908a'],[.3,.42,'#a09d96'],[.5,.3,'#aba8a0'],[.52,0]],5,angle);
  },
  'log-seat'(batch,x,y,z,angle){
    // It lies along the walk, not across it.
    const along=angle+Math.PI/2;
    log(batch,x-Math.sin(along)*.85,y-.04,z-Math.cos(along)*.85,1.7,.21,along,'#6d5e4e','#bfa57e',false);
  }
};

export function addWildlifeSites(scene,env,habitat){
  const {ground,water,blocked}=env,placed={beaver:[],birdHouses:[],benches:[]};
  const land=(x,z,clear)=>habitat.inBounds(x,z)&&!water.waterBody(x,z)&&!blocked(x,z,clear)&&!habitat.nearPath(x,z,clear);
  // The nearest free ground to a recorded point: a point can fall in the modelled water or
  // a wall, because it is rounded to a metre and the map's own edges are not exact.
  function settle(x,z,clear,reach,taken=[],gap=0){
    for(let i=0;i<260;i++){
      const r=.45*Math.sqrt(i),t=i*2.399963,px=x+Math.cos(t)*r,pz=z+Math.sin(t)*r;
      if(r>reach)return null;
      if(land(px,pz,clear)&&taken.every(p=>Math.hypot(p.x-px,p.z-pz)>=gap))return {x:px,z:pz};
    }
    return null;
  }
  const works=new Batch();
  for(const site of wildlifeSites.beaver){
    // Several cut trees share one rounded reading, so they stand a stride apart around it.
    const spot=settle(site.x,site.z,.25,9,placed.beaver,.7);
    if(!spot)continue;
    const {x,z}=spot,y=ground(x,z),seed=chance(site.x,site.z,placed.beaver.length);
    placed.beaver.push({...spot,kind:site.kind});
    if(site.kind==='gnawed-tree'){
      const trunk=habitat.nearestTrunk(site.x,site.z,5);
      gnawedTree(works,x,trunk?ground(trunk.x,trunk.z):y,z,seed,trunk);
    }
    else{
      stump(works,x,y,z,seed);
      if(site.kind==='felled-tree'){
        // The trunk lies where it fell, more or less towards the water.
        const shore=water.shoreAt(x,z),lean=seed*1.2-.6;
        let angle=seed*TAU;
        if(Number.isFinite(shore.distance))for(let k=0;k<16;k++){
          const t=k*TAU/16;
          if(water.waterBody(x+Math.sin(t)*(shore.distance+1.5),z+Math.cos(t)*(shore.distance+1.5))){angle=t+lean;break;}
        }
        const r=.07+seed*.06,ox=x+Math.sin(angle)*(r+.25),oz=z+Math.cos(angle)*(r+.25);
        log(works,ox,Math.max(ground(ox,oz),ground(ox+Math.sin(angle)*2,oz+Math.cos(angle)*2))-.02,oz,3.2+seed*2.2,r,angle,bark,wood);
      }
    }
  }
  const beaverMesh=works.mesh(scene);
  if(beaverMesh)beaverMesh.name='Beaver-cut trees by Lake Waban';

  const fittings=new Batch();
  for(const site of wildlifeSites.birdHouses){
    const spot=settle(site.x,site.z,.6,9);
    if(!spot)continue;
    placed.birdHouses.push(spot);
    birdHouse(fittings,spot.x,ground(spot.x,spot.z),spot.z,chance(site.x,site.z)*TAU);
  }
  for(const site of wildlifeSites.benches){
    const spot=settle(site.x,site.z,.9,7,placed.benches,1.9);
    if(!spot||!seats[site.kind])continue;
    // A seat faces the nearest walk, or downhill where there is none.
    let angle=null,best=12;
    for(const s of env.paths??[]){
      const q=foot(spot.x,spot.z,s.a,s.b),d=Math.hypot(q[0]-spot.x,q[1]-spot.z);
      if(d<best){best=d;angle=Math.atan2(q[0]-spot.x,q[1]-spot.z);}
    }
    if(angle===null)angle=Math.atan2(ground(spot.x-1,spot.z)-ground(spot.x+1,spot.z),ground(spot.x,spot.z-1)-ground(spot.x,spot.z+1));
    placed.benches.push({...spot,kind:site.kind,name:site.name});
    seats[site.kind](fittings,spot.x,ground(spot.x,spot.z),spot.z,angle);
  }
  const fittingsMesh=fittings.mesh(scene);
  if(fittingsMesh)fittingsMesh.name='Recorded bird houses and garden benches';
  return {placed,meshes:[beaverMesh,fittingsMesh].filter(Boolean)};
}
