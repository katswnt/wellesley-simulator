import * as T from './vendor/three.module.min.js';
import {campusRoomKit} from './campus-room-kit.js';
import {timberFloor,addSurface} from './campus-room-surfaces.js';
import {greatHallFurniture,claretHallFurniture} from './great-hall-furniture.js';
import {buildTowerDiningRoom} from './tower-dining-room.js';
import {galleryHangings,curtainedWindows} from './tower-gallery-hangings.js';

const asset='./assets/great-hall-finishes.webp';
let finishes;
// Decode once. Each live room owns its own Texture so unloading one room never
// invalidates another. The simple colored surfaces also work if decoding fails.
export async function prepareGreatHall(){
  if(typeof Image!=='undefined')finishes??=new T.ImageLoader().loadAsync(asset).catch(()=>null);
  const picture=await finishes;
  return (group,b,p,room)=>buildGreatHall(group,b,p,room,picture);
}

const oak='#603f2e',deep='#39291e',molding='#7c5540',cream='#ece5d8';
const stone='#c8b79b',slate='#8a7b69',darkMetal='#3d352e',brass='#a3844e';
const plaster='#dfd6c7',glass='#dce7db';
const baseInk=['#853a46',oak,'#c9aa73',glass,'#714b32','#cbb595'];

export function buildGreatHall(group,b,p,room,picture){
  if(room.id==='tower-court-dining-room')return buildTowerDiningRoom(group,b,p);
  const claret=room.id==='tower-court-great-hall-claret';
  if(!claret&&room.id!=='tower-court-great-hall')return null;
  const k=campusRoomKit(group,b,p),{W,D,H}=k,drawn=[],uv=[];
  const makeWall=(x,z,angle)=>{
    const at=k.faceOnWall(x,z,angle);
    function box(u,y,n,w,h,d,c){b.box(...at(u,y,n),w,h,d,c,angle);}
    function segment(u1,y1,u2,y2,n,thick,deep,col){
      const du=u2-u1,dy=y2-y1;
      b.box(...at((u1+u2)/2,(y1+y2)/2,n),Math.hypot(du,dy),thick,deep,col,angle,0,Math.atan2(dy,du));
    }
    return {angle,at,box,segment};
  };
  function patterned(points,tile,u0=0,v0=0,u1=1,v1=1){
    if(!picture){k.face(...points,baseInk[tile]);return;}
    const col=tile%3,row=Math.floor(tile/3),pad=.004;
    for(const [idx,s,t] of [[0,u0,v0],[1,u1,v0],[2,u1,v1],[0,u0,v0],[2,u1,v1],[3,u0,v1]]){
      drawn.push(...points[idx]);uv.push((col+pad+s*(1-2*pad))/3,1-(row+1-pad-t*(1-2*pad))/2);
    }
  }
  function tile(wall,u1,u2,y1,y2,n,id,...crop){
    patterned([wall.at(u1,y1,n),wall.at(u2,y1,n),wall.at(u2,y2,n),wall.at(u1,y2,n)],id,...crop);
  }
  function panel(w,l,r,bottom,top,n=0){
    const columns=Math.ceil((r-l)/2.1),rows=Math.ceil((top-bottom)/1.55);
    for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
      const step=(r-l)/columns,rise=(top-bottom)/rows;
      tile(w,l+i*step,l+(i+1)*step,bottom+j*rise,bottom+(j+1)*rise,n+.068,1);
    }
    w.box((l+r)/2,bottom+.076,n+.070,r-l,.152,.09,deep);
    w.box((l+r)/2,top,n+.080,r-l+.018,.10,.105,molding);
  }
  function band(w,l,r,y,h,n,id){
    const count=Math.max(1,Math.ceil((r-l)/1.8));
    for(let j=0;j<count;j++)tile(w,l+(r-l)*j/count,l+(r-l)*(j+1)/count,y,y+h,n,id);
  }
  function window(w,u,width,count){
    const sill=.23,top=H-.46,main=H*.67,transom=H*.77,sw=width/count;
    w.box(u,(top+sill)/2,.09,width+.24,top-sill+.21,.17,slate);
    for(let j=0;j<count;j++){
      const center=u-width/2+(j+.5)*sw,left=center-sw/2+.045,right=center+sw/2-.045;
      tile(w,left,right,sill,main,.181,3);
      // Long casement below the heraldic lights has clear leaded quarries.
      tile(w,left,right,sill,1.98,.184,3,0,0,1,.38);
      w.box(center,1.98,.22,sw,.087,.115,stone);
      for(const v of [main,transom])w.box(center,v,.226,sw,.105,.13,stone);
      for(const x of [center-sw*.25,center+sw*.25]){
        tile(w,x-sw*.205,x+sw*.205,main+.06,top-.05,.183,3,0,.05,1,.25);
        w.box(x,(main+top)/2,.224,.024,top-main,.04,'#746f60');
      }
      w.box(center,(main+top)/2,.226,.07,top-main,.105,stone);
      // The ogee cusps are in the cast stone above the middle stained lights.
      const y=main-.43,hw=sw*.46;
      for(const side of [-1,1]){
        let last=[center+side*hw,main+.014];
        for(const [dx,dy] of [[.94,-.45],[.80,-.62],[.61,-.66],[.48,-.59],[.35,-.70],[.26,-.86],[0,-1.06]]){
          const next=[center+side*hw*dx,main+(main-y)*dy];
          w.segment(...last,...next,.258,.047,.09,slate);last=next;
        }
      }
      for(const x of [left-.045,right+.045]){
        w.box(x,(top+sill)/2,.221,.092,top-sill+.08,.14,stone);
        w.box(x,(top+sill)/2,.301,.031,top-sill+.07,.035,'#d1bea3');
      }
    }
    for(const y of [sill,top])w.box(u,y,.24,width+.24,.116,.24,stone);
  }

  // Daylight from the long window wall and reflected light off the plaster
  // also reach the galleries below the ceiling. Both renderers use these lights.
  const bounce=new T.HemisphereLight('#eef4ff','#ede7e0',1.44);
  const diffuse=new T.DirectionalLight('#edf1ff',.76);
  diffuse.position.set(W,H*.74,-2);diffuse.target.position.set(-W,1.85,1);
  group.add(bounce,diffuse,diffuse.target);
  timberFloor(group,2*W,2*D,'#c39970');
  k.rear(2*W,H,cream);b.box(0,H/2,-D,2*W,H,.095,cream);
  for(const side of [-1,1])b.box(side*W,H/2,0,.1,H,2*D,cream);
  b.box(0,H+.04,0,2*W,.08,2*D,plaster);
  // A flat ceiling with deep paired square plaster ribs, above the dark
  // galleries. The original room has one great central corona, not timber trusses.
  for(const x of [-W+.26,-W*.44,-W*.33,W*.33,W*.44,W-.26]){
    b.box(x,H-.12,0,.18,.28,2*D,cream);b.box(x,H-.24,0,.22,.07,2*D,'#e8dfd0');
  }
  for(const z of [-D+.25,-D*.49,-D*.37,D*.37,D*.49,D-.25]){
    b.box(0,H-.122,z,2*W,.275,.177,cream);b.box(0,H-.243,z,2*W,.065,.22,'#e8dfd0');
  }
  for(const sign of [-1,1]){
    b.box(sign*(W-.09),H-.085,0,.20,.19,2*D,cream);
    b.box(0,H-.085,sign*(D-.09),2*W,.19,.20,cream);
  }
  const hearth=makeWall(-W,0,Math.PI/2),lake=makeWall(W,0,-Math.PI/2);
  panel(hearth,-D,D,0,H*.695);panel(lake,-D,D,0,H*.695);
  for(const s of [-1,1])window(hearth,s*3.62,1.95,2);
  for(const [center,width,count] of [[-4.18,2.45,2],[0,3.38,3],[4.18,2.45,2]]){
    window(lake,center,width,count);
    if(claret)curtainedWindows(k,lake,center,width,H);
  }

  // The two end galleries have three open bays above an oak-fronted arcade.
  // Their shallow upper ledges are scenery. The ground-floor aisles remain walkable.
  for(const sign of [-1,1]){
    const z=sign*D,dir=sign<0?0:Math.PI,back=makeWall(0,z,dir),front=makeWall(0,z-sign*1.56,dir);
    const limit=W-.20,bay=2*limit/3,ledge=H*.43,railTop=ledge+.83;
    const threshold=.72;
    for(const [l,r] of [[-W,-threshold],[threshold,W]])panel(back,l,r,0,ledge);
    if(sign<0){
      back.box(0,1.08,.078,1.43,2.16,.06,'#30291f');
      for(const sx of [-1,1]){
        back.box(sx*.24,.89,.122,.46,1.64,.042,'#694c3e');
        back.box(sx*.24,1.19,.161,.31,.73,.025,'#a99e87');
        back.box(sx*.24,1.19,.177,.029,.73,.025,oak);
        back.box(sx*.24,1.15,.18,.31,.032,.03,oak);
      }
      for(const sx of [-1,1])back.segment(sx*.50,1.66,0,1.99,.138,.045,.055,molding);
    }
    back.box(0,(ledge+2.2)/2,.065,threshold*2,ledge-2.2,.12,oak);
    for(const u of [-threshold,threshold])back.box(u,1.11,.12,.12,2.22,.2,molding);
    back.box(0,2.21,.13,1.59,.16,.21,molding);
    b.box(0,ledge,sign*(D-.79),2*limit,.19,1.58,deep);
    front.box(0,ledge+.07,.033,2*limit,.19,.21,deep);
    front.box(0,(railTop+ledge)/2,-.045,2*limit,railTop-ledge,.13,oak);
    tile(front,-limit,limit,ledge-.19,ledge+.03,.15,4,0,0,1,1);
    for(let i=0;i<3;i++){
      const left=-limit+i*bay,right=left+bay;
      tile(front,left,right,ledge+.12,railTop,.059,1,0,0,1,.52);
      band(front,left,right,railTop-.04,.10,.11,4);
      band(front,left,right,H-.57,.13,.065,4);
    }
    for(const u of [-limit+.19,-limit+bay-.24,-limit+bay+.24,limit-bay-.24,limit-bay+.24,limit-.19]){
      const [x,,cz]=front.at(u,0,0),height=ledge-.22;
      b.round(x,height*.5,cz,.49,height,.49,stone);
      b.round(x,.095,cz,.54,.19,.54,slate);
      for(const y of [.43,.88,1.37,1.88,height-.11])b.round(x,y,cz,.496,.015,.496,'#a89781');
      b.round(x,height-.07,cz,.57,.16,.57,stone);
      front.box(u,ledge-.12,.025,.47,.27,.46,molding);
      const f=front.at;
      for(const s of [-1,1]){
        const center=u+s*.146,base=ledge+.11;
        k.face(f(center-.063,base+.025,.248),f(center+.063,base+.025,.248),
          f(center+.054,base-.094,.248),f(center,base-.153,.248),'#ad8b55');
        k.face(f(center-.044,base+.008,.251),f(center+.047,base+.008,.251),
          f(center+.035,base-.083,.251),f(center,base-.12,.251),'#627674');
      }
      front.box(u,(H+railTop)/2-.20,-.015,.31,H-railTop-.38,.19,oak);
      for(const side of [-1,1])front.box(u+side*.13,(H+railTop)/2-.20,.096,.029,H-railTop-.38,.037,molding);
      k.solid(x,cz,.49,.49);
    }
    for(const u of [-W*.60,W*.60]){
      back.box(u,.26,.32,2.51,.43,.53,oak);
      back.box(u,.47,.32,2.40,.105,.46,'#a64742');
      back.box(u,.73,.16,2.40,.50,.13,'#a04843');
      const [x,,cz]=back.at(u,0,.31);k.solid(x,cz,2.50,.50);
    }
    // Set back the small upper-gallery double doors. Their glazing can be seen
    // between the central piers above the carved rail in the axial photograph.
    back.box(0,ledge+1.17,.055,2.21,2.28,.09,cream);
    back.box(0,ledge+.97,.113,1.74,1.88,.08,oak);
    for(const sx of [-1,1]){
      back.box(sx*.39,ledge+1.31,.172,.64,.72,.026,'#c3b7a0');
      back.box(sx*.39,ledge+1.31,.196,.030,.73,.035,oak);
      back.box(sx*.39,ledge+1.31,.195,.63,.036,.034,oak);
      back.box(sx*limit*.365,(H+ledge)/2,.32,.13,H-ledge-.3,.61,cream);
    }
    front.box(0,H-.44,.008,2*limit,.14,.15,oak);
    if(claret&&sign<0)galleryHangings(k,back,front,ledge);
    for(const v of [0,-3.6,3.6]){
      back.box(v,H-.38,.28,.74,.044,.065,'#62574b');
      for(const dx of [-.22,.22])back.box(v+dx,H-.44,.29,.086,.11,.094,'#d7c297');
    }
  }
  makeFireplace(hearth,H,k,tile,band);
  makeCorona(b,H);
  if(claret){
    const halfWidth=.76;
    k.floor(0,0,halfWidth*2+.10,2*D-.24,'#6f392f',.012);
    for(let z=-D+.12;z<D-.2;z+=2.08){
      const end=Math.min(z+2.08,D-.12);
      patterned([[-halfWidth,.018,end],[halfWidth,.018,end],[halfWidth,.018,z],[-halfWidth,.018,z]],0);
    }
    claretHallFurniture(k);
  }else{
    for(const x of [-3.64,3.64])for(const z of [-4.15,0,4.15]){
      const hw=1.99,hd=1.78;patterned([[x-hw,.014,z+hd],[x+hw,.014,z+hd],[x+hw,.014,z-hd],[x-hw,.014,z-hd]],0);
    }
    greatHallFurniture(k);
  }
  if(drawn.length){
    const map=new T.Texture(picture);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true;
    addSurface(group,claret?'Oak galleries, memorial and axial carpet runner':'Hand-drawn oak, tracery, memorial tablet and six carpets',drawn,uv,new T.MeshLambertMaterial({map,side:T.DoubleSide}));
  }
  return k.finish();
}

