import * as T from './vendor/three.module.min.js';
import {Batch} from './landscape-kit.js';

// The College's photographs show two quite different equatorial refractors.
// https://www1.wellesley.edu/astronomy/whitin/fitzclark
// https://www1.wellesley.edu/astronomy/whitin/alvanclark
// The aperture and focal ratio set the scale of the visible optical train.
// The pointing, pier proportions, shutter position and finishes are modeled.
const brass='#bd8842', brassLight='#d1a055', brassDark='#845a2f';
const enamel='#254c7d', steelBlue='#2b486c';
const worldUp=new T.Vector3(0,1,0);

function join(b,a,c,dia,color,rectangular=false){
  const vector=new T.Vector3().subVectors(c,a),length=vector.length();
  if(length<.0001)return;
  const center=new T.Vector3().addVectors(a,c).multiplyScalar(.5);
  const q=new T.Quaternion().setFromUnitVectors(worldUp,vector.multiplyScalar(1/length));
  const rot=new T.Euler().setFromQuaternion(q,'YXZ');
  (rectangular?b.box:b.round)(center.x,center.y,center.z,dia,length,dia,color,rot.y,rot.x,rot.z);
}

function directionPoint(origin,direction,distance){
  return origin.clone().addScaledVector(direction,distance);
}

function drum(batch,b,r,spring,large){
  // Leave a full-width portal through the drum at +z. All other sides are a
  // continuous ring; the other rooms on this page are hidden behind the lining.
  const doorWidth=1.46,cut=Math.asin(doorWidth/(2*r)),bottom=.006;
  const point=(a,y,rad=r)=>[Math.sin(a)*rad,y,Math.cos(a)*rad];
  const floor=large?'#9c7051':'#8d745e';
  const layers=[
    [0,.11,'#62594e'],[.11,spring-.50,large?'#934e48':'#9d423d'],
    [spring-.50,spring-.45,'#7b413d'],[spring-.45,spring-.17,'#d7cec2'],
    [spring-.17,spring-.105,'#868b7f'],[spring-.105,spring-.057,'#575f5d'],
    [spring-.057,spring,'#a9aba0']
  ];
  const segments=36;
  for(let i=0;i<segments;i++){
    const a=cut+(2*Math.PI-2*cut)*i/segments,c=cut+(2*Math.PI-2*cut)*(i+1)/segments;
    for(const [low,high,color] of layers){
      batch.quad(point(a,low),point(c,low),point(c,high),point(a,high),color);
    }
    batch.tri([0,bottom,0],point(c,bottom),point(a,bottom),floor);
  }
  batch.tri([0,bottom,0],point(cut,bottom),point(-cut,bottom),floor);
  // Continuous wood floor and divided sash in designLAB's restored 12-inch room.
  // Use short strips inside the circular floor and a tangent window facing inward.
  if(large){
    for(let z=-r+.15;z<r-.09;z+=.17){
      const x=Math.sqrt(Math.max(0,(r-.022)**2-z*z));
      if(x>0)batch.quad([-x,.009,z],[x,.009,z],[x,.009,z+.008],[-x,.009,z+.008],'#7b5840');
    }
    const angle=.84*Math.PI,rad=r-.075,span=1.15,bottom=.48,top=spring-.49;
    const onWall=(x,y,forward=0)=>[Math.sin(angle)*(rad-forward)+Math.cos(angle)*x,y,Math.cos(angle)*(rad-forward)-Math.sin(angle)*x];
    const band=(x1,y1,x2,y2,col,offset)=>batch.quad(onWall(x1,y1,offset),onWall(x2,y1,offset),onWall(x2,y2,offset),onWall(x1,y2,offset),col);
    band(-span/2-.07,bottom-.074,span/2+.07,top+.047,'#6b4438',.04);
    band(-span/2,bottom,span/2,top,'#bbc7bf',.05);
    for(let c=1;c<5;c++)band(-span/2+c*span/5-.012,bottom,-span/2+c*span/5+.012,top,'#695f56',.057);
    for(let row=1;row<5;row++)band(-span/2,bottom+(top-bottom)*row/5-.012,span/2,bottom+(top-bottom)*row/5+.012,'#695f56',.057);
  }
  const flatZ=r*Math.cos(cut),doorTop=2.07;
  batch.quad([-doorWidth/2,doorTop,flatZ],[doorWidth/2,doorTop,flatZ],[doorWidth/2,spring,flatZ],[-doorWidth/2,spring,flatZ],'#d3cfb9');
  const jamb='#9d947d';
  for(const x of [-doorWidth/2,doorWidth/2]){
    b.box(x,doorTop/2,flatZ+.035,.075,doorTop,.10,jamb);
  }
  b.box(0,doorTop+.035,flatZ+.035,doorWidth+.08,.07,.10,jamb);
  // A flush transition to the circulation hall across the short circular chord.
  b.box(0,-.018,(r+flatZ)/2,doorWidth,.043,r-flatZ+.15,floor);
}

