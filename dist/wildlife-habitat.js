import {Grid,contains,extent,foot,seeded} from './landscape-kit.js';
import {valleyMeadows} from './alumnae-valley.js';
import {wildlifeSites} from './wildlife-sites.js';

// Where each animal lives. Nothing here is a sighting: the places are chosen
// from the map by habit (geese on open lawn by the lake, a heron on a shore
// with no path near it) and are the same on every visit.

// The one placement that is remembered rather than chosen by habit: geese always stood on
// the footway across Severance Green, between Severance Hall, the Jewett Arts Center (the
// art library) and Clapp Library (the owner, 11 December 2026). The two points are vertices
// of that mapped footway; the gaggle stands a little past the middle, with a pair on the paving.
export const severanceGreenGeese=Object.freeze({name:'Severance Green',path:Object.freeze([[-166.1,23.4],[-133.1,37.9]]),along:.55,count:7,radius:9});

// Every mapped way as loose segments, for tests and tools without the built grounds.
export function pathSegments(geo){
  return geo.paths.flatMap(p=>p.points.slice(1).map((b,i)=>({a:p.points[i],b,width:p.width||2.3})));
}

export function wildlifeHabitat({geo,ground,water,blocked,paths=pathSegments(geo)}){
  const [west,north,east,south]=geo.bounds,inset=24;
  const inBounds=(x,z)=>x>west+inset&&x<east-inset&&z>north+inset&&z<south-inset;
  const ways=new Grid(24),busy=new Set(),cell=(x,z)=>Math.floor(x/16)+','+Math.floor(z/16);
  for(const s of paths){
    const reach=s.width/2+5,[l,t,r,b]=extent([s.a,s.b]);
    ways.add(s,[l-reach,t-reach,r+reach,b+reach]);
    const length=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]),steps=Math.ceil(length/8);
    for(let i=0;i<=steps;i++)busy.add(cell(s.a[0]+(s.b[0]-s.a[0])*i/steps,s.a[1]+(s.b[1]-s.a[1])*i/steps));
  }
  // margin up to 5 m from the edge of the paving.
  const nearPath=(x,z,margin=1)=>ways.at(x,z).some(s=>{
    const q=foot(x,z,s.a,s.b);return Math.hypot(q[0]-x,q[1]-z)<s.width/2+margin;
  });
  // No path within about 40 m, and no building within 60 m.
  const lots=geo.buildings.map(b=>extent(b.poly));
  function quiet(x,z){
    const cx=Math.floor(x/16),cz=Math.floor(z/16);
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(busy.has((cx+i)+','+(cz+j)))return false;
    return !lots.some(([l,t,r,b])=>x>l-60&&x<r+60&&z>t-60&&z<b+60);
  }
  // Trunks as the grounds plant them: a tree the grounds move or drop is left out.
  const trunks=new Grid(16),stems=[];
  for(const [x,z,height,major,,,base] of geo.trees){
    if(blocked(x,z,.55)||water.waterBody(x,z)||nearPath(x,z,.3))continue;
    const stem={x,z,radius:Math.max(.10,Math.min(.84,.018*height+major*.016)),height,base};
    stems.push(stem);trunks.add(stem,[x-16,z-16,x+16,z+16]);
  }
  // Trunks within a radius of up to 16 m.
  function cover(x,z,radius=12){
    let n=0;
    for(const t of trunks.at(x,z))if((t.x-x)**2+(t.z-z)**2<radius*radius)n++;
    return n;
  }
  function nearestTrunk(x,z,radius=16){
    let best=null,d2=radius*radius;
    for(const t of trunks.at(x,z)){const d=(t.x-x)**2+(t.z-z)**2;if(d<d2){d2=d;best=t;}}
    return best;
  }
  const wooded=(x,z)=>geo.woods.some(w=>contains(w.poly,x,z));
  const onCampus=(x,z)=>inBounds(x,z)&&contains(geo.campus,x,z);
  // `blocked` leaves the Whitin House clearing open while the house is not shown. An animal
  // placed there would stand indoors when the historical view puts the house back, so every
  // mapped outline is kept clear whether or not it is drawn.
  const roofs=new Grid(36);
  for(const b of geo.buildings)roofs.add(b,extent(b.poly));
  const underRoof=(x,z)=>roofs.at(x,z).some(b=>contains(b.poly,x,z)&&!(b.holes||[]).some(h=>contains(h,x,z)));
  // Open grass: off the paving, out of the water and the buildings, clear of trunks, not steep.
  function lawn(x,z,clear=1.2){
    if(!onCampus(x,z)||water.waterBody(x,z)||blocked(x,z,clear)||underRoof(x,z)||nearPath(x,z,clear))return false;
    if(water.shoreAt(x,z).distance<1.5)return false;
    for(const t of trunks.at(x,z))if((t.x-x)**2+(t.z-z)**2<(t.radius+clear)**2)return false;
    return Math.abs(ground(x+1.5,z)-ground(x-1.5,z))<.75&&Math.abs(ground(x,z+1.5)-ground(x,z-1.5))<.75;
  }
  // Water deep and wide enough to float a bird, clear of the bank, docks and bridges.
  const afloat=(x,z,off=2.5)=>inBounds(x,z)&&Boolean(water.waterBody(x,z))&&water.shoreAt(x,z).distance>=off&&
    water.deckAt?.(x,z,1.5)==null&&!blocked(x,z,1);
  // Metres to the nearest building's bounding box, out to 40 m; further is Infinity.
  const walls=new Grid(32);
  for(const box of lots)walls.add(box,[box[0]-40,box[1]-40,box[2]+40,box[3]+40]);
  function wallGap(x,z){
    let best=Infinity;
    for(const [l,t,r,b] of walls.at(x,z))best=Math.min(best,Math.hypot(Math.max(l-x,0,x-r),Math.max(t-z,0,z-b)));
    return best;
  }
  // A line a bird can fly or an animal run along: no roof and no wall on it.
  function clearLine(ax,az,bx,bz){
    const steps=Math.ceil(Math.hypot(bx-ax,bz-az)/1.5);
    for(let i=1;i<=steps;i++){
      const x=ax+(bx-ax)*i/steps,z=az+(bz-az)*i/steps;
      if(underRoof(x,z)||blocked(x,z,.3))return false;
    }
    return true;
  }
  return {inBounds,onCampus,nearPath,quiet,cover,nearestTrunk,wooded,lawn,afloat,wallGap,clearLine,underRoof,stems,ground,water};
}

