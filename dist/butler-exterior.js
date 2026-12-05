// Original study of the College's boathouse. Peterson Architects, project
// photos 2, 3 and 7, show the recessed clerestories, scuppers and glazed doors.
// https://peterson-architects.com/projects/wellesley-college/
// The winter photograph shows four lights running over the lake-facing bays.
import * as T from './vendor/three.module.min.js';
import {bayPitch,butlerPoint as p,butlerRib,butlerRoof,lakeRidge,low} from './butler-roof.js';

const siding='#b9b894',metal='#79776e',dark='#504e43',timber='#835d45',glass='#526366';
const waterWall=3.65,landWall=22.10;
export function addButlerExterior(ground,trim,roofs,scene){
  // The architect shows a continuous pale membrane. A neutral swatch of the
  // common walkable roof material keeps the silhouette out of its shingle grid.
  const vertices=[];
  for(let i=0;i<butlerRoof.v.length;i+=3)vertices.push(butlerRoof.v.slice(i,i+3).map(dm=>dm/10));
  const membraneUV=[[.037,.025],[.038,.025],[.038,.026]];
  for(let i=0;i<butlerRoof.t.length;i+=3){
    roofs.tri(...butlerRoof.t.slice(i,i+3).map(j=>vertices[j]),'#d6d7ce',membraneUV);
  }
  const face=(a,b,y,h,t,tone)=>trim.quad(p(a,t,y),p(b,t,y),p(b,t,h),p(a,t,h),tone);
  const side=(s,t,tt,y,h,tone)=>trim.quad(p(s,t,y),p(s,tt,y),p(s,tt,h),p(s,t,h),tone);
  const cap=(a,b,t,tt,y,tone)=>trim.quad(p(a,t,y),p(b,t,y),p(b,tt,y),p(a,tt,y),tone);
  const base=32.78,ceiling=low-.13;
  for(const t of [waterWall,landWall])face(3.6,37,base-.55,ceiling,t,siding);
  for(const s of [3.6,37]){
    side(s,waterWall,landWall,base-.55,ceiling,siding);
    // Narrow ribbon windows just beneath the flat side-wing roof, as seen
    // from both ends of the floating dock in the architect's photographs.
    const plane=s+(s<10?-.025:.025);
    side(plane,waterWall+.18,landWall-.14,ceiling-.59,ceiling-.07,dark);
    for(let t=waterWall+.23;t<landWall-.4;t+=1.46)
      side(plane+(s<10?-.014:.014),t,Math.min(t+1.36,landWall-.19),ceiling-.53,ceiling-.12,glass);
  }
  for(const [end,edge] of [[3.6,0],[37,8]]){
    const s=butlerRib(edge,3.4)[0];
    face(Math.min(s,end),Math.max(s,end),low-.18,low,3.4,metal);
    side(end,3.4,22.2,low-.18,low,metal);
  }
  const lampSites=[];
  function lamp(s,t,level,dir,isBay){
    const front=t+.24*dir;
    face(s-.20,s+.20,level+.005,level+.095,front,dark);
    trim.quad(p(s-.20,front,level+.015),p(s+.20,front,level+.015),
      p(s+.125,front+dir*.06,level-.067),p(s-.125,front+dir*.06,level-.067),'#ead9b0');
    cap(s-.16,s+.16,t,front,level+.08,metal);
    if(isBay)lampSites.push([s,front,level-.035]);
  }
  function launchDoor(s,full){
    const w=full?2.10:1.05,l=s-w,r=s+w,h=full?36.01:35.58,t=waterWall,d=t-.08;
    // A door stands on its apron: where the shore is higher than the slip, the bottom rail rises to it.
    const y=Math.max(33.04,...[l,r].map(u=>{const [x,,z]=p(u,t,0);return ground(x,z);}));
    face(l-.09,r+.09,y-.09,h+.09,t-.025,metal);
    face(l,r,y,h,d,'#827c6d');
    const rows=4,cols=full?4:2;
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const a=l+(r-l)*j/cols+.039,b=l+(r-l)*(j+1)/cols-.039;
      const lo=y+(h-y)*i/rows+.042,hi=y+(h-y)*(i+1)/rows-.044;
      // The four door sections reflect one lakeshore. Carry the dark tree
      // line and the lighter water horizontally across their metal mullions.
      const pane=['#53666a','#4d5e5d','#424f4c','#58676b'][i];
      face(a,b,lo,hi,d-.02,pane);
      if(i===0||i===2)face(a,b,lo+.06,lo+.17,d-.022,i===0?'#5a6b6f':'#485952');
    }
    face(l,r,y,y+.12,d-.03,'#68675a');
    if(full)lamp(s,t,h+.31,-1,true);
    else{
      const ww=w+.25,hh=h+.28;
      trim.quad(p(s-ww,t,hh+.18),p(s+ww,t,hh+.18),p(s+ww,t-.57,hh),p(s-ww,t-.57,hh),'#936d53');
      face(s-ww,s+ww,hh-.065,hh,t-.57,metal);
    }
  }
  for(const s of [6.4,34.26])launchDoor(s,false);
  for(let i=0;i<4;i++)launchDoor(lakeRidge+bayPitch*i,true);
  // A complete upper triangle sits behind each projecting rafter tail.
  // The lake has four gables and the land side has three interleaved gables.
  function gable(index,wall,edge,dir){
    const left=butlerRib(index-1,wall),peak=butlerRib(index,wall),right=butlerRib(index+1,wall);
    const l=left[0],s=peak[0],r=right[0],hi=peak[1]-.19,lo=ceiling-.015;
    trim.tri(p(l,wall,lo),p(r,wall,lo),p(s,wall,hi),timber);
    for(let i=0;i<4;i++){
      const a=l+.17+(r-l-.34)*i/4,b=l+.17+(r-l-.34)*(i+1)/4-.065;
      const head=x=>hi-.105-(hi-lo)*Math.abs(x-s)/(s-l);
      trim.quad(p(a,wall+.014*dir,lo+.046),p(b,wall+.014*dir,lo+.046),
        p(b,wall+.014*dir,head(b)),p(a,wall+.014*dir,head(a)),['#494f49','#5c6257','#444e4b','#69706a'][i]);
    }
    for(const j of [index-1,index]){
      const [a,h]=butlerRib(j,edge),[b,hh]=butlerRib(j+1,edge);
      const [aw,hw]=butlerRib(j,wall),[bw,hbw]=butlerRib(j+1,wall);
      trim.quad(p(a,edge,h-.18),p(b,edge,hh-.18),p(b,edge,hh),p(a,edge,h),metal);
      trim.quad(p(a,edge,h-.18),p(b,edge,hh-.18),p(bw,wall,hbw-.18),p(aw,wall,hw-.18),'#795e4c');
      // Two understated joints divide the warm board soffit.
      for(const u of [.35,.68]){
        const ss=a+(b-a)*u,ys=h+(hh-h)*u,sw=aw+(bw-aw)*u,yw=hw+(hbw-hw)*u;
        trim.quad(p(ss,edge,ys-.184),p(ss+.033,edge,ys-.184),p(sw+.033,wall,yw-.184),p(sw,wall,yw-.184),'#6a5243');
      }
    }
    const [x,h]=butlerRib(index,edge);face(x-.095,x+.095,h-.36,h-.14,edge+.012*dir,'#b19c80');
  }
  for(const index of [1,3,5,7])gable(index,waterWall,2.7,-1);
  for(const index of [2,4,6])gable(index,landWall,23,1);
  // Copper rain collectors at the interior valleys frame the launch doors.
  for(const i of [2,4,6]){
    const [s]=butlerRib(i,waterWall);
    face(s-.055,s+.055,33.16,low-.14,waterWall-.045,'#866953');
    cap(s-.10,s+.10,waterWall-.04,2.72,low-.12,'#96775c');
  }
  const [door]=butlerRib(4,landWall),doorPoint=p(door,landWall,0),floor=ground(doorPoint[0],doorPoint[2])+.03;
  face(door-.93,door+.93,floor-.12,floor+2.10,landWall+.035,dark);
  for(const sign of [-1,1]){
    const x=door+sign*.437;
    face(x-.41,x+.41,floor,floor+2.03,landWall+.055,'#947c60');
    face(x-.31,x+.31,floor+.49,floor+1.91,landWall+.065,glass);
    face(x-.31,x+.31,floor+1.42,floor+1.455,landWall+.074,dark);
    const handle=door+sign*.12;
    face(handle-.019,handle+.019,floor+.83,floor+1.06,landWall+.085,'#c7bea2');
  }
  lamp(door,landWall,floor+2.20,1,false);
  // Photo 7 shows a pale approach with slim paired rails. The 2025 orthophoto
  // locates the apron at the center of the middle landward gable.
  const foot=(s,t)=>{const [x,,z]=p(s,t,0);return ground(x,z)+.024;};
  const far=landWall+2.05;
  const a=door-1.38,b=door+1.38;
  trim.quad(p(a,landWall,foot(a,landWall)),p(b,landWall,foot(b,landWall)),
    p(b,far,foot(b,far)),p(a,far,foot(a,far)),'#c1c1b9');
  for(const s of [door-1.14,door+1.14]){
    const near=landWall+.18,end=far-.11;
    for(const t of [near,end])face(s-.022,s+.022,foot(s,t),foot(s,t)+.81,t,dark);
    trim.quad(p(s,near,foot(s,near)+.77),p(s,end,foot(s,end)+.77),
      p(s,end,foot(s,end)+.815),p(s,near,foot(s,near)+.815),metal);
  }
  if(scene)installBayLights(scene,lampSites);
}
function installBayLights(scene,sites){
  const positions=[],colors=[];
  function vertex(s,t,y,opacity){
    positions.push(...p(s,t,y));colors.push(1,.74,.35,opacity);
  }
  for(const [s,t,y] of sites){
    // Compact, graduated corona and a downcast pool on the siding. One local
    // draw for all four fixtures and no shadow-casting Three.js point lights.
    for(const [ry,rx,st,alpha,offset] of [[.26,.38,y,.96,.10],[.43,.68,y-.32,.36,-.12]]){
      for(let j=0;j<10;j++){
        vertex(s,t-offset,st,alpha);
        for(const n of [j,j+1]){
          const a=n*Math.PI/5;vertex(s+rx*Math.cos(a),t-offset,st+ry*Math.sin(a),0);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true});
  const mesh=new T.Mesh(g,mat);mesh.name='Butler launch door lights';mesh.visible=false;scene.add(mesh);
  scene.userData.setBoathouseTime=time=>{mesh.visible=time==='night'||time==='dusk';mat.opacity=time==='night'?1:.8;};
}
