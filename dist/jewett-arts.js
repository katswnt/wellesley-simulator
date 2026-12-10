import {addDoorwayLettering} from './doorway-lettering.js';
import * as T from './vendor/three.module.min.js';
import {jewettStair,jewettPosts,jewettPostRadius,jewettStairPoint,jewettCopingHeight} from './jewett-stair-site.js';
import {campusStairHeight} from './campus-stairs.js';
import {jewettDockTop} from './yard-walls.js';
import {Batch,seatedSill,triangles} from './landscape-kit.js';
import {jewettPoint as point,passageTop,passageLeft,passageRight,jewettRecess,jewettDockDoors,jewettRecessBed,jewettRecessBedGround} from './campus-passages.js';
export {jewettPassage,jewettPaving} from './campus-passages.js';

// Paul Rudolph's ground and third-floor drawings, checked against the built
// north music block, raised gallery and screened south (visual arts) wing.
// The 15'-0" structural bay is published. Local roof heights (NAVD88 metres)
// were sampled from the 886,218 classified USGS building returns for the core.
// https://www.paulrudolph.institute/195501-mary-jewett-arts-center
// https://sites.google.com/wellesley.edu/art-dept-exhibitions/exhibitions/a-question-of-imagination-and-taste
// https://www.docomomo-us.org/register/the-mary-cooper-jewett-arts-center
const bay=4.572;

// Retain the Jewett-specific height query used by standalone scene consumers.
export function jewettGround(raw,x,z){
  return x>-140&&x<-60&&z>-44&&z<0?campusStairHeight(raw,x,z):raw(x,z);
}