// Points a few metres apart along a shoreline, each with the unit direction out over the water.
function shoreline(body,habitat,spacing=7){
  const out=[],poly=body.poly;
  let carry=0;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j],b=poly[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    if(!length)continue;
    for(let d=carry;d<length;d+=spacing){
      const x=a[0]+dx*d/length,z=a[1]+dz*d/length;
      let nx=-dz/length,nz=dx/length;
      if(!habitat.water.waterBody(x+nx*3,z+nz*3)){nx=-nx;nz=-nz;}
      if(habitat.water.waterBody(x+nx*3,z+nz*3)&&!habitat.water.waterBody(x-nx*3,z-nz*3)&&habitat.inBounds(x,z))out.push({x,z,nx,nz});
    }
    carry=(carry+spacing-length%spacing)%spacing;
  }
  return out;
}
function shuffled(list,random){
  const a=list.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}

export function placeWildlife(env){
  const habitat=env.habitat??wildlifeHabitat(env),{geo,blocked}=env,{ground}=habitat;
  const random=seeded(env.seed??7919),groups=[],byKind=new Map();
  const ofKind=kind=>byKind.get(kind)??[];
  const far=(kind,x,z,gap)=>ofKind(kind).every(g=>(g.x-x)**2+(g.z-z)**2>gap*gap);
  function group(kind,x,z,members,extra={}){
    const g={kind,x,z,members,...extra};groups.push(g);
    if(!byKind.has(kind))byKind.set(kind,[]);
    byKind.get(kind).push(g);return g;
  }
  // Members stand around the middle of their group wherever the test allows.
  function scatter(x,z,count,radius,test,minimum=.8,roll=random){
    const spots=[];
    for(let tries=0;spots.length<count&&tries<count*14;tries++){
      const a=roll()*Math.PI*2,r=Math.sqrt(roll())*radius,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
      if(test(px,pz)&&spots.every(s=>Math.hypot(s.x-px,s.z-pz)>minimum))spots.push({x:px,z:pz,turn:roll()*Math.PI*2});
    }
    return spots;
  }
  const lake=geo.water.find(w=>w.name==='Lake Waban')??geo.water[0];
  // Most visitors keep to the ground north of the lake, so the first of every kind settles there.
  const heart=geo.landmarks?.find(l=>l.id==='lake-waban')??{x:-209,z:180};
  const core=(x,z)=>x>-680&&x<680&&z>-400&&z<540;
  const nearFirst=list=>shuffled(list,random).map(p=>[Math.floor(Math.hypot(p.x-heart.x,p.z-heart.z)/260),p]).sort((a,b)=>a[0]-b[0]).map(e=>e[1]);
  const lakeShore=lake?nearFirst(shoreline(lake,habitat)):[];
  // The campus side of the lake: land a few metres behind the shore is College ground.
  const campusShore=lakeShore.filter(p=>habitat.onCampus(p.x-p.nx*12,p.z-p.nz*12));
  // The furthest point straight out from a shore point that still floats a bird.
  function offshore(p,reach,off=3){
    let best=null;
    for(let d=6;d<=reach;d+=4){
      const x=p.x+p.nx*d,z=p.z+p.nz*d;
      if(!habitat.afloat(x,z,Math.min(off,d*.5)))break;
      best={x,z};
    }
    return best;
  }

  // Canada geese graze open lawn within a short walk of the lake.
  for(const p of campusShore){
    if(ofKind('goose').length>=12)break;
    for(const back of [16,26,38]){
      const x=p.x-p.nx*back,z=p.z-p.nz*back;
      if(!far('goose',x,z,70)||!habitat.lawn(x,z,2)||habitat.cover(x,z,10)>1)continue;
      // The walk down to the water has to be open as well.
      if([.25,.5,.75].some(t=>blocked(x+(p.x-x)*t,z+(p.z-z)*t,1)))continue;
      const refuge=offshore(p,90),near=offshore(p,26);
      if(!refuge||!near)continue;
      const members=scatter(x,z,4+Math.floor(random()*4),6,(u,v)=>habitat.lawn(u,v,1),1.4);
      if(members.length>=3)group('goose',x,z,members,{shore:[p.x,p.z],wade:[near.x,near.z],refuge:[refuge.x,refuge.z]});
      break;
    }
  }
  // Mute swans keep to the lake, a stone's throw off the campus shore.
  for(const p of campusShore){
    if(ofKind('swan').length>=3)break;
    const spot=offshore(p,34+random()*30,10);
    if(!spot||Math.hypot(spot.x-p.x,spot.z-p.z)<26||!far('swan',spot.x,spot.z,260)||!far('goose',p.x,p.z,60))continue;
    const members=scatter(spot.x,spot.z,2,5,(u,v)=>habitat.afloat(u,v,10),2.5);
    if(members.length===2)group('swan',spot.x,spot.z,members,{range:16});
  }
  // Mallards dabble close under the bank of the lake and the larger ponds.
  for(const body of geo.water){
    const shore=body===lake?campusShore:shuffled(shoreline(body,habitat),random).filter(p=>habitat.onCampus(p.x-p.nx*8,p.z-p.nz*8));
    const limit=body===lake?12:2;
    let placed=0;
    for(const p of shore){
      if(placed>=limit)break;
      const spot=offshore(p,9+random()*9,2.5);
      if(!spot||!far('mallard',spot.x,spot.z,body===lake?80:40)||!far('swan',spot.x,spot.z,45))continue;
      const members=scatter(spot.x,spot.z,2+Math.floor(random()*4),3.5,(u,v)=>habitat.afloat(u,v,2),1);
      if(members.length<2)continue;
      members.forEach((m,i)=>{m.variant=i%2;});
      const refuge=offshore(p,70,2.5)??spot;
      group('mallard',spot.x,spot.z,members,{range:8,refuge:[refuge.x,refuge.z]});placed++;
    }
  }
  // A great blue heron fishes where no path comes near. It keeps three shores and moves between them.
  const perches=[];
  for(const p of lakeShore){
    if(perches.length>=3)break;
    const x=p.x+p.nx*1.6,z=p.z+p.nz*1.6;
    if(!habitat.quiet(p.x,p.z)||!habitat.afloat(x,z,.8)||perches.some(q=>Math.hypot(q.x-x,q.z-z)<170))continue;
    perches.push({x,z,turn:Math.atan2(p.nx,p.nz)});
  }
  if(perches.length>=2)group('heron',perches[0].x,perches[0].z,[{...perches[0]}],{perches});

  // Gray squirrels forage a few strides from a trunk big enough to climb.
  const climbable=shuffled(habitat.stems,random);
  // Every lawn with trees has a few: one squirrel to a tree about every 17 m, a few of them in
  // pairs. About a third keep to their drey in winter, so fewer are about then.
  let squirrels=0;
  for(const tree of [...climbable.filter(t=>core(t.x,t.z)),...climbable.filter(t=>!core(t.x,t.z))]){
    if(squirrels>=460||(squirrels>=380&&core(tree.x,tree.z)))continue;
    if(tree.height<9||tree.base<2.2||!habitat.onCampus(tree.x,tree.z)||!far('squirrel',tree.x,tree.z,17))continue;
    const spots=scatter(tree.x,tree.z,random()<.3?2:1,6.5,(u,v)=>Math.hypot(u-tree.x,v-tree.z)>2.2&&habitat.lawn(u,v,.8),1.5);
    if(!spots.length)continue;
    group('squirrel',spots[0].x,spots[0].z,spots,{tree,...(squirrels%3===2?{seasons:['spring','summer','autumn']}:{})});
    squirrels++;
  }
  // Robins and cottontails use the lawns: robins the open middle, rabbits the edge by cover.
  const [west,north,east,south]=geo.bounds;
  for(let i=0;i<9000;i++){
    // Two tries in three fall on the central campus.
    const wide=i%3===2,x=wide?west+random()*(east-west):-680+random()*1360,z=wide?north+random()*(south-north):-400+random()*940;
    const pick=random();
    if(!habitat.lawn(x,z,2.5)||habitat.wooded(x,z))continue;
    const shade=habitat.cover(x,z,14);
    if(shade<=3&&far('robin',x,z,24)&&ofKind('robin').length<220){
      const members=scatter(x,z,1+Math.floor(pick*3),4,(u,v)=>habitat.lawn(u,v,1),1.2);
      if(members.length)group('robin',x,z,members);
    }
    if(shade>=3&&shade<=12&&far('cottontail',x,z,40)&&!habitat.nearPath(x,z,5)&&ofKind('cottontail').length<48){
      const members=scatter(x,z,pick<.3?2:1,3,(u,v)=>habitat.lawn(u,v,1),1.5);
      const hide=habitat.nearestTrunk(x,z,16);
      if(members.length&&hide)group('cottontail',x,z,members,{cover:[hide.x,hide.z]});
    }
  }
  // Sample openings near quiet cover. A separate sequence keeps shoreline
  // changes that affect waterfowl from changing the turkey search.
  const turkeyRandom=seeded((env.seed??7919)^0x7475726b);
  let turkeyGroups=0;
  for(const tree of shuffled(habitat.stems,turkeyRandom)){
    if(turkeyGroups>=2)break;
    if(!habitat.onCampus(tree.x,tree.z)||!habitat.quiet(tree.x,tree.z)||!far('turkey',tree.x,tree.z,405))continue;
    for(let i=0;i<4;i++){
      const bearing=turkeyRandom()*Math.PI*2,r=4+turkeyRandom()*11;
      const x=tree.x+Math.cos(bearing)*r,z=tree.z+Math.sin(bearing)*r;
      if(!habitat.lawn(x,z,2.5)||!habitat.quiet(x,z)||!far('turkey',x,z,420))continue;
      const shade=habitat.cover(x,z,16);
      if(shade<5||shade>16)continue;
      const members=scatter(x,z,3+Math.floor(turkeyRandom()*2),5,(u,v)=>habitat.lawn(u,v,1),1.6,turkeyRandom);
      const hide=habitat.nearestTrunk(x,z,16);
      if(members.length<3||!hide)continue;
      group('turkey',x,z,members,{cover:[hide.x,hide.z]});
      turkeyGroups++;
      break;
    }
  }
  // A red-tailed hawk turns over each of the two most open greens.
  const openGreens=geo.greens.filter(g=>g.kind==='park'&&g.name).map(g=>{
    const [l,t,r,b]=extent(g.poly),x=(l+r)/2,z=(t+b)/2;
    let trees=0;
    for(const s of habitat.stems)if(contains(g.poly,s.x,s.z))trees++;
    return {x,z,density:trees/((r-l)*(b-t)),size:(r-l)*(b-t)};
  }).filter(g=>g.size>9000&&habitat.inBounds(g.x,g.z)).sort((a,b)=>a.density-b.density).slice(0,2);
  openGreens.forEach((g,i)=>group('hawk',g.x,g.z,[{x:g.x,z:g.z,turn:i*2.4}],{radius:46+i*12,height:ground(g.x,g.z)+78+i*14}));

  // Frogs call from the still, shallow margins of the ponds; they are heard, not drawn.
  for(const body of geo.water){
    if(body===lake)continue;
    const p=shoreline(body,habitat,5).find(q=>habitat.onCampus(q.x-q.nx*6,q.z-q.nz*6));
    if(p)group('frog',p.x+p.nx*1.5,p.z+p.nz*1.5,[]);
  }
  // Fireflies rise over the valley meadows, the named meadow and the grass where trees begin.
  const fireflies=[],meadows=[...valleyMeadows,...geo.greens.filter(g=>/meadow/i.test(g.name))];
  function glow(x,z,chance){
    if(random()>chance||!habitat.lawn(x,z,.5))return;
    fireflies.push(x,ground(x,z)+.35+random()*random()*2.6,z);
  }
  for(const meadow of meadows){
    const [l,t,r,b]=extent(meadow.poly);
    for(let n=Math.round((r-l)*(b-t)/55);n>0;n--){
      const x=l+random()*(r-l),z=t+random()*(b-t);
      if(contains(meadow.poly,x,z))glow(x,z,1);
    }
  }
  for(let i=0;i<30000&&fireflies.length<3600;i++){
    const x=west+random()*(east-west),z=north+random()*(south-north);
    if(!habitat.inBounds(x,z))continue;
    const shade=habitat.cover(x,z,14);
    if(shade>=3&&shade<=9)glow(x,z,.8);
  }
  // The Severance Green gaggle, on its own sequence so the rest of the placement is unchanged.
  // There is no water near, so these geese step aside on the grass instead of making for the lake.
  {
    const site=severanceGreenGeese,greenRandom=seeded((env.seed??7919)^0x67656573);
    const [[ax,az],[bx,bz]]=site.path,length=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/length,uz=(bz-az)/length;
    const x=ax+(bx-ax)*site.along,z=az+(bz-az)*site.along,along=Math.atan2(ux,uz);
    const pair=[[-.9,along+.5],[.9,along+Math.PI-.3]].map(([s,turn])=>({x:x+ux*s,z:z+uz*s,turn,upright:true}))
      .filter(p=>habitat.nearPath(p.x,p.z,-.3)&&habitat.onCampus(p.x,p.z)&&!blocked(p.x,p.z,.4));
    const grazers=scatter(x,z,site.count-pair.length,site.radius,(u,v)=>habitat.lawn(u,v,1)&&pair.every(p=>Math.hypot(p.x-u,p.z-v)>1.4),1.4,greenRandom);
    if(pair.length===2&&grazers.length>=3)group('goose',x,z,[...pair,...grazers],{site:site.name,landlocked:true});
  }
  placeCampusLife({habitat,geo,group,ofKind,scatter,far,seed:env.seed??7919,lake,offshore});
  const share=new Map();
  // A remembered site is shown at every graphics level and does not count against its kind's share.
  for(const g of groups)if(!g.site)share.set(g.kind,(share.get(g.kind)??0)+1);
  const seen=new Map();
  for(const g of groups){
    if(g.site){g.rank=0;continue;}
    // The first of each kind are shown at every graphics level; later ones only at higher levels.
    const n=seen.get(g.kind)??0;seen.set(g.kind,n+1);g.rank=n/share.get(g.kind);
  }
  return {habitat,groups,fireflies};
}