function makeFireplace(w,H,k,tile,band){
  const b=k.b,top=H-.18,cap=top-.32,fireW=1.91,inner=2.19,half=2.57;
  // Cast-stone overmantel, scroll-shaped black hood, freestanding twin urns,
  // gold memorial tablet and two narrow canopied niches as seen in 2024/25.
  w.box(0,top/2,.18,half*2,top,.38,stone);
  for(let j=1;j<8;j++){
    const y=j*.66;
    w.box(0,y,.377,half*2,.014,.012,'#ad9c82');
    for(let i=-2;i<3;i++)w.box(i+(j%2?.50:.06),y-.324,.378,.012,.64,.014,'#b2a289');
  }
  w.box(0,.05,.49,3.07,.10,1.0,slate);
  w.box(0,.59,.44,fireW+.2,1.18,.10,'#222622');
  w.box(0,.66,.499,fireW-.15,1.02,.024,'#36352f');
  for(const s of [-1,1]){
    w.box(s*(fireW/2+.072),.64,.49,.19,1.20,.28,stone);
    w.box(s*(fireW/2-.10),.61,.548,.071,1.06,.045,'#686357');
    w.box(s*(fireW/2-.46),.61,.551,.034,1.06,.04,'#9a8a68');
  }
  w.box(0,.155,.551,fireW-.17,.057,.05,brass);
  w.box(0,1.16,.545,fireW-.04,.080,.07,brass);
  w.box(0,1.34,.48,fireW+.20,.29,.21,'#313531');
  w.box(0,1.50,.44,fireW+.27,.058,.13,'#777366');
  w.box(0,1.72,.44,inner+.07,.16,.15,'#d1c2a7');
  const low=1.96,hi=cap-1.02;
  w.box(0,(low+hi)/2,.39,1.68,hi-low+.08,.11,'#bcaa86');
  tile(w,-.80,.80,low,hi,.45,2);
  for(const s of [-1,1]){
    const u=s*1.83;
    for(const ofs of [-.46,-.35,.35,.46]){
      w.box(u+ofs,top/2,.413,.083,top,.142,'#cfbda0');
      w.box(u+ofs,.15,.45,.118,.30,.19,'#bca88c');
    }
    w.box(u,top*.72,.41,.56,1.58,.14,'#968369');
    w.box(u,top*.73,.50,.33,1.15,.06,'#4e5044');
    const [x,y,z]=w.at(u,top*.72,.55);
    const robe=new T.ConeGeometry(.116,.78,9).toNonIndexed();
    b.shape(robe,x,y-.025,z,1,1,1,'#a68a54');robe.dispose();
    b.round(x,y+.38,z,.13,.18,.128,'#d2b17e');
    w.box(u,top*.61,.50,.37,.11,.22,'#c2af8d');
    tile(w,u-.28,u+.28,top*.80,cap,.55,5);
  }
  band(w,-half,half,cap-.62,.65,.53,5);
  for(let j=0;j<13;j++){
    const u=-half+.15+j*((half*2-.30)/12);
    w.box(u,cap-.32,.56,.068,.64,.082,'#dfceb2');
    w.box(u,cap-.66,.55,.086,.10,.10,'#c1ad8d');
  }
  for(const [y,width,color] of [[top-.22,.10,'#c7b798'],[top-.09,.13,'#dfcdb0'],[top,.10,stone]])
    w.box(0,y,.40,half*2+.10,width,.28,color);
  // Lathed porcelain silhouettes include the neck, flared lip and foot.
  const profile=[[.00,.105],[.07,.15],[.11,.12],[.18,.15],[.29,.186],[.44,.178],[.54,.141],[.63,.075],[.73,.066],[.78,.103],[.795,.10]];
  const vase=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),16).toNonIndexed();
  for(const s of [-1,1]){
    const [x,,z]=w.at(s*2.20,0,.78);
    b.round(x,.071,z,.42,.14,.42,deep);b.shape(vase,x,.14,z,1.24,1.40,1.24,'#294b76');
    for(const [du,dy] of [[0,.68],[-.065,.70],[.059,.75],[-.015,.79],[.034,.62]]){
      const [xx,,zz]=w.at(s*2.20+du,0,1.001);b.round(xx,dy,zz,.035,.033,.024,'#d3dcdf');
    }
    k.solid(x,z,.46,.46);
  }vase.dispose();
  const [cx,,cz]=w.at(0,0,.49);k.solid(cx+.005,cz,.986,3.07);
}

