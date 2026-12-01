// Two independent visitor studies after alum photographs. Their dimensions,
// furniture spacing and door positions are illustrative. No room number or
// correspondence with another Beebe interior is established by these views.
import * as T from './vendor/three.module.min.js';
import {Batch} from './landscape-kit.js';
import {grandPiano} from './parlor-furniture.js';

const sphere=new T.SphereGeometry(.5,12,8).toNonIndexed();
const plaster='#e8e3d4',cream='#eee8d8',burgundy='#633038';
function surface(group,batch,map,name){
  const mesh=batch.mesh(group,map);mesh.name=name;return mesh;
}
function carpet(group,p,corridor){
  // Small flecks belong to the woven ground inside each tile. The two muted
  // cranberry squares repeat as a physical check at walking scale.
  const n=64,rgba=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(y*n+x)*4,d=((x*73+y*19+x*y*11)%17-8)*.63;
    const c=corridor?((x<n/2)===(y<n/2)?[137,77,78]:[117,66,74]):[183,130,120];
    for(let k=0;k<3;k++)rgba[i+k]=c[k]+d+(y%2?.9:-.9);rgba[i+3]=255;
  }
  const tex=new T.DataTexture(rgba,n,n);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  const {width:w,depth:d}=p,ground=new Batch(),tile=corridor?.78:1.04;
  ground.quad([-w/2,.004,d/2],[w/2,.004,d/2],[w/2,.004,-d/2],[-w/2,.004,-d/2],'#ffffff',
    [[0,0],[w/tile,0],[w/tile,d/tile],[0,d/tile]]);
  surface(group,ground,tex,'Beebe · '+(corridor?'cranberry checker carpet':'dusty rose carpet'));
}
function shell(b,p,doorHalf,wall,base){
  const {width:w,depth:d,height:h}=p;
  for(const s of [-1,1]){
    b.box(s*w/2,h/2,0,.10,h,d,wall);
    b.box(s*(w/2-.065),.09,0,.039,.18,d,base);
    const span=w/2-doorHalf;
    b.box(s*(doorHalf+span/2),h/2,d/2,span,h,.1,wall);
    b.box(s*(doorHalf+.044),1.092,d/2,.089,2.19,.16,cream);
  }
  b.box(0,h/2,-d/2,w,h,.10,wall);
  b.box(0,.09,-d/2+.068,w,.18,.038,base);
  b.box(0,(h+2.16)/2,d/2,2*doorHalf,h-2.16,.10,wall);
  b.box(0,2.195,d/2,2*doorHalf+.18,.108,.155,cream);
  b.box(0,h+.025,0,w,.05,d,'#e5e2d8');
}
function corridor(group,b,p,doorHalf){
  carpet(group,p,true);shell(b,p,doorHalf,'#ecdfc9','#c8bca7');
  const {width:w,depth:d,height:h}=p;
  // The modeled panel count illustrates the apparent depth of the hallway.
  // The side doors are closed scenery within this independent view.
  for(const [s,z] of [[-1,d*.28],[1,d*.13],[-1,-d*.06],[1,-d*.22]]){
    const plane=s*(w/2-.072);
    b.box(plane,1.068,z,.042,2.136,.90,burgundy);
    for(const j of [-1,1])b.box(plane-s*.03,1.072,z+j*.484,.071,2.145,.093,cream);
    b.box(plane-s*.031,2.19,z,.068,.107,1.064,cream);
    b.box(plane-s*.036,1.01,z-.34,.034,.20,.065,'#aba696');
    b.box(plane-s*.085,1.02,z-.29,.082,.033,.125,'#9a9b91');
  }
  b.box(0,1.085,-d/2+.072,.94,2.17,.042,burgundy);
  for(const sign of [-1,1])b.box(sign*.508,1.09,-d/2+.103,.086,2.18,.084,cream);
  b.box(0,2.215,-d/2+.10,1.095,.103,.081,cream);
  b.box(.35,1.01,-d/2+.12,.109,.043,.045,'#a3a196');
  // Rectangular lay-in luminaires within a light grey suspended-ceiling grid.
  const lights=new Batch(),n=Math.round(d/.63),step=d/n;
  for(let j=0;j<n;j++){
    const z=-d/2+(j+.5)*step;
    for(let col=0;col<3;col++){
      const lit=col===1&&(j%7===2||j%7===3);
      const x=(col-1)*w/3;
      b.box(x,h-.040,z,w/3-.020,.041,step-.016,lit?'#a8aaa0':j%3===1?'#d0cfca':'#d7d5cf');
      if(lit){
        const l=x-w/6+.038,r=x+w/6-.038,yy=h-.064,t=z-step/2+.019,bt=z+step/2-.019;
        lights.quad([l,yy,t],[r,yy,t],[r,yy,bt],[l,yy,bt],'#fffcea');
      }
    }
  }
  const luminous=lights.mesh(group);luminous.material.dispose();
  luminous.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  luminous.name='Beebe · illuminated ceiling panels';
  // The flush wall mirror catches the opposite cream wall and burgundy door.
  const mirrorZ=d*.115,x=w/2;
  b.box(x-.083,1.49,mirrorZ,.048,.99,.73,'#80766b');
  b.box(x-.112,1.49,mirrorZ,.012,.944,.683,'#b2b9b0');
  b.box(x-.126,1.44,mirrorZ+.20,.008,.73,.115,'#b79b96');
  b.box(x-.130,1.72,mirrorZ-.11,.006,.042,.34,'#d6d8cb');
  // Brushed-metal drinking fountain near the far end on the right.
  const z=-d*.345;
  b.box(x-.19,.66,z,.32,.37,.42,'#929a98');
  b.box(x-.245,.836,z,.41,.08,.46,'#c2c9c3');
  b.box(x-.282,.88,z,.31,.019,.355,'#a7b1ac');
  b.round(x-.248,.895,z,.047,.009,.047,'#697672');
  b.box(x-.395,.739,z,.031,.068,.179,'#626e69');
  b.box(x-.177,.92,z+.133,.043,.095,.050,'#c4c9c1');
  return [[x-.454,z-.245,x-.04,z+.245]];
}

