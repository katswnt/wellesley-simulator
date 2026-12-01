import {buildBeebeSharedStudy} from './beebe-shared-studies.js';
import {createRoomDoor} from './indoor-doors.js';
import * as T from './vendor/three.module.min.js';
import {roomBuilder,plaque} from './indoor-kit.js';
import {windowBank,buildWindowBank} from './room-windows.js';
import {buildBeebePhotoStudy} from './beebe-dorm-studies.js';
import {buildSystemsLab} from './systems-lab.js';
import {buildDactylPressStudio} from './dactyl-press-studio.js';
import {buildJewettDarkroom} from './jewett-darkroom.js';
import {buildRehearsalShell} from './pendleton-rehearsal.js';

// Rendered campus outlooks. The Princess Suite uses an illustrative view
// from the same residential complex, as its room note explains.
const windowViews={
  'severance-hall':{file:'severance-green',rooms:['severance-hall-212','severance-hall-232-a']},
  'tower-court':{file:'claflin-court',rooms:['tower-court-princess-suite']},
  'claflin-hall':{file:'claflin-court',rooms:['claflin-hall-bench-window-triple']}
};
const windowImages=new Map(),windowRequests=new Map();
export async function prepareWindowViews(buildingId){
  const view=windowViews[buildingId];
  if(!view||typeof Image==='undefined')return;
  if(!windowRequests.has(view.file)){
    const picture=new Image();
    picture.src='./assets/window-'+view.file+'.webp';
    windowRequests.set(view.file,picture.decode().then(()=>picture).catch(()=>{
      windowRequests.delete(view.file);return null;
    }));
  }
  const image=await windowRequests.get(view.file);
  if(image)for(const id of view.rooms)windowImages.set(id,image);
}

function libraryWindow(seed,roomId) {
  if(windowImages.has(roomId)){
    const tex=new T.Texture(windowImages.get(roomId));tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;return tex;
  }
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const g=canvas.getContext('2d'),sky=g.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#83b6ce');sky.addColorStop(.62,'#dce2c4');sky.addColorStop(1,'#a5b282');g.fillStyle=sky;g.fillRect(0,0,512,256);
  let n=seed>>>0;const random=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
  for(let row=0;row<3;row++){
    const pal=[['#9eae8f','#95a58c','#aab59a'],['#89976d','#b8aa76','#9fa978'],['#768561','#919159','#9e915a']][row];
    for(let i=0;i<22;i++){
      const x=random()*590-39,h=50+random()*90+row*20,r=15+random()*23;
      g.fillStyle=pal[i%pal.length];g.beginPath();g.ellipse(x,h+44,r,r*.85,0,0,2*Math.PI);g.fill();
      g.fillRect(x-1.8,h+53,3.6,205-h);
    }
  }
  g.fillStyle='#a4ac82';g.fillRect(0,204,512,52);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  return tex;
}