function grilleMaterial(){
  const cv=document.createElement('canvas');cv.width=160;cv.height=240;
  const c=cv.getContext('2d');c.clearRect(0,0,160,240);
  // Folded porcelain-enamel blades in alternating banks. The narrow gaps are
  // transparent, exposing the independent curtain wall nearly a metre behind.
  for(let j=0;j<8;j++){
    const x=j*20;
    c.fillStyle='#d0d0c4';c.fillRect(x,0,1.55,240);
    for(let i=-1;i<25;i++){
      const y=i*10+(j%2)*5;
      c.fillStyle='#b9b9ad';c.beginPath();c.moveTo(x,y);c.lineTo(x+20,y+1.5);c.lineTo(x+20,y+3);c.lineTo(x,y+1.6);c.fill();
      c.fillStyle='#ebe8d8';c.fillRect(x+1,y,18,.9);
    }
  }
  const map=new T.CanvasTexture(cv);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

function addQuadStairWalls(bricks,trim){
  const xyz=(s,v,y)=>{const [x,z]=jewettStairPoint(s,v);return [x,y,z];};
  const half=jewettStair.width/2;
  // Brick retaining cheeks have a continuous stone coping. The handrail,
  // independently fixed to the inside face, follows the change in level.
  for(const side of [-1,1]){
    const inner=side*half,outer=side*(half+.29),start=-.55,end=12;
    function face(v){
      const quad=[xyz(start,v,44.42),xyz(end,v,44.42),xyz(end,v,jewettCopingHeight(end)),xyz(start,v,jewettCopingHeight(start))];
      bricks.quad(...quad,'#925f51',[[0,0],[3.8,0],[3.8,(jewettCopingHeight(end)-44.42)/3.3],[0,(jewettCopingHeight(start)-44.42)/3.3]]);
    }
    face(inner);face(outer);
    for(const s of [start,end])bricks.quad(xyz(s,inner,44.42),xyz(s,outer,44.42),
      xyz(s,outer,jewettCopingHeight(s)),xyz(s,inner,jewettCopingHeight(s)),'#925f51',[[0,0],[.09,0],[.09,1.2],[0,1.2]]);
    const capInner=inner-side*.035,capOuter=outer+side*.035;
    trim.quad(xyz(start,capInner,jewettCopingHeight(start)),xyz(end,capInner,jewettCopingHeight(end)),
      xyz(end,capOuter,jewettCopingHeight(end)),xyz(start,capOuter,jewettCopingHeight(start)),'#bdbbb1');
    for(const v of [capInner,capOuter])trim.quad(xyz(start,v,jewettCopingHeight(start)),xyz(end,v,jewettCopingHeight(end)),
      xyz(end,v,jewettCopingHeight(end)-.075),xyz(start,v,jewettCopingHeight(start)-.075),'#a8a79f');
    const rail=inner-side*.13;
    const stations=[[.17,48.47],[.55,48.47],[5.12,46.31],[10.12,46.21],[11.84,45.47]];
    for(let i=1;i<stations.length;i++){
      const [s0,y0]=stations[i-1],[s1,y1]=stations[i];
      trim.quad(xyz(s0,rail-.038,y0),xyz(s1,rail-.038,y1),xyz(s1,rail+.038,y1),xyz(s0,rail+.038,y0),'#aeb0a8');
      trim.quad(xyz(s0,rail-side*.038,y0),xyz(s1,rail-side*.038,y1),
        xyz(s1,rail-side*.038,y1-.055),xyz(s0,rail-side*.038,y0-.055),'#787c77');
      trim.quad(xyz(s1,rail,y1-.04),xyz(s1+.075,rail,y1-.04),xyz(s1+.075,inner,y1-.14),xyz(s1,inner,y1-.14),'#747974');
    }
    if(side===1)for(const s of [1.4,5.9]){
      const y=jewettCopingHeight(s)-.26,v=inner-.075;
      trim.quad(xyz(s-.12,v,y-.10),xyz(s+.12,v,y-.10),xyz(s+.12,v,y+.10),xyz(s-.12,v,y+.10),'#c6c4b9');
    }
  }
  // Six short granite bollards, each with chamfered corners and a shallow cap.
  for(const [x,z] of jewettPosts){
    const base=47.625;
    for(let i=0;i<8;i++){
      const at=(j,r,y)=>{const angle=Math.PI*(j+.5)/4;return [x+r*Math.cos(angle),y,z+r*Math.sin(angle)];};
      const a=at(i,jewettPostRadius,base),b=at(i+1,jewettPostRadius,base),c=at(i+1,.139,base+.82),d=at(i,.139,base+.82);
      trim.quad(a,b,c,d,i%3===0?'#8b8880':'#99978e');
      trim.tri(d,c,[x,base+.86,z],'#afaca2');
    }
  }
}

export function addJewett(scene,b,raw,{bricks,roofs,trim}){
  addQuadStairWalls(bricks,trim);
  const screen=new Batch(),red='#985e4d',redDark='#805345';
  const precast='#c1bcaa',shadow='#89887e',offWhite='#dad9c9',roof='#777978',glass='#617a82',mullion='#4f5e5c';
  const bottom=40.2;
  function quad(batch,pts,color,uv){batch.quad(...pts.map(p=>point(...p)),color,uv);}
  // Axis-aligned faces within the original architect's fifteen-foot grid.
  function facade(batch,u0,v0,u1,v1,lo,hi,color,repeat=false){
    const width=Math.hypot(u1-u0,v1-v0);
    quad(batch,[[u0,lo,v0],[u1,lo,v1],[u1,hi,v1],[u0,hi,v0]],color,
      repeat?[[0,0],[width/3.3,0],[width/3.3,(hi-lo)/3.3],[0,(hi-lo)/3.3]]:undefined);
  }
  function block(u,v,w,d,lo,hi,color,batch=trim){
    const l=u-w/2,r=u+w/2,n=v-d/2,s=v+d/2;
    const useBrick=batch===bricks;
    facade(batch,l,s,r,s,lo,hi,color,useBrick);facade(batch,r,s,r,n,lo,hi,color,useBrick);
    facade(batch,r,n,l,n,lo,hi,color,useBrick);facade(batch,l,n,l,s,lo,hi,color,useBrick);
    quad(batch,[[l,hi,s],[r,hi,s],[r,hi,n],[l,hi,n]],color);
  }
  // Separate Davis–Jewett link over the east parking drive. July 2017
  // reciprocal street views show brick sides and exposed pale steel below;
  // the adjacent survey roof dips to roughly 52.4 m at this station. The
  // span and soffit are estimates, fitted to the two modeled facing walls.
  const link={u:-3.55,v:-56.9,w:6.1,d:4.0,soffit:48.95,top:52.48};
  block(link.u,link.v,link.w,link.d,49.48,link.top,red,bricks);
  block(link.u,link.v,link.w,link.d,49.20,49.48,precast);
  block(link.u,link.v,link.w,link.d,49.14,49.20,shadow);
  quad(trim,[[link.u-link.w/2,49.14,link.v-link.d/2],
    [link.u+link.w/2,49.14,link.v-link.d/2],
    [link.u+link.w/2,49.14,link.v+link.d/2],
    [link.u-link.w/2,49.14,link.v+link.d/2]],shadow);
  for(const v of [link.v-1.80,link.v+1.80])
    block(link.u,v,link.w,.22,link.soffit,49.20,precast);
  for(let i=0;i<12;i++)
    block(link.u-2.8+i*.51,link.v,.07,3.45,49.04,49.14,shadow);
  // Each side has one small dark window near the Jewett end.
  for(const v of [link.v-2.012,link.v+2.012])
    facade(trim,-1.85,v,-.95,v,50.48,51.68,glass);
  function lid(poly,y,color=roof,holes=[]){
    for(const face of triangles(poly,holes)){
      const vertices=face.map(([u,v])=>point(u,y,v));
      roofs.tri(...vertices,color,vertices.map(([x,,z])=>[x/3.5,z/3.5]));
    }
  }
  function wallRing(ring,lo,hi,color){
    for(let i=0;i<ring.length;i++){
      const a=ring[i],c=ring[(i+1)%ring.length];facade(bricks,...a,...c,lo,hi,color,true);
    }
  }
  // Photographically visible cross-shaped exposed aggregate columns.
  function column(u,v,lo,hi){
    block(u,v,.30,.79,lo,hi,precast);block(u,v,.78,.30,lo,hi,precast);
    for(const s of [-1,1])block(u+s*.15,v,.085,.65,lo,hi,shadow);
  }
  const asBuilt=b.roofSurvey;
  const music=[[-.78,-41.42],[-.73,-81.2],[18.23,-85.92],[37.3,-81.22],[37.21,-41.87]];
  // The west face (the ring's first edge) is drawn below with the recess
  // under the slab; the other faces run full height.
  for(let i=1;i<music.length;i++){
    const a=music[i],c=music[(i+1)%music.length];facade(bricks,...a,...c,bottom,53.42,red,true);
  }
  // The clerestory surrounds the taller closed performance volume. Classified
  // roof returns put this crown 4.6 m above the surrounding practice rooms.
  const auditorium=[[5.1,-76.6],[15.8,-80.5],[20.0,-80.5],[29.0,-76.6],
    [29.0,-50.2],[19.1,-45.9],[15.3,-45.9],[5.1,-49.7]];
  wallRing(auditorium,53.4,57.97,redDark);
  // The practice rooms meet a vertical auditorium wall. Triangulating between
  // returns on the two decks drapes steep triangles down the brickwork.
  lid(music,53.42,roof,[auditorium]);
  lid(auditorium,57.97,'#7b7d79');
  for(let i=0;i<auditorium.length;i++){
    const a=auditorium[i],c=auditorium[(i+1)%auditorium.length];
    facade(trim,...a,...c,57.78,58.0,precast);
    const len=Math.hypot(c[0]-a[0],c[1]-a[1]),count=Math.max(1,Math.floor(len/1.5));
    const dx=(c[0]-a[0])/len,dv=(c[1]-a[1])/len;
    for(let j=0;j<count;j++){
      const u=a[0]+(j+.5)*(c[0]-a[0])/count+dv*.026,v=a[1]+(j+.5)*(c[1]-a[1])/count-dx*.026;
      facade(trim,u-dx*.57,v-dv*.57,u+dx*.57,v+dv*.57,53.59,54.32,glass);
    }
  }
  // On both long faces the glass is a clerestory band right under the roof
  // slab, filling each bay between the cross columns over a plain brick panel:
  // the east face from the east lawn (September 2012 Street View), the west face
  // from the Davis court (July 2017).
  // On the west face the stair tower stands over the second bay and the
  // first bay's light stops at it and at the glazed corner bay.
  const stairTower={v:-73.8,width:6.0,u:.75,depth:3.3};
  const towerN=stairTower.v-stairTower.width/2,towerS=stairTower.v+stairTower.width/2;
  for(const u of [-.84,37.33])for(let k=0;k<8;k++){
    const v=-78.37+k*bay,west=u<0;
    const a=west&&k===0?-80.3:v-1.88,c=west&&k===0?towerN-.05:v+1.88;
    const sill=west&&k===1?null:seatedSill(raw,51.0,52.85,point(u,51,a),point(u,51,c));
    if(sill!==null){
      facade(trim,u,a,u,c,sill,52.85,glass);
      block(u,(a+c)/2,.13,.075,sill,52.9,precast);
      block(u,(a+c)/2,.16,c-a+.06,sill-.09,sill,precast);
    }
    // On the west face the photographs show plain brick under the slab: the
    // cross columns there start at the slab. The stair tower covers two.
    const cv=v+bay/2;
    if(west&&cv>towerN&&cv<towerS)continue;
    column(u,cv,west?48.2:bottom,53.35);
  }
  // From the Davis court and the north-west drive (July 2017) the west side also
  // has a pale floor slab under the upper storey, about 6 m over the court, with
  // a dark ribbon of lower-level lights tucked under it. At the north corner a
  // pale glazed bay runs from the slab to the roof slab, a little proud of the
  // wall and wrapping the corner, then one clerestory light, and beside it a brick
  // stair tower about 6 m across rises about 3 m over the roof in place of the
  // second clerestory light. The ribbon stops
  // at the Davis link, where the drive passes under.
  const slab=48.2,ribbon='#4d5556',paleGlass='#7f9599';
  block(-1.12,-61.3,.56,39.8,slab,slab+.26,precast);
  quad(trim,[[-1.39,slab-.005,-81.2],[-1.39,slab-.005,-41.4],[-.85,slab-.005,-41.4],[-.85,slab-.005,-81.2]],shadow);
  // From the drive under the Davis link (September 2012) the lower wall
  // beside and under the link stands back under the upper storey, which
  // rests there on two thin round pale columns. The recess spans the three
  // bays round the link; its depth and the columns' places are estimates
  // from the view (campus-passages.js keeps the walk in step).
  const recess={n:jewettRecess.n,s:jewettRecess.s,u:jewettRecess.back},westU=v=>-.78+(v+41.42)*(.05/-39.78);
  facade(bricks,westU(-41.42),-41.42,westU(recess.s),recess.s,bottom,53.42,red,true);
  facade(bricks,westU(recess.s),recess.s,westU(recess.n),recess.n,slab,53.42,red,true);
  facade(bricks,westU(recess.n),recess.n,-.73,-81.2,bottom,53.42,red,true);
  facade(bricks,recess.u,recess.s,recess.u,recess.n,bottom,slab,red,true);
  facade(bricks,westU(recess.s),recess.s,recess.u,recess.s,bottom,slab,red,true);
  facade(bricks,recess.u,recess.n,westU(recess.n),recess.n,bottom,slab,red,true);
  quad(trim,[[-.84,slab-.004,recess.n],[recess.u,slab-.004,recess.n],[recess.u,slab-.004,recess.s],[-.84,slab-.004,recess.s]],shadow);
  {
    // The passage planter's mulch runs back under the slab to the set-back wall,
    // and a kerb returns along its north end (campus-passages.js keeps the walk).
    const bed=jewettRecessBed,mulch='#4f3b2c',face='#aba79c',cap='#bcb8ad',from=bed.from-.05,back=recess.u;
    const steps=8,level=v=>jewettRecessBedGround(v);
    for(let i=0;i<steps;i++){
      const v0=bed.n+(recess.s-bed.n)*i/steps,v1=bed.n+(recess.s-bed.n)*(i+1)/steps;
      quad(trim,[[from,level(v0)+bed.mulch,v0],[back,level(v0)+bed.mulch,v0],[back,level(v1)+bed.mulch,v1],[from,level(v1)+bed.mulch,v1]],mulch);
    }
    const y=level(bed.n),n=bed.n,k=bed.n+bed.thick;
    quad(trim,[[back,y-.2,n],[from,y-.2,n],[from,y+bed.height,n],[back,y+bed.height,n]],face);
    quad(trim,[[from,y+bed.height,n],[from,y+bed.height,k],[back,y+bed.height,k],[back,y+bed.height,n]],cap);
    quad(trim,[[from,y+bed.mulch,k],[back,y+bed.mulch,k],[back,y+bed.height,k],[from,y+bed.height,k]],face);
  }
  for(const v of jewettRecess.columns){
    const cu=jewettRecess.columnU,r=jewettRecess.radius,[x,,z]=point(cu,0,v),foot=raw(x,z)-.1;
    for(let i=0;i<10;i++){
      const at=(j,y)=>{const a=Math.PI*2*j/10;return point(cu+r*Math.cos(a),y,v+r*Math.sin(a));};
      trim.quad(at(i,foot),at(i+1,foot),at(i+1,slab),at(i,slab),i%2?offWhite:'#d0cfbf');
    }
  }
  for(let k=0;k<8;k++){
    const v=-78.37+k*bay;
    if(Math.abs(v-link.v)<link.d/2+1.88)continue;
    const inside=v>recess.n&&v<recess.s,u=inside?recess.u-.08:-.86;
    const sill=seatedSill(raw,47.42,slab-.04,point(u,47.42,v-1.88),point(u,47.42,v+1.88));
    if(sill!==null)facade(trim,u,v-1.88,u,v+1.88,sill,slab-.04,ribbon);
  }
  {
    // The glazed bay is about 1.9 m across and stands at the corner itself,
    // north of the first bay's light (July 2017 drive view and the Google
    // Earth 3D mesh, both of which put it a little past the footprint corner).
    const front=-1.3,n=-82.3,s=-80.4,lo=slab+.26,hi=52.85;
    const sill=seatedSill(raw,lo,hi,point(front,lo,n),point(front,lo,s));
    if(sill!==null){
      facade(trim,front,n,front,s,sill,hi,paleGlass);
      // Past the brick corner the bay wraps round: glass on the north, closed
      // behind, with a pale floor and cap.
      const corner=-81.2,back=1.0;
      facade(trim,back,n,front,n,sill,hi,paleGlass);facade(trim,front,s,-.84,s,sill,hi,paleGlass);
      facade(bricks,back,corner,back,n,sill,hi,red,true);facade(bricks,-.73,corner,front,corner,sill,hi,red,true);
      quad(trim,[[front,sill,n],[front,sill,corner],[back,sill,corner],[back,sill,n]],offWhite);
      quad(trim,[[front,hi+.14,n],[back,hi+.14,n],[back,hi+.14,corner],[front,hi+.14,corner]],offWhite);
      block(front-.02,n,.08,.08,sill,hi,offWhite);block(back,n,.08,.08,sill,hi,offWhite);
      for(const m of [n,(n+s)/2,s])block(front-.02,m,.08,.08,sill,hi,offWhite);
      block(front-.02,(n+s)/2,.08,s-n,50.62,50.7,offWhite);
      block((front-.84)/2,(n+s)/2,.5,s-n+.08,hi,hi+.14,offWhite);
    }
    // The stair tower is about 6 m across, measured against the 4.57 m bays
    // in the July 2017 drive view and in the Google Earth 3D mesh.
    block(stairTower.u,stairTower.v,stairTower.depth,stairTower.width,slab+.26,56.3,red,bricks);
    block(stairTower.u,stairTower.v,stairTower.depth+.12,stairTower.width+.12,56.3,56.45,precast);
    // Under the stair tower, white double doors open at grade onto the yard
    // by the Davis link (north-west drive view, July 2017). They stand on the
    // loading dock the ground pass draws in yard-walls.js.
    const foot=jewettDockTop-.03;
    // The walking outline follows the door leaves (jewettDockDoors).
    facade(trim,-.84,jewettDockDoors.n,-.84,jewettDockDoors.s,foot,foot+2.58,'#b9b6a9');
    facade(trim,jewettDockDoors.face,-75.0,jewettDockDoors.face,-72.6,foot,foot+2.52,'#e6e5dd');
    facade(trim,-.9,-73.83,-.9,-73.77,foot,foot+2.52,'#a9a79c');
    for(const v of [-74.0,-73.6])facade(trim,-.92,v-.03,-.92,v+.03,foot+1.0,foot+1.3,'#8f8d84');
  }
  for(let k=0;k<8;k++){
    const u=1.7+k*bay;
    facade(trim,u-1.36,-41.38,u+1.36,-41.40,49.52,51.51,glass);
    block(u,-41.43,.08,.24,49.55,51.53,precast);
  }

  const art=[[0,-17.02],[58.0,-17.02],[57.98,0],[0,0]];
  if(!asBuilt)lid(art,60.35);
  // Upper red-brick ends hover over set-back glazing, with the concrete slab
  // carried by paired cross columns. The sunscreens occupy the long faces.
  wallRing(art,53.47,60.35,red);
  block(29,-8.50,57.94,16.98,53.12,53.50,shadow);
  block(29,-8.50,57.94,16.98,52.97,53.14,precast);
  quad(trim,[[.03,52.97,-.01],[57.97,52.97,-.01],[57.97,52.97,-16.99],[.03,52.97,-16.99]],shadow);
  block(29,-8.50,54.94,12.9,bottom,49.48,red,bricks);
  block(29,-8.50,55.8,13.85,49.45,52.97,glass);
  for(const sign of [-1,1]){
    const v=sign===1?0:-17.02,sgn=sign,brise=v+sgn*.86;
    for(let k=0;k<12;k++){
      const u=1.57+k*bay,r=u+bay;
      column(u+.13,v-sgn*.53,bottom,53.12);
      facade(trim,u+.10,v+sgn*.016,r-.1,v+sgn*.016,54.22,59.72,k%3===0?'#6c8186':glass);
      for(let j=0;j<3;j++)block(u+j*bay/3,v+sgn*.09,.065,.095,54.22,59.75,mullion);
      const lowSill=seatedSill(raw,46.3,49.15,point(u,46.3,v-sgn*1.62),point(r-.07,46.3,v-sgn*1.62));
      if(lowSill!==null)facade(trim,u,v-sgn*1.62,r-.07,v-sgn*1.62,lowSill,49.15,'#576b71');
      if(lowSill!==null)block(u+bay/2,v-sgn*1.60,.10,.09,lowSill,49.17,precast);
      for(let j=0;j<3;j++)block(u+j*bay/3,v-sgn*1.53,.072,.13,49.55,52.89,mullion);
      block(u+bay/2,v-sgn*1.54,bay-.10,.15,51.95,52.04,'#92978d');
      quad(screen,[[u,53.34,brise],[r-.07,53.34,brise],[r-.07,60.0,brise],[u,60,brise]],'#ffffff',[[0,0],[1.7,0],[1.7,1.65],[0,1.65]]);
      block(u,brise,.13,.15,53.20,60.26,offWhite);
      block(u,v+sgn*.46,.12,.97,60.11,60.25,offWhite);
      for(const y of [53.29,56.66,59.91])block((u+r)/2,brise,bay-.06,.115,y,y+.072,offWhite);
      // The pointed lanterns are half-pyramids along each roof edge, as
      // seen in the College's contemporary photograph of the glazed tops.
      const center=u+bay/2,hw=1.28,root=v-sgn*.2,back=v-sgn*1.94,a=point(center,60.85,back),y=59.61;
      const A=point(center-hw,y,root),B=point(center+hw,y,root),C=point(center+hw,y,back),D=point(center-hw,y,back);
      trim.tri(A,B,a,'#c6d2ca');trim.tri(B,C,a,'#9fb5b8');trim.tri(D,A,a,'#b0c1bd');
      for(const [du,dv] of [[-hw,root],[0,root],[hw,root]]) {
        const l=point(center+du-.043,y+.03,dv),r=point(center+du+.043,y+.03,dv);
        trim.quad(l,r,point(center+.041,60.88,back),point(center-.041,60.88,back),mullion);
      }
    }
    column(56.55,v-sgn*.53,bottom,53.12);
    block(56.46,brise,.13,.15,53.20,60.24,offWhite);
  }

  // The museum gallery is a bridge between two teaching wings. An actual
  // open stair runs beneath it from the lower court to the academic quad.
  const bridgeEndA=-41.55,bridgeEndB=-16.98;
  for(const [a,c] of [[bridgeEndA,passageLeft],[passageRight,bridgeEndB]])
    block(18.3,(a+c)/2,18.88,c-a,bottom,passageTop,red,bricks);
  block(18.3,(bridgeEndA+bridgeEndB)/2,18.9,bridgeEndB-bridgeEndA,passageTop,53.32,red,bricks);
  for(const v of [passageLeft,passageRight])block(18.3,v,19.02,.19,50.12,50.39,precast);
  block(18.3,-29.26,18.89,10.25,50.27,50.37,shadow);
  for(let i=0;i<15;i++)block(9.0+i*1.32,-29.16,.16,10.28,50.10,50.38,precast);
  // Seen from the upper court, the narrower glazed entrance is raised above
  // the stair opening. A small incised stone is set into the brick below it.
  const centerV=-29.16,doorWidth=6.25;
  facade(trim,27.79,centerV-doorWidth/2,27.79,centerV+doorWidth/2,51.17,53.25,glass);
  for(let i=0;i<=4;i++)block(27.84,centerV+(i/4-.5)*doorWidth,.09,.065,51.15,53.26,precast);
  block(27.84,centerV,.25,doorWidth+.22,51.10,51.19,precast);
  block(27.76,centerV,.044,3.45,50.75,50.99,precast);
  const label=[[1.65,50.755],[-1.65,50.755],[-1.65,50.985],[1.65,50.985]];
  addDoorwayLettering(scene,label.map(([dv,y])=>point(27.787,y,centerV+dv)),'JEWETT ARTS CENTER');
  if(!asBuilt){
    const s1=-41.5,s2=-17.0;
    lid([[8.84,s1],[27.75,s1],[27.75,s2],[8.84,s2]],53.34);
    for(const [l,r,ly,ry] of [[10.7,14.55,53.40,55.12],[14.55,18.6,55.12,55.12],[18.6,22.0,55.12,53.40]])
      quad(roofs,[[l,ly,s1],[r,ry,s1],[r,ry,s2],[l,ly,s2]],'#938f83');
  }
  // Upper sculpture court and two low stair cheeks. Paving follows the
  // terrain so the route works from both the Davis side and the upper quad.
  for(let u=28.0;u<36;u+=1.6)for(let v=-41.55;v< -17.8;v+=2.0){
    if(v+2>passageLeft-.1&&v<passageRight+.1)continue;
    const corners=[[u,v],[u+1.6,v],[u+1.6,v+2],[u,v+2]].map(([a,c])=>{
      const p=point(a,0,c);p[1]=raw(p[0],p[2])+.072;return p;
    });
    trim.quad(...corners,((Math.round(u*5)+Math.round(-v))%3)?'#b9b8aa':'#b1b1a3');
  }
  for(const side of [passageLeft-.22,passageRight+.22])for(const [l,r] of [[1.5,8.77],[27.81,32.58]]){
    const ends=[l,r].map(u=>{const p=point(u,0,side);return raw(p[0],p[2]);});
    const [yl,yr]=ends,wl=point(l,yl+.70,side),wr=point(r,yr+.70,side);
    trim.quad(point(l,yl,side),point(r,yr,side),wr,wl,'#996d58');
    quad(trim,[[l,yl+.70,side-.15],[r,yr+.70,side-.15],[r,yr+.70,side+.15],[l,yl+.70,side+.15]],precast);
  }
  if(asBuilt){
    // Keep the surveyed gallery and studio roofs, clipping faces that cross
    // the music wing's gallery-facing wall exactly at the join.
    const [u0,v0]=music[0],[u1,v1]=music.at(-1);
    const [x0,,z0]=point(u0,0,v0),[x1,,z1]=point(u1,0,v1);
    const gallerySide=([x,,z])=>(x1-x0)*(z-z0)-(z1-z0)*(x-x0);
    const vert=i=>asBuilt.v.slice(i*3,i*3+3).map(n=>n/10);
    for(let i=0;i<asBuilt.t.length;i+=3){
      const face=asBuilt.t.slice(i,i+3).map(vert),clipped=[];
      for(let j=0;j<3;j++){
        const a=face[j],b=face[(j+1)%3],da=gallerySide(a),db=gallerySide(b);
        if(da>=0)clipped.push(a);
        if((da<0&&db>0)||(da>0&&db<0)){
          const t=da/(da-db);
          clipped.push(a.map((coord,k)=>coord+t*(b[k]-coord)));
        }
      }
      for(let j=1;j+1<clipped.length;j++)roofs.tri(clipped[0],clipped[j],clipped[j+1],roof);
    }
  }
  const lattice=screen.mesh(scene,grilleMaterial());
  lattice.name='Jewett Arts Center · suspended porcelain-enamel screens';
  lattice.material.alphaTest=.28;lattice.material.needsUpdate=true;
}