function botanicalFabric(){
  // A small original two-colour sprig repeat; it conveys the scale and palette
  // of the upholstery without reproducing a manufacturer's textile design.
  const n=96,rgba=new Uint8Array(n*n*4);
  const leaves=[[-.16,-.04,.12,.044,-.68],[-.07,-.15,.099,.048,.73],[.072,.08,.117,.051,-.72],[.158,.19,.085,.045,.83]];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let u=x/n-.5,v=y/n-.5;const check=(((x/48)|0)+((y/48)|0))%2;
    u=((u*2+1)%1)-.5;v=((v*2+1)%1)-.5;if(check)u=-u;
    let color=[143,101,118];
    if(Math.abs(u-.48*v)<.022&&Math.abs(v)<.35)color=[118,95,93];
    for(const [cx,cy,sx,sy,a] of leaves){
      const dx=u-cx,dy=v-cy,c=Math.cos(a),s=Math.sin(a);
      if(((dx*c+dy*s)/sx)**2+((dy*c-dx*s)/sy)**2<1)color=[176,143,133];
    }
    for(let j=0;j<4;j++){
      const dx=u+.115+.044*Math.cos(j*Math.PI/2),dy=v+.282+.051*Math.sin(j*Math.PI/2);
      if((dx/.052)**2+(dy/.065)**2<1)color=[198,150,155];
    }
    const i=4*(y*n+x),noise=((x*39+y*71+x*y*3)%11-5)*.7;
    for(let k=0;k<3;k++)rgba[i+k]=color[k]+noise;rgba[i+3]=255;
  }
  const tex=new T.DataTexture(rgba,n,n);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}