function floorMap(wood,carpet,seed) {
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  if(wood) {
    const colours=['#b69b77','#ae906b','#b79b76','#b29a78','#c2a783','#b69c7d'];
    g.fillStyle='#a28e74';g.fillRect(0,0,256,256);
    for(let row=0;row<12;row++){
      for(let col=-1;col<3;col++){
        const x=col*138+(row*56)%138,y=row*256/12;
        g.fillStyle=colours[(row*13+(col+2)*7+seed)%colours.length];g.fillRect(x+1,y+1,136,256/12-1.2);
        g.strokeStyle='rgba(87,63,41,.09)';g.beginPath();g.moveTo(x+5,y+5);g.bezierCurveTo(x+44,y+3,x+87,y+8,x+131,y+5);g.stroke();
      }
    }
  } else {
    g.fillStyle=carpet||'#bdbbb0';g.fillRect(0,0,256,256);
    let n=seed>>>0;
    for(let i=0;i<2200;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;const x=n%256,y=(n>>>11)%256;g.fillStyle=i%2?'#ffffff12':'#3333220b';g.fillRect(x,y,carpet?1:2,2);}
    if(!carpet){g.strokeStyle='#aaa99f';g.lineWidth=2;g.strokeRect(0,0,128,128);g.strokeRect(128,0,128,128);g.strokeRect(0,128,128,128);g.strokeRect(128,128,128,128);}
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;return map;
}
function floor(group,w,d,wood,carpet,seed){
  const map=floorMap(wood,carpet,seed);map.repeat.set(w/(wood?2.8:3),d/(wood?2.8:3));
  const mat=new T.MeshLambertMaterial({map}),surface=new T.Mesh(new T.PlaneGeometry(w,d),mat);
  surface.rotation.x=-Math.PI/2;group.add(surface);
}
// Contact shadows ground the furniture in the same pass on WebGL and Canvas.
export function groundFurniture(group,solids){
  if(!solids.length)return;
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(42,36,29,.44)');grad.addColorStop(.67,'rgba(46,39,33,.23)');grad.addColorStop(1,'rgba(51,42,33,0)');
  ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const pos=[],uv=[];
  for(const [l,t,r,b] of solids){
    const padX=(r-l)*.20+.12,padZ=(b-t)*.22+.12;
    for(const [u,v] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
      pos.push(l-padX+u*(r-l+2*padX)+.07,.022,t-padZ+v*(b-t+2*padZ)+.04);uv.push(u,v);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
  group.add(new T.Mesh(g,material));
}
export const hallHalf=1.65,doorHalf=.73;
export function buildShell(group,p,room,b){
  const w=p.width,d=p.depth,h=p.height,raw=p.raw;
  const home=['bedroom','lounge','kitchen'].includes(p.kind),fancy=/gothic|arch.brace|chandelier|timber.ceiling|ring.lights/.test(raw);
  const woodFloor=home||p.kind==='dance'||p.kind==='music'||p.kind==='studio'||/wood.floor|hardwood|parquet/.test(raw);
  const base=home?'#81715c':'#788080',trim=home?'#ae865e':'#a29079';
  const wall=home?'#ece5d4':p.kind==='lab'?'#e3e7e2':'#e7e5d9';
  const collins=room.id==='collins-cinema-screening-room';
  const carpet=collins?'#884f59':p.kind==='lecture'||p.kind==='seminar'?'#8f9794':null;
  if(!room.beebeSharedStudy&&room.id!=='pendleton-west-312'&&room.id!=='jewett-arts-center-465')floor(group,w,d,woodFloor,carpet,p.seed);
  const door=createRoomDoor(group,{
    hinge:[doorHalf,d/2],closedEnd:[-doorHalf,d/2],swing:room.beebeStudy?-Math.PI/2:Math.PI/2,
    color:home?'#aa8562':'#9d8267',panel:home?'#be9f7c':'#a7b9b6'
  });
  if(room.beebeSharedStudy)return {solids:[],door,furniture:buildBeebeSharedStudy(group,b,p,room.beebeSharedStudy,doorHalf)};
  if(room.beebeStudy)return {solids:[],door,furniture:buildBeebePhotoStudy(group,b,p,room.beebeStudy,doorHalf)};
  if(room.id==='pendleton-west-312')return {solids:[],door,furniture:buildDactylPressStudio(group,b,p)};
  if(room.id==='jewett-arts-center-465')return {solids:[],door,furniture:buildJewettDarkroom(group,b,p)};
  if(room.id==='science-center-l037')return {solids:[],door,furniture:buildSystemsLab(group,b,p,doorHalf)};
  if(room.id==='pendleton-west-rehearsal-hall'){
    const solids=buildRehearsalShell(group,b,p,libraryWindow(p.seed,room.id),doorHalf);
    return {solids,door};
  }
  b.box(0,h+.035,0,w,.07,d,'#f0eddf');
  const bank=windowBank(room);
  if(!bank)b.box(0,h/2,-d/2,w,h,.10,wall);
  for(const side of [-1,1]) {
    b.box(side*w/2,h/2,0,.10,h,d,wall);
    b.box(side*(w/2-.06),.085,0,.035,.17,d,base);
    b.box(side*(w/2-.07),h-.15,0,.055,.13,d,home?'#d4c7ab':'#d1c9b5');
    const wallWidth=w/2-doorHalf;
    b.box(side*(doorHalf+wallWidth/2),h/2,d/2,wallWidth,h,.1,wall);
    b.box(side*(doorHalf+.045),1.10,d/2,.09,2.20,.19,trim);
  }
  b.box(0,h/2+1.08,d/2,2*doorHalf,h-2.16,.1,wall);
  b.box(0,2.19,d/2,2*doorHalf+.19,.12,.19,trim);
  b.box(0,.085,-d/2+.055,w,.17,.035,base);
  const cinema=/cinema|film projection/.test(raw);
  const n=cinema||bank?0:home?(/multiple.window|large.window|tall.window/.test(raw)||w>6?2:1):Math.max(2,Math.min(4,Math.floor(d/3)));
  const step=(d-.7)/Math.max(n,1),windowW=Math.min(step-.46,home?2.05:2.42);
  const wh=Math.min(fancy||/tall.window|rehearsal hall/.test(raw)?h*.68:1.72,h-1.02),sy=home?.78:.93;
  const windowTex=libraryWindow(p.seed,room.id),winMat=new T.MeshBasicMaterial({map:windowTex});
  const solids=bank?buildWindowBank(group,b,p,bank,winMat,wall,base,trim):[];
  for(let i=0;i<n;i++){
    const z=-d/2+.35+step*(i+.5),x=-w/2+.071,cy=sy+wh/2;
    const sky=new T.Mesh(new T.PlaneGeometry(windowW,wh),winMat);sky.position.set(x,cy,z);sky.rotation.y=Math.PI/2;group.add(sky);
    // A soft highlight on the floor follows the split of the sash.
    for(const pane of /indirect.daylight/.test(raw)?[]:[-1,1]){
      const width=windowW*.42;
      const sun=new T.Mesh(new T.PlaneGeometry(1.50,width),new T.MeshBasicMaterial({color:'#fff1c1',transparent:true,opacity:.17,depthWrite:false}));
      sun.rotation.x=-Math.PI/2;sun.position.set(x+1.29,.011,z+pane*windowW*.24+.24);group.add(sun);
    }
    const c=fancy?'#9a8665':'#e2ddc9';
    for(const edge of [-1,0,1])b.box(x+.028,cy,z+edge*windowW/2,.07,wh+.08,edge===0?.042:.09,c);
    for(const edge of [-1,0,1])b.box(x+.028,cy+edge*wh/2,z,.07,edge===0?.044:.09,windowW+.09,c);
    b.box(x+.047,sy-.04,z,.205,.085,windowW+.25,trim);
    if(/radiator|steam heat/.test(raw)){
      b.box(x+.12,.36,z,.20,.53,windowW*.81,'#c4c3b4');
      for(let j=0;j<11;j++)b.box(x+.235,.36,z+windowW*.7*(j/10-.5),.031,.45,.045,'#d8d7c8');
    }
    if(/window.seat|bench.window/.test(raw)) {
      b.box(x+.19,.24,z,.38,.46,windowW,'#ada08d');b.box(x+.21,.50,z,.46,.065,windowW+.06,'#899b88');
    }
  }
  const lamps=Math.min(4,Math.max(1,Math.round(d/3.8)));
  for(let i=0;i<lamps;i++){
    const z=-d/2+(i+.5)*d/lamps;
    if(fancy) {
      b.box(0,h-.19,z,w,.34,.24,'#71604c');b.round(0,h-.43,z,.035,.48,.035,'#817662');
      for(const dir of [-1,1])b.box(dir*(w*.5-.67),h-.75,z,.13,1.96,.17,'#77624d',0,0,-dir*.72);
      for(let k=0;k<12;k++){
        const a=k*Math.PI/6;
        b.box(Math.sin(a)*.39,h-.69,z+Math.cos(a)*.39,.215,.062,.043,'#a3926e',a);
      }
      for(const dx of [-.27,.27])b.round(dx,h-.64,z,.11,.14,.11,'#f7e5bd');
    }else if(home||/round.ceiling/.test(raw)){
      b.round(0,h-.06,z,.52,.09,.52,'#bba98c');b.round(0,h-.126,z,.45,.08,.45,'#fff1c6');
    }else for(const side of [-1,1]) {
      b.box(side*w*.25,h-.038,z,.54,.062,1.12,'#cbcabc');
      b.box(side*w*.25,h-.077,z,.48,.026,1.03,'#fff7d5');
    }
  }
  if(!home && /projection screen|film projection/.test(raw)) {
    const width=Math.min(w*.61,cinema?9.5:4.5),height=Math.min(h*.65,width*.56),cy=h*.60;
    b.box(0,cy,-d/2+.064,width+(collins?1.32:.12),height+(collins?.32:.12),.052,collins?'#252224':'#586369');
    b.box(0,cy,-d/2+.099,width,height,.024,collins?'#eeebe3':cinema?'#d6d9ce':'#dfe2d6');
    if(!collins)b.box(0,cy+height/2+.09,-d/2+.10,width+.25,.12,.11,'#aaa99b');
  }else if(!home && !['music','dance','studio'].includes(p.kind)){
    b.box(0,1.58,-d/2+.079,Math.min(w*.58,4.2),1.17,.06,'#37655a');
    b.box(0,.99,-d/2+.12,Math.min(w*.58,4.2)+.07,.045,.15,'#9c927b');
  }
  if((home || /rehearsal hall/.test(raw)) && /panel|wood.slat|timber.slat/.test(raw)){
    b.box(w/2-.065,.62,0,.03,1.08,d,trim);
    const slats=/slat/.test(raw);
    for(let z=-d/2+.16;z<d/2;z+=slats?.18:.45)b.box(w/2-.092,slats?h*.49:.62,z,.036,slats?h*.9:1.08,slats?.065:.031,'#927454');
    b.box(w/2-.095,1.19,0,.068,.075,d,base);
  }
  if(/acoustic panel|rehearsal hall/.test(raw)){
    for(let i=0;i<4;i++)for(const dir of [-1,1])b.box(dir*w*.24,h-.28-(i%2)*.11,(-.36+i*.24)*d,w*.36,.12,d*.15,'#efede0',0,0,dir*.045);
  }
  if(/wood.carving/.test(raw)){
    for(let i=0;i<13;i++)b.box((i-6)*.19,2.42,d/2-.075,.135,.13,.038,'#8c6951',0,0,Math.PI/4);
  }
  if(/sloped.ceiling/.test(raw)){
    const run=Math.min(w*.24,1.2),drop=Math.min(.65,h*.20),length=Math.hypot(run,drop);
    for(const side of [-1,1])b.box(side*(w/2-run/2),h-drop/2,0,length,.09,d,'#dfd8c5',0,0,-side*Math.atan2(drop,run));
  }
  if(/rounded.room/.test(raw)){
    for(const dir of [-1,1])b.box(dir*(w/2-.45),h/2,-d/2+.45,1.29,h,.11,wall,-dir*Math.PI/4);
  }
  return {solids,door};
}

export function buildHall(group,layout,name) {
  const b=roomBuilder(group),length=layout.right-layout.left,mid=(layout.left+layout.right)/2;
  const f=new T.Group();f.position.x=mid;group.add(f);floor(f,length+1,hallHalf*2,false,false,55623);
  b.box(mid,3.08,0,length,.08,hallHalf*2,'#e5e2d6');
  for(const side of [-1,1]){
    const entries=layout.units.filter(u=>u.side===side).sort((a,b)=>a.x-b.x);
    let end=layout.left;
    function piece(to){
      const width=to-end;if(width<=0)return;
      b.box((end+to)/2,1.52,side*hallHalf,width,3.04,.11,'#d5d3bf');
      b.box((end+to)/2,.48,side*(hallHalf-.058),width,.93,.035,'#a49b83');
      b.box((end+to)/2,.98,side*(hallHalf-.072),width,.06,.05,'#8f816a');
    }
    for(const u of entries) {
      piece(u.x-doorHalf);end=u.x+doorHalf;
      b.box(u.x,2.64,side*hallHalf,doorHalf*2,.80,.11,'#d5d3bf');
      plaque(group,u.room.name,u.x,2.58,side*(hallHalf-.09),Math.min(2.6,u.p.width*.49),side<0?0:Math.PI);
    }
    piece(layout.right);
  }
  b.box(layout.right,1.53,0,.13,3.06,hallHalf*2,'#d5d3bf');
  for(const s of [-1,1])b.box(layout.left,1.52,s*(hallHalf*.5+.38),.13,3.04,hallHalf-.76,'#d5d3bf');
  b.box(layout.left,2.66,0,.13,.76,1.52,'#d5d3bf');
  b.box(layout.left-.45,1.08,0,.10,2.16,1.46,'#698174');
  plaque(group,'Return to campus',layout.left+.10,2.51,0,1.60,Math.PI/2);
  for(let x=layout.left+1.3;x<layout.right;x+=3.8)b.box(x,3.012,0,1.14,.035,.52,'#fff3cf');
  b.finish();
}