function makeCorona(b,H){
  const ring=H-.86,radius=1.71,n=12,centerHeight=H-.27;
  function rod(a,c,thick,color){
    const av=new T.Vector3(...a),bv=new T.Vector3(...c),delta=bv.clone().sub(av);
    const matrix=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
    const euler=new T.Euler().setFromQuaternion(matrix,'YXZ'),mid=av.add(bv).multiplyScalar(.5);
    b.box(mid.x,mid.y,mid.z,thick,delta.length(),thick,color,euler.y,euler.x,euler.z);
  }
  b.round(0,H-.06,0,.32,.10,.32,darkMetal);
  b.round(0,(H+ring)/2,0,.027,H-ring,.027,darkMetal);
  const pos=(angle,y,r=radius)=>[r*Math.cos(angle),y,r*Math.sin(angle)];
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,c=(i+1)*2*Math.PI/n,arc=(a+c)/2;
    const [x,,z]=pos(a,ring);
    for(const [offset,thick] of [[0,.065],[-.15,.051]]){
      rod(pos(a,ring+offset),pos(arc,ring+offset-.052,radius*.974),thick,darkMetal);
      rod(pos(arc,ring+offset-.052,radius*.974),pos(c,ring+offset),thick,darkMetal);
    }
    for(let j=0;j<3;j++){
      const p=a+(c-a)*j/3,q=a+(c-a)*(j+1)/3;
      rod(pos(p,ring-.044,radius*.98),pos((p+q)/2,ring-.104,radius*.97),.018,brass);
      rod(pos((p+q)/2,ring-.104,radius*.97),pos(q,ring-.044,radius*.98),.018,brass);
    }
    b.round(x,ring-.13,z,.069,.32,.069,darkMetal);
    b.round(x,ring-.39,z,.050,.25,.050,darkMetal);
    b.round(x,ring-.60,z,.14,.23,.14,'#fffdf4');
    b.round(x,ring-.475,z,.145,.047,.145,'#736152');
    if(i%3===0){rod(pos(a,ring+.025),[0,centerHeight,0],.029,darkMetal);rod(pos(a,ring-.09),[0,ring-.17,0],.029,darkMetal);}
  }
}