// The lawn birds, chipmunks, deer, beavers and passing geese, on their own sequence so the
// placing of the animals above is unchanged by them. Each is placed by habit, like the rest.
function placeCampusLife({habitat,geo,group,ofKind,scatter,far,seed,lake,offshore}){
  const random=seeded(seed^0x6c696665),count=kind=>ofKind(kind).length;
  const [west,north,east,south]=geo.bounds;
  // Song sparrows by shrubs and walls; crows on open grass; jays and juncos where the trees begin.
  const caps={sparrow:130,junco:110,crow:55,jay:50},gaps={sparrow:26,junco:30,crow:55,jay:45};
  for(let i=0;i<14000;i++){
    const wide=i%4===3,x=wide?west+random()*(east-west):-680+random()*1360,z=wide?north+random()*(south-north):-400+random()*940;
    const pick=random(),shade=habitat.cover(x,z,14),wall=habitat.wallGap(x,z);
    // Juncos come to the foundation shrubs in winter too, so a few of those places are theirs.
    const kind=wall<14&&shade<=6?(pick<.3?'junco':'sparrow'):shade<=3?'crow':shade<=10?(pick<.4?'jay':'junco'):null;
    if(!kind||count(kind)>=caps[kind]||!far(kind,x,z,gaps[kind]))continue;
    if(!habitat.lawn(x,z,1.2)||habitat.wooded(x,z))continue;
    const size={sparrow:2+Math.floor(pick*4),junco:3+Math.floor(pick*4),crow:1+Math.floor(pick*3),jay:1+Math.floor(pick*2)}[kind];
    const members=scatter(x,z,size,kind==='crow'?6:3.5,(u,v)=>habitat.lawn(u,v,.8),kind==='crow'?1.8:.9,random);
    if(members.length)group(kind,x,z,members);
  }
  // Most of what a visitor notices is close to the walk, so along the footpaths of the central
  // campus every 20 m or so a squirrel by a trunk, or a few birds, feeds on the grass 3 to 9 m off it.
  const walks=geo.paths.filter(p=>p.kind==='footway'||p.kind==='path');
  let beside=0;
  for(const way of shuffled(walks,random)){
    const width=way.width||2.3;
    for(let i=1;i<way.points.length&&beside<320;i++){
      const [ax,az]=way.points[i-1],[bx,bz]=way.points[i],length=Math.hypot(bx-ax,bz-az);
      if(!length)continue;
      const ux=(bx-ax)/length,uz=(bz-az)/length;
      for(let d=random()*20;d<length;d+=20){
        const side=random()<.5?1:-1,off=width/2+3+random()*6,x=ax+ux*d-uz*off*side,z=az+uz*d+ux*off*side;
        if(x<-680||x>680||z<-400||z>540||!habitat.lawn(x,z,1))continue;
        const pick=random(),tree=habitat.nearestTrunk(x,z,10),wall=habitat.wallGap(x,z),shade=habitat.cover(x,z,14);
        if(tree&&tree.base>=2.2&&tree.height>=8&&pick<.5){
          if(!far('squirrel',x,z,12))continue;
          group('squirrel',x,z,[{x,z,turn:random()*Math.PI*2}],{tree,beside:true,...(beside%3===2?{seasons:['spring','summer','autumn']}:{})});
        }else{
          const kind=wall<14?(pick<.75?'sparrow':'junco'):shade<=3?(pick<.65?'robin':'crow'):(pick<.7?'junco':'jay');
          if(!far(kind,x,z,14))continue;
          const members=scatter(x,z,kind==='jay'||kind==='crow'?1:1+Math.floor(random()*3),2.5,(u,v)=>habitat.lawn(u,v,.8),.9,random);
          if(!members.length)continue;
          group(kind,x,z,members,{beside:true});
        }
        beside++;
      }
    }
  }
  // Chipmunks at the foot of the woods and of the buildings, each with a hole it dashes for.
  const edges=[];
  for(const w of geo.woods){
    const poly=w.poly;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [ax,az]=poly[j],[bx,bz]=poly[i],length=Math.hypot(bx-ax,bz-az);
      for(let d=random()*20;d<length;d+=20){
        const x=ax+(bx-ax)*d/length,z=az+(bz-az)*d/length;
        let nx=-(bz-az)/length,nz=(bx-ax)/length;
        if(habitat.wooded(x+nx*2,z+nz*2)){nx=-nx;nz=-nz;}
        if(habitat.onCampus(x,z))edges.push({x,z,nx,nz});
      }
    }
  }
  for(const e of shuffled(edges,random)){
    if(count('chipmunk')>=70)break;
    const x=e.x+e.nx*2.5,z=e.z+e.nz*2.5;
    if(!habitat.lawn(x,z,1)||!far('chipmunk',x,z,30))continue;
    const members=scatter(x,z,1,2.5,(u,v)=>habitat.lawn(u,v,.8),1,random);
    if(members.length)group('chipmunk',x,z,members,{hole:[e.x-e.nx*.6,e.z-e.nz*.6]});
  }
  for(let i=0;i<6000&&count('chipmunk')<110;i++){
    const x=-680+random()*1360,z=-400+random()*940;
    if(habitat.wallGap(x,z)>3||habitat.cover(x,z,10)<1||!far('chipmunk',x,z,32)||!habitat.lawn(x,z,1))continue;
    const members=scatter(x,z,1,2,(u,v)=>habitat.lawn(u,v,.8),1,random);
    if(members.length)group('chipmunk',x,z,members,{hole:[x,z]});
  }
  // White-tailed deer on quiet grass at the edge of the trees, a few at most, to slip back into them.
  for(let i=0;i<12000&&count('deer')<6;i++){
    const x=west+random()*(east-west),z=north+random()*(south-north);
    if(!habitat.inBounds(x,z)||habitat.nearPath(x,z,8)||!far('deer',x,z,220)||habitat.wallGap(x,z)<30||!habitat.lawn(x,z,2.5))continue;
    let cover=null;
    for(let k=0;k<8&&!cover;k++){
      const px=x+Math.sin(k*Math.PI/4)*24,pz=z+Math.cos(k*Math.PI/4)*24;
      if(habitat.wooded(px,pz)||habitat.cover(px,pz,14)>=10)cover=[px,pz];
    }
    if(!cover||!habitat.clearLine(x,z,...cover))continue;
    const members=scatter(x,z,1+Math.floor(random()*3),5,(u,v)=>habitat.lawn(u,v,1.5),2.2,random);
    if(members.length)group('deer',x,z,members,{cover});
  }
  // A beaver swims off the north shore where the College's field layer records its gnawing,
  // and a muskrat on each of the smaller ponds.
  if(lake){
    const gnawed=wildlifeSites.beaver;
    const shore=shoreline(lake,habitat,9).filter(p=>gnawed.some(b=>Math.hypot(b.x-p.x,b.z-p.z)<35));
    for(const p of shuffled(shore,random)){
      if(count('beaver')>=2)break;
      const spot=offshore(p,22+random()*14,8);
      if(!spot||!far('beaver',spot.x,spot.z,150))continue;
      // Both offshore searches can stop at the very same point in a cove.
      // Swim back towards shore on the same stretch of verified open water.
      let far2=offshore(p,60,10);
      if(!far2||Math.hypot(far2.x-spot.x,far2.z-spot.z)<16)
        far2=offshore(p,Math.hypot(spot.x-p.x,spot.z-p.z)-16,8);
      if(!far2)continue;
      group('beaver',spot.x,spot.z,[{x:spot.x,z:spot.z,turn:Math.atan2(p.nz,p.nx)}],{beat:[[spot.x,spot.z],[far2.x,far2.z]]});
    }
  }
  for(const body of geo.water){
    if(body===lake||count('muskrat')>=4)continue;
    const p=shuffled(shoreline(body,habitat,6),random).find(q=>habitat.onCampus(q.x-q.nx*6,q.z-q.nz*6)&&offshore(q,10,3));
    if(!p)continue;
    const spot=offshore(p,10,3),out=offshore(p,24,3)??spot;
    group('muskrat',spot.x,spot.z,[{x:spot.x,z:spot.z,turn:0}],{beat:[[spot.x,spot.z],[out.x,out.z]]});
  }
  // A skein of nine geese, kept out of sight between its passes over whoever is walking.
  group('skein',0,0,Array.from({length:9},(_,i)=>({x:0,z:0,turn:0,slot:i})),{roams:true});
}