function commonRoom(group,b,p,doorHalf){
  carpet(group,p,false);shell(b,p,doorHalf,plaster,'#baac95');
  const {width:w,depth:d,height:h}=p,fabric=new Batch(),solids=[];
  const creamBeam='#e0d8c6',fitting='#363936',perimeter=w/2;
  for(const side of [-1,1]){
    b.box(side*(perimeter-.098),h-.13,0,.16,.24,d,creamBeam);
    b.box(side*(perimeter-.126),h-.23,0,.20,.065,d,cream);
    b.box(0,h-.13,side*(d/2-.096),w,.24,.16,creamBeam);
  }
  for(const x of [-w/4,w/4]){
    b.box(x,h-.09,0,.19,.18,d,creamBeam);
    b.box(x,h-.174,0,.228,.075,d,cream);
  }
  for(let j=-2;j<=2;j++){
    const z=j*d/5;b.box(0,h-.12,z,w,.19,.174,creamBeam);b.box(0,h-.201,z,w,.048,.207,cream);
  }
  for(const x of [-w*.235,w*.235])for(const z of [-d*.33,0,d*.33]){
    b.round(x,h-.14,z,.19,.053,.19,fitting);
    b.round(x,h-.36,z,.030,.43,.030,fitting);
    b.round(x,h-.56,z,.134,.092,.134,fitting);
    b.shape(sphere,x,h-.728,z,.329,.357,.329,'#fff8de');
  }
  // Soft daylight in a polygonal bay. Its position within this independent
  // room is illustrative; the image cannot identify a numbered living room.
  for(const [x,yaw,width] of [[-1.36,-.31,.83],[0,0,1.91],[1.36,.31,.83]]){
    const z=-d/2+.2+(x===0?0:.133);
    b.box(x,1.86,z,width+.13,2.12,.092,cream,yaw);
    b.box(x,1.88,z+.058,width-.038,1.94,.035,'#8caaa6',yaw);
    b.box(x,1.88,z+.087,.048,1.96,.035,cream,yaw);
    b.box(x,1.80,z+.087,width,.067,.037,cream,yaw);
    b.box(x,.79,z+.095,width+.18,.097,.21,'#d1c6ad',yaw);
  }
  const upholstery=(px,pz,yaw,lw,lz)=>[px+Math.cos(yaw)*lw+Math.sin(yaw)*lz,pz-Math.sin(yaw)*lw+Math.cos(yaw)*lz];
  function seat(px,pz,yaw,width,mode){
    const seats=width>1.1?2:1,solid=mode==='dark'?'#5c5653':mode==='blue'?'#708a9c':'#a77e92';
    const local=(u,y,v)=>{const [x,z]=upholstery(px,pz,yaw,u,v);return [x,y,z];};
    const part=(u,y,v,sw,sh,sd,c)=>b.box(...local(u,y,v),sw,sh,sd,c,yaw);
    const quilt=(l,r,lo,hi,v)=>{
      fabric.quad(local(l,lo,v),local(r,lo,v),local(r,hi,v),local(l,hi,v),'#ffffff',
        [[0,0],[(r-l)/.48,0],[(r-l)/.48,(hi-lo)/.48],[0,(hi-lo)/.48]]);
    };
    for(const a of [-1,1])for(const c of [-1,1])part(a*(width/2-.15),.082,c*.31,.102,.165,.10,'#67574c');
    part(0,.296,0,width-.05,.38,.83,solid);part(0,.64,-.351,width-.12,.69,.171,solid);
    for(let j=0;j<seats;j++){
      const cw=(width-.29)/seats,u=-width/2+.145+(j+.5)*cw;
      part(u,.478,.035,cw-.019,.165,.63,solid);
      part(u,.714,-.265,cw-.019,.44,.10,solid);
      if(mode==='floral'){
        quilt(u-cw/2+.019,u+cw/2-.019,.517,.919,-.208);
        quilt(u-cw/2+.015,u+cw/2-.015,.407,.55,.353);
        const l=u-cw/2+.019,r=u+cw/2-.019;
        fabric.quad(local(l,.562,.35),local(r,.562,.35),local(r,.562,-.220),local(l,.562,-.220),'#ffffff',
          [[0,0],[(r-l)/.48,0],[(r-l)/.48,1.2],[0,1.2]]);
      }
      if(mode==='blue')for(let t=-cw/2+.048;t<cw/2;t+=.091){
        part(u+t,.716,-.210,.028,.422,.011,'#b2c0c1');
        part(u+t,.562,.037,.028,.009,.621,'#b2c0c1');
      }
    }
    for(const s of [-1,1]){
      const u=s*(width/2-.072);
      part(u,.515,.016,.146,.44,.88,solid);
      b.shape(sphere,...local(u,.735,.02),.183,.142,.883,solid,yaw);
    }
    const corners=[[-width/2,-.45],[width/2,-.45],[width/2,.48],[-width/2,.48]].map(([u,v])=>upholstery(px,pz,yaw,u,v));
    solids.push([Math.min(...corners.map(a=>a[0])),Math.min(...corners.map(a=>a[1])),Math.max(...corners.map(a=>a[0])),Math.max(...corners.map(a=>a[1]))]);
  }
  seat(-w*.295,-d*.316,.24,2.34,'dark');
  solids.push(grandPiano(b,w*.222,-d*.315,-.63));
  seat(-1.69,-.77,Math.PI*.39,2.12,'floral');
  seat(1.64,-.50,-Math.PI*.43,2.13,'floral');
  seat(-1.05,1.66,.58,.87,'blue');
  const ox=.90,oz=1.55;
  b.round(ox,.099,oz,.676,.19,.676,'#837b59');
  b.shape(sphere,ox,.241,oz,.849,.408,.849,'#93906a');
  b.round(ox,.314,oz,.831,.066,.831,'#999671');
  solids.push([ox-.42,oz-.42,ox+.42,oz+.42]);
  for(const [x,z,sw,sd] of [[-.016,-.75,1.16,.53],[-2.26,-2.35,1.18,.58]]){
    b.box(x,.415,z,sw,.082,sd,'#855f46');
    for(const u of [-1,1])for(const v of [-1,1])b.box(x+u*(sw/2-.084),.206,z+v*(sd/2-.076),.074,.412,.071,'#705238');
    solids.push([x-sw/2,z-sd/2,x+sw/2,z+sd/2]);
  }
  surface(group,fabric,botanicalFabric(),'Beebe · original violet and rose upholstery');
  return solids;
}

export function buildBeebeSharedStudy(group,b,p,study,doorHalf){
  return study==='corridor'?corridor(group,b,p,doorHalf):commonRoom(group,b,p,doorHalf);
}
