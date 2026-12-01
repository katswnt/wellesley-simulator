import {createCampusPublicExteriors} from './campus-public-facades.js';
import {whitinHouseIndex} from './whitin-house-site.js';
import {addWabanHouse} from './waban-exterior.js';
import {addServicesAndHousing} from './services-and-housing-exteriors.js';
import {createFacultyEastExteriors} from './faculty-east-exteriors.js';
import {createFacultyHouseExteriors} from './faculty-house-exteriors.js';
import {createCampusHouseExteriors} from './campus-house-exteriors.js';
import {createResidenceExteriors} from './residence-exteriors.js';
import {beginKeohaneCourt} from './keohane-court.js';
import {addClappLibrary} from './library-and-sculpture.js';
import {addSurveyRoof,addSurveyWalls,surveyEaves} from './survey-roof.js';
import {addGreenHall} from './green-hall.js';
import {addJewett} from './jewett-arts.js';
import {addDavisMuseum} from './davis-museum.js';
import {addCollinsTerrace} from './collins-terrace.js';
import {addWhitinObservatory} from './whitin-exterior.js';
import {addSocietyExterior} from './society-exteriors.js';
import {addHoughtonSteeple} from './houghton-steeple.js';
import {addHazardQuad} from './quad-exteriors.js';
import {addPendletonWest} from './pendleton-west.js';
import {addWangCampusCenter} from './wang-campus-center.js';
import * as T from './vendor/three.module.min.js';
import { Batch, Instances, edgeDistance, extent, seeded, texture, triangles } from './landscape-kit.js';
import { makeTower } from './tower.js';
import { buildScienceHill } from './science-exteriors.js';
import {addWestonTerrace} from './weston-terrace.js';
import { addTowerCourt } from './tower-court.js';

function pane(kind) {
  const canvas=document.createElement('canvas');
  canvas.width=96; canvas.height=160;
  const ctx=canvas.getContext('2d'), arch=kind==='arched', door=kind==='door';
  function opening(x,y,w,h) {
    ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x,y+h*.25);
    if(arch || door) {
      ctx.quadraticCurveTo(x,y+h*.12,x+w/2,y);ctx.quadraticCurveTo(x+w,y+h*.12,x+w,y+h*.25);
    } else {ctx.lineTo(x,y);ctx.lineTo(x+w,y);}
    ctx.lineTo(x+w,y+h);ctx.closePath();
  }
  opening(3,2,90,151);ctx.fillStyle=door?'#a9a196':'#c5c2ad';ctx.fill();
  opening(11,11,74,135);ctx.fillStyle=door?'#573a2b':'#34515c';ctx.fill();
  ctx.save();ctx.clip();
  const wash=ctx.createLinearGradient(0,0,70,155);
  wash.addColorStop(0,door?'#805a43':'#a6bdc2');wash.addColorStop(.57,door?'#5a3828':'#526e78');wash.addColorStop(1,door?'#402920':'#344846');
  ctx.fillStyle=wash;ctx.fillRect(11,12,74,134);
  ctx.fillStyle=door?'#38271f':'#aaa99a';
  for(const y of (door?[60,102]:[45,80,111]))ctx.fillRect(10,y,77,4);
  ctx.fillRect(46,4,5,146);
  if(door) { ctx.fillStyle='#c7aa6d';ctx.fillRect(40,89,3,9);ctx.fillRect(53,89,3,9); }
  else {ctx.fillStyle='rgba(242,253,241,.16)';ctx.beginPath();ctx.moveTo(14,39);ctx.lineTo(78,8);ctx.lineTo(78,26);ctx.lineTo(14,58);ctx.fill();}
  ctx.restore();ctx.fillStyle='#b6ad96';ctx.fillRect(0,150,96,9);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function roofMesh(poly,holes,height,amount,batch,color) {
  // Sample distance to the eaves over each triangle so L- and U-shaped wings
  // have their own ridges and inside valleys.
  const elevations=new Map(),maxPiece=7;
  const lift=p=>{
    const key=p[0].toFixed(2)+','+p[1].toFixed(2);
    if(!elevations.has(key)) {
      let d=edgeDistance(poly,...p);
      for(const hole of holes)d=Math.min(d,edgeDistance(hole,...p));
      elevations.set(key,height+Math.min(6.2,d*.79)*amount);
    }
    return elevations.get(key);
  };
  function fill(a,b,c,depth) {
    const lengths=[[a,b,c],[b,c,a],[c,a,b]].map(([p,q,r])=>[Math.hypot(q[0]-p[0],q[1]-p[1]),p,q,r]).sort((m,n)=>n[0]-m[0]);
    const [max,p,q,r]=lengths[0];
    if(amount && max>maxPiece && depth<12) {
      const mid=midpoint(p,q);fill(p,mid,r,depth+1);fill(mid,q,r,depth+1);return;
    }
    batch.tri(...[a,b,c].map(v=>[v[0],lift(v),v[1]]),color,[a,b,c].map(v=>[v[0]/3.5,v[1]/3.5]));
  }
  for(const [a,b,c] of triangles(poly,holes)) fill(a,b,c,0);
}