function dome(group,b,r,spring,rise,azimuth,large){
  const panels=new Batch(),sky=new Batch(),c=Math.cos(azimuth),s=Math.sin(azimuth);
  const slit=Math.asin((large?.52:.43)/r),openEnd=Math.PI*7/12;
  // The aperture is a parallel-sided strip across the crown, as in the
  // college photographs. Parameterising about its cross-axis keeps its width
  // constant at every position along the arc.
  const where=(theta,lat,inset=0)=>{
    const forward=Math.cos(theta)*Math.cos(lat),side=Math.sin(lat),radius=r-inset;
    return [(c*forward-s*side)*radius,spring+(rise-inset)*Math.sin(theta)*Math.cos(lat),(s*forward+c*side)*radius];
  };
  const latitude=[];
  for(let i=0;i<=9;i++)latitude.push(-Math.PI/2+(Math.PI/2-slit)*i/9);
  latitude.push(slit);
  for(let i=1;i<=9;i++)latitude.push(slit+(Math.PI/2-slit)*i/9);
  const steps=24,lid=large?['#d5d4cd','#d8d5cd','#d1cfc8']:['#dfdac7','#dcd9c6','#dedac7'];
  for(let j=0;j<steps;j++){
    const a=Math.PI*j/steps,e=Math.PI*(j+1)/steps;
    for(let i=0;i<latitude.length-1;i++){
      const f=latitude[i],g=latitude[i+1],open=i===9&&a<openEnd-.00001;
      const patch=open?sky:panels;
      const color=open?['#a3c7db','#96bdd7','#8fb9d5'][Math.min(2,Math.floor(j/5))]:lid[(i+Math.floor(j/6))%3];
      patch.quad(where(a,f),where(e,f),where(e,g),where(a,g),color);
    }
    if(a<openEnd-.00001){
      for(const side of [-1,1]){
        const u=side*slit;
        panels.quad(where(a,u-.011,.028),where(e,u-.011,.028),where(e,u+.011,.028),where(a,u+.011,.028),'#807f73');
      }
    }
  }
  // Radial framing, with ends cut away where each rib meets the open slit.
  const shell=(phi,angle,inset)=>{
    const k=Math.cos(angle);
    return [(r-inset)*Math.sin(phi)*k,spring+(rise-inset)*Math.sin(angle),(r-inset)*Math.cos(phi)*k];
  };
  const ribCount=large?24:16;
  for(let i=0;i<ribCount;i++){
    const phi=i*2*Math.PI/ribCount;
    for(let j=0;j<9;j++){
      const low=j*Math.PI/18,high=(j+1)*Math.PI/18,mid=(low+high)/2;
      const along=(Math.sin(phi)*c+Math.cos(phi)*s)*Math.cos(mid);
      const across=(-Math.sin(phi)*s+Math.cos(phi)*c)*Math.cos(mid);
      const theta=Math.atan2(Math.sin(mid),along);
      if(Math.abs(across)<Math.sin(slit)+.005&&theta<openEnd+.035)continue;
      const spread=Math.min(.09,.012/Math.max(.15,Math.cos(mid)));
      panels.quad(shell(phi-spread,low,.065),shell(phi-spread,high,.065),shell(phi+spread,high,.065),shell(phi+spread,low,.065),large?'#aaa18c':'#b1ab97');
    }
  }
  if(large){
    // The restored dome has an exposed turning rail and braced rib feet, with a
    // conspicuous handwheel seen in the public designLAB chamber photograph.
    const rim=(a,h,inset)=>[(r-inset)*Math.sin(a),h,(r-inset)*Math.cos(a)];
    for(let i=0;i<24;i++){
      const a=i*2*Math.PI/24,c=(i+1)*2*Math.PI/24;
      for(const [h,color,inset] of [[spring-.025,'#4b5456',.105],[spring+.21,'#929891',.17]]){
        panels.quad(rim(a,h,inset),rim(c,h,inset),rim(c,h+.046,inset),rim(a,h+.046,inset),color);
      }
      if(i%2===0){
        for(let j=0;j<3;j++){
          const lo=j*.13,hi=(j+1)*.13;
          for(const sign of [-1,1]){
            const l=a+sign*.018,h=a-sign*.018;
            panels.quad(shell(l-.006,lo,.10),shell(h-.006,hi,.10),shell(h+.006,hi,.10),shell(l+.006,lo,.10),'#94978d');
          }
        }
      }
    }
    const theta=3.52,center=new T.Vector3(...rim(theta,spring+.15,.23));
    const tangent=new T.Vector3(Math.cos(theta),0,-Math.sin(theta));
    const wheel=a=>center.clone().addScaledVector(tangent,.195*Math.cos(a)).addScaledVector(worldUp,.195*Math.sin(a));
    for(let i=0;i<12;i++){
      const a=2*Math.PI*i/12;
      join(b,wheel(a),wheel(a+2*Math.PI/12),.036,'#69716a',true);
      if(i%2===0)join(b,center,wheel(a),.019,'#777e75',true);
    }
  }
  drum(panels,b,r,spring,large);
  const walls=panels.mesh(group);walls.name='Whitin dome interior and shutter rails';
  const aperture=sky.mesh(group);aperture.name='Open observing slit';
  aperture.material.dispose();
  aperture.material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
}