export function buildCampus(scene,geo,hAt) {
  const random=seeded(708),bricks=new Batch(),stone=new Batch(),modernWall=new Batch(),roofs=new Batch(),trim=new Batch();
  const gothicWindows=new Batch(),plainWindows=new Batch(),doors=new Batch(),glassRoof=new Batch();
  const mat=new T.MeshLambertMaterial({flatShading:true});
  const chimney=new Instances(new T.BoxGeometry(1,1,1),mat);
  let greenWallAngle=0;
  const scienceHill=buildScienceHill(scene,geo,hAt);
  const publicExterior=createCampusPublicExteriors(geo,hAt,{bricks,trim,roofs},scene);
  const facultyEastExterior=createFacultyEastExteriors(geo,hAt,{trim,roofs});
  const facultyHouseExterior=createFacultyHouseExteriors(geo,hAt,{bricks,trim,roofs,stone});
  const houseExterior=createCampusHouseExteriors(geo,hAt,{bricks,trim,roofs});
  const residenceExterior=createResidenceExteriors(geo,hAt,{bricks,trim,roofs,gothicWindows,plainWindows});
  addPendletonWest(scene,hAt,{trim,roofs,bricks});
  for(const b of geo.buildings) {
    if(scienceHill.has(b))continue;
    const poly=b.poly.filter((p,i)=>!i||p[0]!==b.poly[0][0]||p[1]!==b.poly[0][1]);
    if(poly.length<3)continue;
    if(addServicesAndHousing(b,hAt,{trim,roofs}))continue;
    const [x0,z0,x1,z1]=extent(poly);
    const name=b.name||'', small=(x1-x0)*(z1-z0)<140;
    if(name==='Tower Court / Claflin Hall / Severance Hall'){
      addTowerCourt(scene,b,hAt,{bricks,stone,trim,roofs});continue;
    }
    if(name==='Green Hall and Founders Hall'){
      addGreenHall(scene,b,poly,hAt,{bricks,roofs,trim},roofMesh,geo.paths);continue;
    }
    if(name==='Jewett Arts Center'){
      addJewett(scene,b,hAt,{bricks,roofs,trim});continue;
    }
    if(name==='Whitin Observatory'&&addWhitinObservatory(scene,b,hAt))continue;
    if(name==='Davis Museum'&&addDavisMuseum(scene,b,hAt,{bricks,roofs,trim})){
      addCollinsTerrace(trim,hAt);continue;
    }
    if(addSocietyExterior(scene,b,hAt,{bricks,trim}))continue;
    const modern=/science center|davis museum|jewett|campus center|sport|global flora|greenhouses|physical plant|services|parking facility|distribution/i.test(name);
    const gray=/chapel|munger|stone-davis|clapp library|billings|lake house/i.test(name);
    const ornate=/tower court|green hall|founders|pendleton|beebe|pomeroy|cazenove|shafer|chapel|stone-davis|alumnae|severance/i.test(name);
    const greenhouse=/global flora|greenhouses/i.test(name);
    const brickColors=['#a36751','#9b6050','#aa725a','#a06b58','#946451'];
    const stoneColors=['#989180','#999286','#968e82','#a69988'];
    const modernColors=['#a28d79','#bdad95','#aaa596','#aa8b74'];
    const wallColor=/tower court|claflin|severance/i.test(name)?'#985b47':/davis museum/i.test(name)?'#a36153':(gray?stoneColors:modern?modernColors:brickColors)[Math.floor(random()*(gray||modern?4:5))];
    const base=Math.min(...poly.map(p=>hAt(...p)))-.3;
    const h=Math.max(3.8,Number(b.height)||(!small?11:5));
    const eaves=poly.reduce((sum,p)=>sum+hAt(...p),0)/poly.length+h;
    const chapel=name==='Houghton Chapel';
    if(chapel)addHoughtonSteeple(trim,roofs);
    const wall=gray?stone:modern?modernWall:bricks;
    const survey=b.roofSurvey,heightAtEave=surveyEaves(survey);
    const roofColor=modern?'#727a79':['#575e63','#63666e','#66685f','#555f65'][Math.floor(random()*4)];
    if(b===geo.buildings[15]){addWabanHouse(b,hAt,{trim,roofs,plainWindows});continue;}
    if(residenceExterior(b)||houseExterior(b)||facultyEastExterior(b)||facultyHouseExterior(b)||publicExterior(b))continue;
    if(addWestonTerrace(b,geo.buildings,hAt,{trim,roofs}))continue;
    if(b===geo.buildings[whitinHouseIndex])continue; // The historical house and its successor garden switch together in world.js.
    if(addClappLibrary(scene,b,hAt,{trim,roofs}))continue;
    if(addHazardQuad(b,hAt,{bricks,trim,roofs,plainWindows,doors}))continue;
    if(addWangCampusCenter(scene,b,hAt,{trim,roofs,modernWall}))continue;
    const finishKeohane=beginKeohaneCourt(b,hAt,{modernWall,trim,plainWindows,doors});
    if(survey)addSurveyWalls(wall,trim,survey,base,chapel?'#c3b69a':wallColor,modern?'#a4a29a':'#aaa08f');
    let longest=0, longestSide=null;
    const floors=Math.max(1,Math.round((h-1.5)/(modern?4.2:3.65)));
    for(const ring of [poly,...b.holes??[]]){
      const signed=ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1];},0)*(ring===poly?1:-1);
      for(let i=0;i<ring.length;i++) {
        const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1];
        const len=Math.hypot(dx,dz);if(len<.1)continue;
        const ux=dx/len,uz=dz/len,nx=uz*Math.sign(signed),nz=-ux*Math.sign(signed);
        const vert=(t,y,d=0)=>[a[0]+ux*t+nx*d,y,a[1]+uz*t+nz*d];
        const rect=(batch,l,r,y0,y1,color,d=0,uv=undefined)=>batch.quad(vert(l,y0,d),vert(r,y0,d),vert(r,y1,d),vert(l,y1,d),color,uv);
        if(!survey){
          rect(wall,0,len,base,eaves,wallColor,0,[[0,0],[len/3.5,0],[len/3.5,(eaves-base)/3.5],[0,(eaves-base)/3.5]]);
          rect(trim,0,len,eaves-.32,eaves+.05,modern?'#b0a898':'#a99f8c',.05);
        }
        if(ornate)rect(trim,0,len,eaves-h+1.02,eaves-h+1.22,'#b5aa93',.04);
        if(ring===poly&&len>longest) {longest=len;longestSide={vert,rect,ux,uz,nx,nz,len};}
        const spacing=modern?3.9:4.65, count=Math.floor(len/spacing);
        const placeDoor=len>11&&i%3===0;
        for(let j=0;j<count;j++) {
          const mid=(j+.5)*len/count;
          const floorHeight=(h-1.1)/floors;
          const [cx,,cz]=vert(mid,0),top=heightAtEave(cx,cz,eaves);
          const floor=survey?Math.max(base,hAt(cx,cz)):eaves-h;
          const stories=survey?Math.max(1,Math.ceil((top-floor)/floorHeight)):floors;
          for(let f=0;f<stories;f++) {
            const isDoor=placeDoor&&f===0&&j===Math.floor(count/2);
            const y=isDoor?hAt(cx,cz)-.03:floor+floorHeight*f+.87;
            const width=isDoor?2.1:modern?2.75:1.54;
            const head=y+(isDoor?3.25:Math.max(1.2,Math.min(3.2,floorHeight-1.1)));
            if(survey&&head>Math.min(top,heightAtEave(cx-ux*width*.5,cz-uz*width*.5,eaves),heightAtEave(cx+ux*width*.5,cz+uz*width*.5,eaves))-.16)continue;
            rect(isDoor?doors:ornate?gothicWindows:plainWindows,mid-width/2,mid+width/2,y,head,0xffffff,.075);
          }
        }
      }
    }
    if(survey)addSurveyRoof(greenhouse?glassRoof:roofs,survey,greenhouse?'#adc5bd':chapel?'#a46961':roofColor);
    else if(greenhouse) roofMesh(poly,b.holes||[],eaves+.06,.7,glassRoof,'#adc5bd');
    else roofMesh(poly,b.holes||[],eaves+.06,modern?0:1,roofs,roofColor);
    // Measured upper roof footprints capture raised gallery volumes.
    for(const upper of (survey?[]:b.volumes||[])) {
      const top=upper.roofY??(eaves-h+upper.height);
      if(top<=eaves+.1||upper.poly.length<3)continue;
      for(let i=0;i<upper.poly.length;i++) {
        const a=upper.poly[i],q=upper.poly[(i+1)%upper.poly.length];
        const w=Math.hypot(q[0]-a[0],q[1]-a[1])/3.5,v=(top-eaves)/3.5;
        bricks.quad([a[0],eaves,a[1]],[q[0],eaves,q[1]],[q[0],top,q[1]],[a[0],top,a[1]],wallColor,[[0,0],[w,0],[w,v],[0,v]]);
      }
      roofMesh(upper.poly,[],top,0,roofs,roofColor);
    }
    if(!longestSide)continue;
    const {vert,rect,ux,uz,nx,nz,len}=longestSide;
    if(/green hall|founders/i.test(name))greenWallAngle=Math.atan2(-uz,ux);
    if(!survey && ornate && len>16) {
      const count=Math.max(1,Math.floor(len/19));
      for(let j=0;j<count;j++) {
        const mid=(j+.5)*len/count,w=4.2,top=eaves+4;
        const a=vert(mid-w,eaves+.04,.045),b=vert(mid+w,eaves+.04,.045),peak=vert(mid,top,.045);
        wall.tri(a,b,peak,wallColor,[[0,0],[2.4,0],[1.2,1.2]]);
        const inner=vert(mid,top,-4.8);
        roofs.tri(a,peak,inner,roofColor);roofs.tri(b,peak,inner,roofColor);
        rect(gothicWindows,mid-.65,mid+.65,eaves+.15,eaves+2.15,0xffffff,.07);
      }
    }
    if(!survey&&!modern&&!small&&len>15) {
      const [x,y,z]=vert(Math.min(9,len/3),eaves+3.8,-3.1);
      chimney.add(x,y,z,1.65,5.6,1.1,wallColor,Math.atan2(-uz,ux));chimney.add(x,y+2.7,z,1.82,.42,1.3,'#a99e8c',Math.atan2(-uz,ux));
    }

    finishKeohane?.();
  }
  bricks.mesh(scene,texture('brick'));stone.mesh(scene,texture('stone'));modernWall.mesh(scene);trim.mesh(scene);
  for(const [batch,kind] of [[gothicWindows,'arched'],[plainWindows,'plain'],[doors,'door']]) {
    const mesh=batch.mesh(scene,pane(kind));if(mesh){mesh.material.alphaTest=.45;mesh.material.needsUpdate=true;}
  }
  for(const mesh of [roofs.mesh(scene,texture('roof')),glassRoof.mesh(scene,texture('glass'))]) {
    if(mesh)mesh.userData.walkableRoof=true;
  }
  chimney.mesh(scene);
  const site=geo.landmarks.find(l=>l.id==='galen-stone-tower')||{x:14,z:27};
  const tower=makeTower();tower.position.set(site.x,hAt(site.x,site.z)-.5,site.z);tower.rotation.y=site.rotationY??greenWallAngle;scene.add(tower);
  return tower;
}