function taperedPier(batch,fromWidth,toWidth,height,color,centerZ){
  const corners=(w,y)=>[[-w/2,y,centerZ-w/2],[w/2,y,centerZ-w/2],[w/2,y,centerZ+w/2],[-w/2,y,centerZ+w/2]];
  const bottom=corners(fromWidth,.14),top=corners(toWidth,height);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;batch.quad(bottom[i],bottom[j],top[j],top[i],color);
  }
  batch.quad(...top,color);
}

function settingCircle(batch,center,axis,radius){
  const side=new T.Vector3().crossVectors(axis,worldUp).normalize();
  const radial=new T.Vector3().crossVectors(side,axis).normalize();
  const pt=(angle,ring)=>center.clone().addScaledVector(side,Math.cos(angle)*ring).addScaledVector(radial,Math.sin(angle)*ring).toArray();
  for(let i=0;i<28;i++){
    const a=i*2*Math.PI/28,z=(i+1)*2*Math.PI/28;
    batch.quad(pt(a,radius*.63),pt(a,radius),pt(z,radius),pt(z,radius*.63),brassLight);
    batch.quad(pt(a,radius*.73),pt(a,radius*.95),pt(a+.024,radius*.95),pt(a+.024,radius*.73),'#5d4b38');
  }
}
function shutterBearing(center,axis,radius,spring,rise){
  // The equatorial mounting displaces the tube from the dome center. Aim the
  // opened shutter at the objective's actual intersection with the roof.
  const scale=radius/rise,cy=(center.y-spring)*scale,vy=axis.y*scale;
  const a=axis.x**2+vy**2+axis.z**2;
  const b=center.x*axis.x+cy*vy+center.z*axis.z;
  const d=center.x**2+cy**2+center.z**2-radius**2;
  const along=(-b+Math.sqrt(b*b-a*d))/a;
  return Math.atan2(center.z+along*axis.z,center.x+along*axis.x);
}
function refractor(group,b,large){
  const V=(x,y,z)=>new T.Vector3(x,y,z),pier=new Batch();
  const z=-.16,baseWidth=large?.91:.57,pierHeight=large?1.98:1.57;
  const pierMaterial=large?'#d2c8aa':'#315a8d';
  b.box(0,.08,z,baseWidth+.18,.16,baseWidth+.18,large?'#b3ac96':'#344e69');
  taperedPier(pier,baseWidth,baseWidth*.76,pierHeight,pierMaterial,z);
  b.box(0,pierHeight+.035,z,baseWidth*.89,.09,baseWidth*.89,large?'#8c8c7c':enamel);
  const axisBase=V(0,pierHeight+.04,z+.10);
  const equatorial=V(0,pierHeight+(large?.54:.37),z-(large?.42:.27));
  join(b,axisBase,equatorial,large?.35:.22,enamel);
  const shaft=V(1,.16,.04).normalize();
  const counter=directionPoint(equatorial,shaft,large?-.87:-.62);
  const pivot=directionPoint(equatorial,shaft,large?.46:.29);
  const dialAxis=V(.10,-.15,.98).normalize();
  const dial=equatorial.clone().addScaledVector(dialAxis,large?.22:.165);
  join(b,equatorial,dial,large?.38:.25,enamel);
  settingCircle(pier,dial.clone().addScaledVector(dialAxis,.004),dialAxis,large?.19:.124);
  if(!large){
    // Cast-blue pedestal with raised edges and the brass maker's plate seen in
    // the College's six-inch telescope portrait. No invented inscription.
    for(const s of [-1,1]){
      join(b,V(s*baseWidth*.45,.18,z+baseWidth*.492),V(s*baseWidth*.33,1.36,z+baseWidth*.38),.036,'#335e92',true);
      b.box(s*baseWidth*.22,1.23,z+baseWidth*.432,.052,.105,.015,'#224363',0,0,s*.19);
    }
    b.box(0,1.38,z+baseWidth*.423,.18,.096,.020,'#c0a16b');
    b.box(0,1.38,z+baseWidth*.445,.135,.051,.010,'#84704c');
  }else{
    // The stone pedestal has a pronounced foot and a flared dark cast fork.
    b.box(0,.26,z,baseWidth+.09,.24,baseWidth+.09,'#b5a998');
    for(const s of [-1,1]){
      join(b,V(s*.29,pierHeight+.05,z+.22),V(s*.23,pierHeight+.27,z+.06),.10,steelBlue,true);
      join(b,V(s*.23,pierHeight+.27,z+.06),V(s*.12,pierHeight+.49,z-.33),.085,enamel,true);
    }
  }
  join(b,counter,pivot,large?.12:.076,'#797d73');
  for(const [p,q,d,col] of [[-.12,.20,large?.47:.31,enamel],[-.29,-.21,large?.34:.22,brassDark]]){
    join(b,directionPoint(equatorial,shaft,p),directionPoint(equatorial,shaft,q),d,col);
  }
  for(let i=0;i<2;i++){
    const k=(large?-.82:-.59)+i*(large?.16:.115),depth=large?.14:.103;
    join(b,directionPoint(equatorial,shaft,k),directionPoint(equatorial,shaft,k+depth),large?.37:.24,steelBlue);
  }
  // Tube direction chosen to show the instrument at observing height from
  // the doorway. The original 12-inch used a stone pier and equatorial mount.
  const dir=large?V(.51,.80,-.34).normalize():V(-.26,.92,-.28).normalize();
  const aperture=large?.3048:.1524,focus=aperture*(large?16.5:15);
  const body=aperture*(large?1.29:1.42),from=-focus*.47,to=focus*.53;
  const opticalCenter=pivot.clone().add(V(0,large?.1:.085,0));
  const part=(lo,hi,d,col)=>join(b,directionPoint(opticalCenter,dir,lo),directionPoint(opticalCenter,dir,hi),d,col);
  part(from,from+focus*.075,body*.32,'#494e48');
  part(from+focus*.07,from+focus*.14,body*.64,brass);
  part(from+focus*.13,from+focus*.26,body*.86,large?brass:brassLight);
  part(from+focus*.25,to-body*.46,body,large?'#663529':'#bf8837');
  part(to-body*.48,to+.022,body*1.13,large?'#344553':'#68798a');
  part(to+.022,to+.043,aperture,large?'#566f76':'#536e77');
  for(const along of [-.20,.025,.24]){
    const offset=focus*along,w=body*.18;
    part(offset-w,offset+w,body*1.09,along===.025?enamel:brassLight);
  }
  // Turned brass sleeves and stepped collars on the historic focuser.
  for(let i=0;i<4;i++){
    const k=from+focus*(.105+i*.033);
    part(k,k+body*.085,body*(.70+i*.06),i%2===0?brassLight:brassDark);
  }
  const handAxis=V(.20,.10,.975).normalize(),hub=directionPoint(pivot,handAxis,large?.24:.15);
  join(b,pivot,hub,large?.11:.067,steelBlue);
  settingCircle(pier,hub,handAxis,large?.135:.081);
  // A narrow finder rides parallel to the main instrument on two brackets.
  const side=V(dir.z,0,-dir.x).normalize().multiplyScalar(body*.76);
  const focusA=directionPoint(opticalCenter,dir,from+focus*.20),focusB=directionPoint(opticalCenter,dir,from+focus*.43);
  for(const anchor of [focusA,focusB]){
    join(b,anchor,anchor.clone().add(side),large?.045:.027,enamel);
  }
  join(b,focusA.clone().add(side),focusB.clone().add(side),large?.068:.041,brass);
  for(const sign of [-1,1]){
    const lever=side.clone().multiplyScalar(.64*sign).add(V(0,body*.46,0));
    const a=directionPoint(opticalCenter,dir,from+focus*.10).add(lever);
    const c=directionPoint(opticalCenter,dir,from+focus*.31).add(lever);
    join(b,a,c,large?.025:.014,brassLight);
    join(b,a.clone().addScaledVector(dir,large?-.12:-.07),a,large?.068:.04,brassDark);
  }
  const metalwork=pier.mesh(group);metalwork.name=large?'Fitz original stone pier and graduated circle':'Alvan Clark blue telescope pier and graduated circle';
  const solids=[[-baseWidth*.65,z-baseWidth*.67,baseWidth*.65,z+baseWidth*.67]];
  if(large){
    // A wooden observing ladder is visible beside the stone-pier refractor in
    // the College instrument portrait. Its parked position is illustrative.
    const x=-1.91,z=-.82,w=.54;
    for(const side of [-1,1]){
      join(b,V(x+side*w/2,.03,z+.38),V(x+side*w/2,1.77,z-.12),.049,'#927048',true);
      join(b,V(x+side*w/2,.03,z-.39),V(x+side*w/2,1.68,z-.12),.042,'#a78353',true);
    }
    for(let i=0;i<5;i++){
      const y=.24+i*.32;
      b.box(x,y,z+.38-.50*y/1.77,w+.08,.048,.14,'#a78454');
    }
    solids.push([x-w*.60,z-.39,x+w*.60,z+.41]);
  }
  const lowEnd=Math.min(to,(1.9-opticalCenter.y)/dir.y);
  for(let start=from;start<lowEnd;start+=.40){
    const a=directionPoint(opticalCenter,dir,start),c=directionPoint(opticalCenter,dir,Math.min(start+.40,lowEnd));
    const pad=body*.46;
    solids.push([Math.min(a.x,c.x)-pad,Math.min(a.z,c.z)-pad,Math.max(a.x,c.x)+pad,Math.max(a.z,c.z)+pad]);
  }
  return {center:opticalCenter,axis:dir,solids};
}

export function buildWhitinDome(group,b,p,room){
  const large=/12|fitz/i.test(room.id+' '+room.name);
  const radius=Math.min(p.width,p.depth)/2-.035;
  const {center,axis,solids}=refractor(group,b,large);
  const spring=large?2.55:2.29,rise=radius*.96;
  dome(group,b,radius,spring,rise,shutterBearing(center,axis,radius,spring,rise),large);
  return solids;
}
