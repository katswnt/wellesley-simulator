// Scogin / Elam's 2005 Wang Campus Center. All survey triangles retain their
// georeferenced vertices; the tilted light collectors are part of that surface.
import * as T from './vendor/three.module.min.js';
import {Batch,seeded} from './landscape-kit.js';
import {addDoorwayLettering} from './doorway-lettering.js';
import {wangDeck,wangEntrance as entrance,wangSetback,wangProwSide,wangProwDepth,wangProwFront,wangProwFlanks,wangEdge,wangPiers,wangOpenCorners,wangOpenCeiling,wangNorthJoint} from './campus-passages.js';
import {wangNorthEntry,wangNorthDeck,wangNorthApronRows,wangNorthApronHeight,wangNorthCover,wangNorthDoorDistance} from './wang-north-entry.js';
export {wangApproachHeight,wangApproachPassage} from './campus-passages.js';

const westBrick='#87686a',copper='#985f4e',oxide='#795e56',slate='#797679',soffit='#d0cdc2',bronze='#624e43',shadow='#525756';
const landingRoof=[[-291.2,-130.68],[-288.6,-130.81],[-287.82,-130.34],[-283.06,-123.06],[-286.52,-123.31],[-290.93,-129.57]];
// This is the projection OVER the stairs. Its elevation is a roof-class return.
const southwestRoofY=46.17;
const clear=['#91a9a9','#82979b','#8da19b','#a3b1a7','#8f9d9d','#859797'];
const interior=['#5e787a','#697d76','#877e69','#697f7d','#607978','#7b877c'];
function slateTexture(mixed=false){
  const c=document.createElement('canvas');c.width=256;c.height=256;
  const g=c.getContext('2d'),random=seeded(2005);
  const approachColors=['#a76e65','#98655d','#ad756e','#626b70','#717d84','#81888b','#677074','#777878'];
  g.fillStyle=mixed?'#626367':'#a69e9c';g.fillRect(0,0,256,256);
  for(let row=0;row<20;row++){
    let u=-(row%2)*19,height=256/20;
    while(u<256){
      const w=32+random()*22,n=Math.floor(208+random()*38);
      const reddish=row%6===0||random()<.10;
      g.fillStyle=mixed?approachColors[Math.floor(random()*approachColors.length)]:
        'rgb('+n+','+(n-(reddish?18:1))+','+(n-(reddish?23:0))+')';
      g.fillRect(u+.65,row*height+1.0,w-.95,height-.6);u+=w;
    }
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
}

export function addWangCampusCenter(scene,building,ground,{trim,roofs,modernWall}){
  if(building.name!=='Lulu Chow Wang Campus Center'||!building.roofSurvey)return false;
  const skin=new Batch(),approachSlate=new Batch(),panes=new Batch(),survey=building.roofSurvey,ring=building.poly;
  const points=[];
  for(let i=0;i<survey.v.length;i+=3){
    const x=survey.v[i]/10,z=survey.v[i+2]/10;
    let y=survey.v[i+1]/10;
    // Two ground-height samples fall below the unbroken roof of the overhang.
    // Fit its upper plane to the adjacent 361/256 dense roof-class returns.
    if(y===39.5&&x===-283.1&&z===-122.9)y=55.94;
    if(y===39.5&&x===-282.1&&z===-121.2)y=56.16;
    points.push([x,y,z]);
  }

  // White low-slope membrane, oxide-coloured light scoop, grey collector and a
  // narrow planted recess have different finishes in the 2025 orthophoto.
  for(let i=0;i<survey.t.length;i+=3){
    const a=points[survey.t[i]],b=points[survey.t[i+1]],c=points[survey.t[i+2]];
    const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3;
    const ab=b.map((n,j)=>n-a[j]),ac=c.map((n,j)=>n-a[j]);
    const nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];
    const upright=Math.hypot(nx,nz)>Math.abs(ny)*1.35;
    const scoop=x>-281.8&&x< -264.2&&z> -165.7&&z< -146.5&&y>54.2;
    const west=x> -298.2&&x< -282.2&&z> -165&&z< -151&&y>55.03;
    const garden=x>-269.0&&x< -255.6&&z> -143.5&&z< -133.4&&Math.abs(y-50.05)<.65;
    const tint=garden?'#747c60':scoop?(upright&&nz<0?'#d8d5cb':'#9f786c'):west?'#828889':upright?'#a59d94':'#d3d1c8';
    const d=Math.abs(nx)>Math.abs(nz)?2:0;
    // Steep clerestory cheeks are shingled; the roof receives the survey
    // triangles even where a change in height is too steep to traverse.
    const uv=[a,b,c].map(p=>upright?[p[d]/3.8,p[1]/2.3]:[p[0]/6,p[2]/6]);
    roofs.tri(a,b,c,tint,uv);
  }

  const edges=ring.map((a,i)=>{
    const b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    return {a,ux:dx/l,uz:dz/l,l,samples:[]};
  });
  // The measured eave segments bound all roof faces. Resolve original wall
  // lengths against those segments so fasciae meet the survey at each corner.
  const boundary=survey.edges[0];
  for(let j=0;j<boundary.length;j++){
    const p=points[boundary[j]],q=points[boundary[(j+1)%boundary.length]],x=(p[0]+q[0])/2,z=(p[2]+q[2])/2;
    let best,dist=Infinity;
    for(const e of edges){
      const s=Math.max(0,Math.min(e.l,(x-e.a[0])*e.ux+(z-e.a[1])*e.uz));
      const dd=(x-e.a[0]-s*e.ux)**2+(z-e.a[1]-s*e.uz)**2;
      if(dd<dist){dist=dd;best=e;}
    }
    for(const h of [p,q]){
      const t=(h[0]-best.a[0])*best.ux+(h[2]-best.a[1])*best.uz;
      best.samples.push([Math.max(0,Math.min(best.l,t)),h[1]]);
    }
  }

  const orientation=Math.sign(ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1];},0));
  function facade(e,index){
    const {a,ux,uz,l}=e,nx=uz*orientation,nz=-ux*orientation;
    const at=(t,y,d=0)=>[a[0]+t*ux+d*nx,y,a[1]+t*uz+d*nz];
    const samples=e.samples.sort((p,q)=>p[0]-q[0]).filter((p,i,all)=>!i||Math.abs(p[0]-all[i-1][0])>.02);
    function top(t){
      for(let i=1;i<samples.length;i++){
        const [s,y]=samples[i],[s0,y0]=samples[i-1];
        if(t<=s)return y0+(y-y0)*Math.max(0,(t-s0)/(s-s0));
      }
      return samples.at(-1)?.[1]??53.9;
    }
    // drop keeps a panel that far under the eave, for a box standing out under the roof fold.
    function panel(batch,left,right,low,high,depth,color,drop=0){
      const L=Math.min(high,top(left)-drop),R=Math.min(high,top(right)-drop);
      if(Math.max(L,R)<=low||right-left<.002)return;
      batch.quad(at(left,Math.min(low,L),depth),at(right,Math.min(low,R),depth),at(right,R,depth),at(left,L,depth),color,
        [[left/3.8,Math.min(low,L)/2.3],[right/3.8,Math.min(low,R)/2.3],[right/3.8,R/2.3],[left/3.8,L/2.3]]);
    }
    function glass(left,right,low,high,depth,lit,wide=false,backed=true){
      if(high<=low||right<=left)return;
      const n=Math.max(1,Math.round((right-left)/(wide?2.18:1.50))),step=(right-left)/n;
      const palette=lit?clear:interior;
      const rear=depth-(high-low>2.1?3.8:2.30);
      if(backed)reveal(left,right,low,rear,depth,'#8e7767');
      if(backed)reveal(left,right,high,rear,depth,'#ded9ca');
      for(let k=0;k<n;k++){
        const t=left+k*step,r=t+step;
        const tint=palette[(k+index*3+(lit?1:3))%palette.length];
        panel(panes,t,r,low,high,depth,tint);
        const rooms=['#827969','#c1b5a0','#72695d','#a69882','#7a827a','#b5a48a'];
        if(backed)panel(modernWall,t,r,low,high,rear,rooms[(index+k)%rooms.length]);
        if(backed&&k%3===0)panel(trim,t+.18,t+.34,low,high,rear+.22,'#bfab8d');
        panel(trim,t,t+.060,low,high,depth+.03,bronze);
        const h=Math.min(high,low+Math.min(2.6,(high-low)*.76));
        if(h<high-.22)panel(trim,t,r,h-.035,h+.035,depth+.03,bronze);
      }
      panel(trim,left,right,low,low+.095,depth+.055,bronze);
      panel(trim,left,right,high-.11,high,depth+.055,bronze);
    }
    function reveal(start,end,y,back,fore,color){
      if(end<=start||Math.abs(back-fore)<.01||Math.min(top(start),top(end))<y-.04)return;
      trim.quad(at(start,y,back),at(end,y,back),at(end,y,fore),at(start,y,fore),color);
    }
    function endReturn(t,lo,hi,depth,color){
      const h=Math.min(hi,top(t));
      if(h<=lo||depth>=-.08)return;
      skin.quad(at(t,lo,depth),at(t,lo,0),at(t,h,0),at(t,h,depth),color,
        [[0,lo/2.3],[-depth/3.8,lo/2.3],[-depth/3.8,h/2.3],[0,h/2.3]]);
    }
    return {l,index,at,panel,glass,reveal,endReturn,top,samples};
  }

  // Per metre pushed out, how far edge i's line runs past its corner with edge i+1
  // before it meets the next edge's line pushed out as far (negative: stops short).
  function mitre(i){
    const p=wangEdge(i),q=wangEdge(i+1),cross=(a,b,c,d)=>a*d-b*c,det=cross(p.ux,p.uz,q.ux,q.uz);
    return cross(q.nx-p.nx,q.nz-p.nz,q.ux,q.uz)/det;
  }
  // The west lawn (August 2020) and south-west (July 2017) panoramas show two brick
  // boxes standing proud of one another under the folded roof: the lower box
  // cantilevers well past the dark ground storey and the upper box overhangs it, with
  // no blank wall between the upper box and the fold. The lower box runs to about
  // 48.3 m and the upper box up to the fold. Edges 17 to 24 carry them as one run,
  // mitred where the edges meet and closed at both ends: at the prow flank on edge 17
  // and at the north-west corner, the end of edge 24.
  const lowerOut=.45,upperOut=1.25,split=48.3;
  for(const [i,e] of edges.entries()){
    const f=facade(e,i),l=f.l;
    const pushed=i>=17&&i<=24;
    const startRun=d=>i===17?wangProwSide:-d*mitre(i-1),endRun=d=>i===24?l:l+d*mitre(i);
    const west=i>=17&&i<=23,valley=i>=9&&i<=16;
    // Valley eave in the architects’ west photograph. The existing survey
    // sets the heel elevations. Miter adjacent folds at the footprint corners.
    if(west){
      const corner=j=>{
        const prev=wangEdge(j-1),next=wangEdge(j);
        const depth=[0,1.45,2.05,1.9,2.45,2.65,2.55,0][j-17];
        const scale=depth/(1+prev.nx*next.nx+prev.nz*next.nz);
        return [(prev.nx+next.nx)*scale,(prev.nz+next.nz)*scale,depth*.19];
      };
      const a=corner(i),b=corner(i+1);
      const tip=(t,h)=>{
        const p=f.at(t,h),u=t/l;
        return [p[0]+a[0]*(1-u)+b[0]*u,h+a[2]*(1-u)+b[2]*u,p[2]+a[1]*(1-u)+b[1]*u];
      };
      for(let j=1;j<f.samples.length;j++){
        const [t,A]=f.samples[j-1],[r,B]=f.samples[j];
        trim.quad(f.at(t,A),f.at(r,B),tip(r,B),tip(t,A),'#b9b4a8');
        trim.quad(f.at(t,A-.22),f.at(r,B-.22),tip(r,B-.22),tip(t,A-.22),soffit);
        trim.quad(tip(t,A-.22),tip(r,B-.22),tip(r,B),tip(t,A),bronze);
      }
    }
    // The August 2020 west lawn panorama shows a single projecting glazed box on the
    // middle front under the fold: rectangular, glass on its front and both sides,
    // standing a metre out of the lower box on a dark base band, with a bronze cap.
    const bayEdge=i===22;
    function windowBand(start,end,lo,hi,depth){
      if(!bayEdge){f.glass(start,end,lo,hi,depth,true,west);return;}
      const out=1.0,front=depth+out;
      f.panel(modernWall,start,end,lo,hi,depth-1.1,interior[0]);
      f.glass(start,end,lo,hi,front,true,true,false);
      for(const t of [start,end]){
        const p=f.at(t,lo,depth),q=f.at(t,lo,front),dx=q[0]-p[0],dz=q[2]-p[2],length=Math.hypot(dx,dz);
        const side=facade({a:[p[0],p[2]],ux:dx/length,uz:dz/length,l:length,samples:[[0,hi+.2],[length,hi+.2]]},i);
        side.glass(0,length,lo,hi,0,true,true,false);
        side.panel(skin,0,length,lo-.32,lo,0,'#4a3d38');
        side.panel(skin,0,length,hi,hi+.16,0,bronze);
      }
      f.panel(skin,start,end,lo-.32,lo,front,'#4a3d38');
      f.panel(skin,start,end,hi,hi+.16,front,bronze);
      trim.quad(f.at(start,lo-.32,depth),f.at(end,lo-.32,depth),f.at(end,lo-.32,front),f.at(start,lo-.32,front),'#3f3531');
      trim.quad(f.at(start,hi+.16,depth),f.at(end,hi+.16,depth),f.at(end,hi+.16,front),f.at(start,hi+.16,front),bronze);
    }
    // Above the undercroft the west front is two brick boxes with separate
    // openings, not glass bands (west lawn, August 2020; south-west, July
    // 2017): a ribbon at the head of the lower box, one tall window and two
    // glazed corners in the upper box, a small square light, a dark recess,
    // and a row of punched lights over the dining room at the south end.
    // Each opening is [from, to, spans], a column of [sill, head, kind] spans
    // with brick between them; kind 'recess' is a dark panel set back in the
    // brick instead of glass.
    // An opening reaching an end of the edge runs to the end of the box, which is
    // mitred past or short of the corner. Brick is split at the eave samples so a
    // box held under the roof fold (drop) follows it.
    function brickBox(from,to,lo,hi,depth,openings,drop=0){
      const brick=(x0,x1,y0,y1)=>{
        const cuts=[x0,...f.samples.map(s=>s[0]).filter(t=>t>x0+.01&&t<x1-.01),x1];
        for(let k=1;k<cuts.length;k++)f.panel(skin,cuts[k-1],cuts[k],y0,y1,depth,westBrick,drop);
      };
      // Glass a little behind the brick, and a room 0.7 m behind the glass inside the
      // box. Where the light reaches an end of the run each layer stops on the mitre at
      // its own depth, so nothing passes through the neighbouring face.
      const light=(l,r,sill,head,depth)=>{
        const fit=d=>[l<=from+.001?startRun(d):l,r>=to-.001?endRun(d):r];
        const glass=depth-.16,room=depth-.7;
        f.glass(...fit(glass),sill,head,glass,true,true,false);
        for(const y of [sill,head])f.reveal(...fit(room),y,room,glass,y===sill?'#8e7767':'#ded9ca');
        f.panel(modernWall,...fit(room),sill,head,room,'#827969');
      };
      let x=from;
      const fitted=openings.map(([l0,r0,spans])=>[l0<=0?from:Math.max(l0,from),r0>=l?to:Math.min(r0,to),spans]).filter(o=>o[1]-o[0]>.3);
      for(const [l,r,spans] of fitted.toSorted((m,n)=>m[0]-n[0])){
        brick(x,l,lo,hi);
        let y=lo;
        for(const [sill,head,kind] of spans.toSorted((m,n)=>m[0]-n[0])){
          brick(l,r,y,sill);
          if(kind==='recess')f.panel(skin,l,r,sill,head,depth-.55,'#5c4b45');
          else if(kind==='bay')windowBand(l,r,sill,head,depth-.05);
          else light(l,r,sill,head,depth);
          y=head;
        }
        brick(l,r,y,hi);
        x=r;
      }
      brick(x,to,lo,hi);
    }
    // A level ledge between two depths along the mitred run: soffits and the box top.
    function ledge(y,back,fore,color,drop=0){
      const at=(t,d)=>f.at(t,Math.min(y,f.top(Math.max(0,Math.min(l,t)))-drop),d);
      // Split where the eave turns, as a fraction of the run, and step both edges of the ledge together.
      const a=startRun(fore),b=endRun(fore);
      const cuts=[0,...f.samples.map(([t])=>(t-a)/(b-a)).filter(u=>u>.002&&u<.998),1];
      const along=(d,u)=>startRun(d)+(endRun(d)-startRun(d))*u;
      for(let k=1;k<cuts.length;k++){
        const u0=cuts[k-1],u1=cuts[k];
        trim.quad(at(along(back,u0),back),at(along(back,u1),back),at(along(fore,u1),fore),at(along(fore,u0),fore),color);
      }
    }
    // The upright end of a pushed box, from the wall behind (at station t) out to its
    // face (at station u, the same unless the end follows a mitre).
    function boxEnd(t,u,lo,hi,back,fore,color,glazed){
      const p=f.at(t,0,back),q=f.at(u,0,fore),dx=q[0]-p[0],dz=q[2]-p[2],length=Math.hypot(dx,dz);
      if(length<.05)return;
      const h=Math.min(hi,f.top(Math.max(0,Math.min(l,t)))-.24);
      const side=facade({a:[p[0],p[2]],ux:dx/length,uz:dz/length,l:length,samples:[[0,h],[length,h]]},i);
      if(!glazed){side.panel(skin,0,length,lo,h,0,color);return;}
      side.panel(skin,0,length,lo,glazed[0],0,color);
      side.glass(0,length,glazed[0],Math.min(glazed[1],h),0,true,true,false);
      side.panel(skin,0,length,Math.min(glazed[1],h),h,0,color);
    }
    const punched=(n,sill,head,w=1.0,from=i===17?wangProwSide:0)=>Array.from({length:n},(_,k)=>{const c=from+(k+.5)*(l-from)/n;return [c-w/2,c+w/2,[[sill,head]]];});
    // From the south-west the lower box on edge 17 is a two-storey frame of tall lights,
    // five bays wide, with a roof terrace behind a glass rail and no upper box over it.
    // Seen from the west lawn, the fold's high point stands over the corner of edges 22
    // and 23. North of it the left box (edges 23 and 24) has a ribbon at the head of its
    // lower box with a slatted recess under the south end, and a glazed north-west
    // corner. The middle front (edge 22) has the projecting glazed box, a small square
    // light and a tall glazed corner beside the fold's high point. Edges 17 to 21 come
    // from the south-west panorama.
    const westMid={
      17:Array.from({length:5},(_,k)=>{const c=wangProwSide+(k+.5)*(l-wangProwSide)/5;return [c-.8,c+.8,[[43.7,45.6],[46.1,48.0]]];}),18:punched(Math.round(l/1.7),45.2,47.6),19:punched(3,45.2,47.6),
      20:[[.9,2.15,[[46.6,47.85]]]],21:[[0,l,[[43.3,48.0,'recess']]]],
      22:[[1.5,9.4,[[44.6,47.9,'bay']]],[l-2.4,l-1.3,[[46.6,47.85]]]],23:[],
      24:[[.6,.9,[[47.0,48.0]]],[.9,3.2,[[43.5,46.7,'recess'],[47.0,48.0]]],[3.2,7.0,[[47.0,48.0]]]]
    }[i];
    const westUpper={
      17:[],18:[],19:[[l-1.45,l-.15,[[49.1,51.6]]]],20:[],21:[[0,l,[[49.0,56]]]],
      22:[[l-1.6,l,[[49.0,56]]]],23:[[0,1.2,[[49.0,56]]]],24:[[0,2.4,[[49.2,52.8]]],[l-1.8,l,[[49.2,52.8]]]]
    }[i];
    // Edge 7 is open over the ramp but for a flush shingled stub at its west end.
    const recess=i===7?-.18:-wangSetback(i);
    const floor=Math.min(ground(...e.a),ground(...ring[(i+1)%ring.length]))-.42;
    const oxideEnd=i===9||i===16||i===23||i===0,side=i===3||i===4||i===10||i===12||i===13;
    if(i===16){
      // The blunt south prow projects several metres beyond the lower glazing.
      // The white soffit and slender dark piers are visible from Alumnae Valley.
      const back=-wangProwDepth,lid=49.42;
      const [start,end]=wangProwFront.map(p=>(p[0]-e.a[0])*e.ux+(p[1]-e.a[1])*e.uz);
      f.panel(skin,start,end,floor,40.28,back,oxide);
      // The rear of the simulated room crosses the recessed flank
      // at the tip of the prow. Leave this corner glazed all the way through.
      f.glass(start,end,40.28,42.37,back,false,false,false);
      f.panel(skin,start,end,42.37,43.19,back,oxide);
      f.glass(start,end,43.19,46.12,back+.22,false,true);
      f.panel(skin,start,end,46.12,46.59,back+.22,bronze);
      f.glass(start,end,46.59,lid,back+.22,false,true);
      f.reveal(0,l,lid,back,.18,'#dedbce');
      f.panel(skin,0,l,lid,lid+.30,.15,oxide);
      for(let k=1;k<f.samples.length;k++){
        const left=f.samples[k-1][0],right=f.samples[k][0];
        f.panel(skin,left,right,lid+.30,80,.13,'#8c706c');
        const a=f.top(left),b=f.top(right);
        trim.quad(f.at(left,a-.22,.18),f.at(right,b-.22,.18),f.at(right,b+.02,.18),f.at(left,a+.02,.18),bronze);
      }
      continue;
    }
    const glassLow=west||i===6||i===8||i===14||i===1;
    const glassMid=west||valley||i===6||i===1;
    // Under the prow the side elevation is cut back too. The curved east ramp
    // terminates in a recessed entrance; its doorway is modelled separately.
    const firstLow=i===15?l:i===8?entrance.jamb:i===17?wangProwSide:i===1?wangEdge(1).station(...wangNorthJoint)[0]:0;
    const to=i===7?entrance.stub:i===0?wangEdge(0).station(...wangNorthJoint)[0]:l;
    if((i===15||i===17)&&firstLow>0){
      const [a0,b0]=wangProwFlanks[i===15?0:1],dx=b0[0]-a0[0],dz=b0[1]-a0[1],length=Math.hypot(dx,dz);
      const flank=facade({a:a0,ux:dx/length,uz:dz/length,l:length,samples:[[0,49.42],[length,49.42]]},i);
      flank.panel(skin,0,length,floor,40.32,0,oxide);
      flank.glass(0,length,40.32,45.36,0,false,true,false);
      flank.panel(skin,0,length,45.36,46.06,0,bronze);
      flank.glass(0,length,46.06,49.42,0,false,true);
      f.reveal(0,firstLow,49.42,-3.85,.06,'#dedbce');
      // The exterior photograph shows the tapered support below the side glazing.
      const a=f.at(.10,49.43,-.17),b=f.at(firstLow,46.64,-.17),c=f.at(firstLow,49.43,-.17);
      skin.tri(a,b,c,'#8d736e',[[0,1],[firstLow/3.8,0],[firstLow/3.8,1]]);
      if(i===17)f.endReturn(firstLow,floor,49.42,-3.85,oxide);
    }
    // Where the open undercroft under the north-west box meets edge 0.
    const openEnd=i===0?wangEdge(0).station(...wangOpenCorners[1])[0]:0;
    if(i>=20&&i<=24){
      // Under the boxes in the west lawn panorama: a dark brown base wall under the
      // middle front, and under the left box the undercroft, open on its pilotis
      // through to the north side. Its walls stand on the line the walker stops at:
      // the wall under edge 23 runs on to the inner line, which turns north to the
      // wall under edge 0.
      if(i<=22)f.panel(skin,0,l,floor,42.52,recess,'#4d3b34');
      else if(i===23)f.panel(trim,0,wangEdge(23).station(...wangOpenCorners[0])[0],floor,42.52,recess,'#2b2725');
      else{
        const [p,q]=wangOpenCorners;
        trim.quad([p[0],floor,p[1]],[q[0],floor,q[1]],[q[0],42.52,q[1]],[p[0],42.52,p[1]],'#2b2725');
        const c=wangOpenCeiling.map(([x,z])=>[x,42.5,z]);
        trim.quad(c[0],c[1],c[2],c[3],'#3a312d');
      }
    }else if(i===0){
      f.panel(skin,openEnd,to,floor,42.52,recess,oxide);
    }else if(glassLow){
      const lo=west?40.43:40.77;
      f.panel(skin,firstLow,to,floor,lo,recess,oxideEnd?copper:oxide);
      f.glass(firstLow,to,lo,42.52,recess,false);
    }else f.panel(skin,firstLow,to,floor,42.52,recess,side?'#827d7b':oxide);
    if(i!==24)f.reveal(firstLow,to,42.52,recess,pushed?0:-.19,pushed&&i>=20?'#4a3d38':soffit);
    if(pushed)ledge(42.52,0,lowerOut,i>=20?'#4a3d38':soffit);
    // Keep the lower storey below the north bridge. The bridge recess opens
    // through the next storey, at the junction of edges 0 and 1.
    const midFrom=i===1?6.55:firstLow,midTo=i===0?l-.54:to;
    const midBottom=i===0||i===1?43.18:43.21;
    if(pushed){
      f.panel(skin,startRun(lowerOut),endRun(lowerOut),42.51,43.22,lowerOut,'#726968');
      brickBox(startRun(lowerOut),endRun(lowerOut),43.21,split,lowerOut,westMid);
      if(i===17){
        // The terrace: its deck on the lower box, a glass rail at the front, the wall
        // behind it standing on the outline up to the fold.
        brickBox(firstLow,l,split,80,-.04,[],.24);
        ledge(split,-.04,lowerOut,'#a39b8f');
        f.panel(trim,startRun(lowerOut-.08),endRun(lowerOut-.08),split,split+1.05,lowerOut-.08,'#c3cfcc');
        f.panel(trim,startRun(lowerOut-.06),endRun(lowerOut-.06),split+1.02,split+1.08,lowerOut-.06,bronze);
      }else{
        ledge(split,lowerOut,upperOut,soffit);
        f.panel(skin,startRun(upperOut),endRun(upperOut),split,split+.56,upperOut,oxide,.24);
        brickBox(startRun(upperOut),endRun(upperOut),split+.55,80,upperOut,westUpper,.24);
        ledge(80,.10,upperOut,bronze,.24);
      }
      // Close the boxes where they stop: the lower box at the prow flank, the upper box
      // where it starts over the terrace (along the mitre), and both at the north-west
      // end, where the upper box is a glazed corner.
      if(i===17)boxEnd(firstLow,firstLow,42.51,split,0,lowerOut,westBrick);
      if(i===18)boxEnd(startRun(-.04),startRun(upperOut),split,80,-.04,upperOut,westBrick);
      if(i===24){
        boxEnd(l,l,42.51,split,-.2,lowerOut,westBrick);
        boxEnd(l,l,split,80,-.2,upperOut,westBrick,[49.2,52.8]);
      }
      for(let j=0;j+1<f.samples.length;j++){
        const [left]=f.samples[j],[right]=f.samples[j+1],A=f.top(left),B=f.top(right);
        trim.quad(f.at(left,A-.20,.14),f.at(right,B-.20,.14),f.at(right,B+.015,.14),f.at(left,A+.015,.14),bronze);
      }
      if(i!==17&&i!==24)f.endReturn(0,floor,42.53,recess,oxide);
      if(i<23)f.endReturn(l,floor,42.53,recess,oxide);
      continue;
    }
    f.panel(skin,firstLow,to,42.51,i===0||i===1?43.18:43.22,-.18,west?'#726968':copper);
    if(west&&westMid)brickBox(midFrom,midTo,midBottom,46.10,-.19,westMid);
    else if(glassMid)windowBand(midFrom,midTo,midBottom,46.10,-.24);
    else if(i===0||i===2||i===24){
      f.panel(skin,midFrom,midTo,midBottom,46.1,-.21,slate);
      if(l>8)f.glass(l*.22,l*.72,44.35,45.68,-.19,false);
    }else f.panel(skin,midFrom,midTo,midBottom,46.1,-.19,slate);
    f.reveal(midFrom,midTo,46.1,-.24,.055,soffit);
    // The fascia carries across the entrance recess.
    f.panel(skin,i===7||i===8?0:midFrom,i===0?midTo:l,46.1,46.66,.042,oxide);
    const upperGlazing=west||i===5||i===6||i===7||i===8||i===11||i===14||i===15||i===16||i===1;
    if(west)brickBox(i===17?firstLow:0,l,46.65,49.87,-.04,westUpper);
    else if(upperGlazing){
      if(bayEdge)windowBand(firstLow,l,46.65,49.87,-.42);
      else{
        f.glass(i===15||i===17?firstLow:i===1?midFrom:0,i===0?midTo:l,46.65,49.87,-.42,true,true);
        if(i===1)f.glass(0,midFrom,wangNorthEntry.ceiling,49.87,-.42,true,true);
      }
      f.reveal(0,l,49.87,-.42,.10,soffit);
    }else f.panel(skin,0,l,46.65,49.87,-.04,slate);
    f.panel(skin,0,l,49.87,50.35,.10,oxideEnd?copper:slate);
    const upperEnd=oxideEnd||side||i===8||i===15||i===21;
    for(let j=0;j+1<f.samples.length;j++){
      const [left]=f.samples[j],[right]=f.samples[j+1];
      if(upperEnd){
        f.panel(skin,left,right,50.31,80,.10,oxideEnd?'#866b66':slate);
      }else{
        const clerestory=west?50.33:Math.min(53.76,Math.min(f.top(left),f.top(right))-.26);
        if(clerestory>50.35)f.glass(left,right,50.33,clerestory,-.18,true,true);
        f.panel(skin,left,right,Math.max(50.33,clerestory),80,.09,west?'#817578':slate);
      }
      // Keep the cap and its copper drip edge tight to the measured roof line.
      const A=f.top(left),B=f.top(right);
      trim.quad(f.at(left,A-.20,.14),f.at(right,B-.20,.14),f.at(right,B+.015,.14),f.at(left,A+.015,.14),bronze);
    }
    // No return across the upper ramp landing or through the lower north
    // walk. The continuous recessed wall turns at wangNorthJoint.
    if(i!==7&&i!==15){
      if(i!==17&&i!==0&&i!==1)f.endReturn(i===8?firstLow:0,floor,42.53,recess,oxide);
      if(i!==0)f.endReturn(l,floor,42.53,recess,oxide);
    }
  }
  function pier(x,z,low,high,radius){
    for(let j=0;j<8;j++){
      const a=Math.PI*j/4,b=Math.PI*(j+1)/4;
      const px=x+Math.cos(a)*radius,pz=z+Math.sin(a)*radius,qx=x+Math.cos(b)*radius,qz=z+Math.sin(b)*radius;
      trim.quad([px,low,pz],[qx,low,qz],[qx,high,qz],[px,high,pz],j%2?shadow:'#666760');
    }
  }

  // The July 2017 panorama registers the signed shingle cheek, glazed
  // recess and asymmetrical rails of the separate north bridge.
  {
    const {at,sill,ceiling}=wangNorthEntry,end=wangNorthDoorDistance;
    const point=(u,d,y)=>{const [x,z]=at(u,d);return [x,y,z];};
    const lift=([x,y,z],h)=>[x,y+h,z];
    const apron=wangNorthApronRows.map(row=>row.map(([x,z])=>[x,wangNorthApronHeight(x,z,ground),z]));
    for(let i=1;i<apron.length;i++){
      const prev=apron[i-1],next=apron[i];
      for(let j=1;j<next.length;j++)trim.part('pavement').quad(prev[j-1],next[j-1],next[j],prev[j],'#979087');
    }
    for(let i=1;i<wangNorthDeck.length;i++){
      const [a,b]=wangNorthDeck[i-1],[c,d]=wangNorthDeck[i];
      trim.part('pavement').quad(a,c,d,b,'#979087');
      for(const [p,q] of [[a,c],[d,b]])trim.quad(lift(p,-.30),lift(q,-.30),q,p,bronze);
      // The first, sloping panel beds into the bank. Carry its abutment
      // down through the steep break, then close the open span underneath.
      if(i===1){
        for(const [p,q] of [[a,c],[c,d],[d,b]])
          trim.quad(lift(p,-3),lift(q,-3),lift(q,-.30),lift(p,-.30),'#88847a');
      }else trim.quad(lift(a,-.30),lift(b,-.30),lift(d,-.30),lift(c,-.30),soffit);
      const l=Math.hypot(c[0]-a[0],c[2]-a[2]);
      const thick=p=>lift([p[0]-.28,p[1],p[2]+.08],.91);
      if(i>1){
        const uv=[[0,0],[l/3.8,0],[l/3.8,.91/2.3],[0,.91/2.3]];
        approachSlate.quad(a,c,lift(c,.91),lift(a,.91),'#ffffff',uv);
        approachSlate.quad(lift(thick(c),-.91),lift(thick(a),-.91),thick(a),thick(c),'#ffffff',uv);
        const count=Math.ceil(l/.60);
        for(let j=0;j<count;j++){
          const t=j/count,r=(j+1)/count-.009/l;
          const between=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t);
          const p=between(a,c,t),q=between(a,c,r);
          trim.quad(lift(p,.93),lift(q,.93),lift(thick(q),.02),lift(thick(p),.02),j%3===0?'#6d7073':'#76777a');
        }
      }else{
        trim.quad(a,c,lift(c,.91),lift(a,.91),'#74574f');
        trim.quad(lift(a,.91),lift(c,.91),thick(c),thick(a),'#6d514b');
      }
      const rail=(p,q,h,color)=>trim.quad(lift(p,h),lift(q,h),lift(q,h+.042),lift(p,h+.042),color);
      panes.quad(lift(b,.08),lift(d,.08),lift(d,.99),lift(b,.99),'#b9cdc0');
      rail(b,d,.96,'#a39e93');rail(b,d,.78,'#54534d');
      const posts=Math.ceil(l/1.15);
      for(let j=0;j<posts;j++){
        const t=j/posts,p=b.map((v,k)=>v+(d[k]-v)*t),q=[p[0]+.025,p[1],p[2]+.055];
        trim.quad(p,q,lift(q,1.02),lift(p,1.02),'#6c645a');
      }
    }

    const panel=(batch,a,b,lo,hi,color,textured=false)=>{
      const l=Math.hypot(a[0]-b[0],a[1]-b[1]);
      batch.quad([a[0],lo,a[1]],[b[0],lo,b[1]],[b[0],hi,b[1]],[a[0],hi,a[1]],color,
        textured?[[0,lo/2.3],[l/2.67,lo/2.3],[l/2.67,hi/2.3],[0,hi/2.3]]:undefined);
    };
    const edge=wangEdge(0),signAt=(s,d)=>edge.at(s,d);
    const front=edge.l-.68;
    const a=signAt(.40,.14),b=signAt(front,.14),c=at(-2.1,end);
    panel(approachSlate,a,b,sill-2.92,ceiling,'#ffffff',true);
    panel(approachSlate,b,c,sill-2.92,ceiling,'#ffffff',true);
    panel(trim,a,b,ceiling-.16,ceiling,'#705e51');
    const sign=(s,y)=>{const [x,z]=signAt(s,.156);return [x,y,z];};
    const lettering=addDoorwayLettering(scene,[sign(front-.95,44.62),sign(1.0,44.62),sign(1.0,45.20),sign(front-.95,45.20)],
      building.name,{font:'48px Arial, sans-serif',ink:'#f2f1e9',highlight:'#4a4341',tracking:1.4});
    lettering.material.emissive.set('#ffffff');
    lettering.material.emissiveMap=lettering.material.map;
    lettering.material.emissiveIntensity=.22;

    // A shallow light slot divides the pale soffit from the signed cheek.
    const lid=(a,b,d0,d1)=>trim.quad(point(a,d0,ceiling),point(b,d0,ceiling),point(b,d1,ceiling),point(a,d1,ceiling),soffit);
    lid(-1.68,4.45,wangNorthCover,end);
    lid(-6.3,-2.11,wangNorthCover,end);
    lid(-2.11,-1.68,end-1.32,end);

    const glazing=(u,d0,d1)=>{
      const a=at(u,d0),b=at(u,d1);
      panel(panes,a,b,sill-2.85,ceiling,'#7b9691');
      panel(modernWall,at(u+.75,d0),at(u+.75,d1),sill-2.85,ceiling,'#a09780');
      for(const h of [sill-.30,sill+1.98,ceiling-.08])panel(trim,a,b,h,h+.07,bronze);
      for(let d=d0;d<d1;d+=.96)panel(trim,at(u-.02,d),at(u-.02,d+.048),sill-2.85,ceiling,bronze);
    };
    glazing(3.8,wangNorthCover+.40,end);
    for(const d of [wangNorthCover+.64,wangNorthCover+2.64]){
      const [x,z]=at(2.65,d);
      pier(x,z,ground(x,z)-.06,ceiling,.24);
    }
    const doorFace=(a,b,lo,hi,color,batch=trim,depth=0)=>panel(batch,at(a,end+depth),at(b,end+depth),sill+lo,sill+hi,color);
    const H=ceiling-sill;
    doorFace(-2.1,3.9,-2.9,0,'#624b42');
    doorFace(-2.1,-1.03,0,H,'#69544a');doorFace(1.03,3.9,0,H,'#765b4c');
    doorFace(-1.03,1.03,0,H,'#556865',panes);
    doorFace(-1.03,1.03,0,H,'#474747',modernWall,.65);
    doorFace(-1.03,1.03,-.03,.14,'#544641',trim,-.032);
    for(const u of [-1.03,-.028,.97])doorFace(u,u+.060,0,H,'#463d37',trim,-.027);
    for(const h of [.11,1.02,2.28,H-.07])doorFace(-1.03,1.03,h,h+.061,'#463d37',trim,-.029);
  }

  // Cladding turns across the two exposed folds in the central collector.
  // These cheeks close the sharp height break in the survey, whose sloping
  // top is already drawn above. The light inside the fold has a pale finish.
  const collector=[[-281.04,64.06,-155.14],[-276.24,66.02,-146.98],[-269.53,64.50,-149.10]];
  for(let k=0;k<2;k++){
    const a=collector[k],b=collector[k+1],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);
    const y=k===0?55.16:54.06;
    const loA=[a[0],y,a[2]],loB=[b[0],y,b[2]];
    skin.quad(loA,loB,b,a,k===0?oxide:'#a28072',[[0,0],[l/3.8,0],[l/3.8,(b[1]-y)/2.3],[0,(a[1]-y)/2.3]]);
    trim.quad([a[0],a[1]-.16,a[2]],[b[0],b[1]-.16,b[2]],b,a,'#775e56');
  }

  // The angular glazed clerestory faces southwest under the copper collector.
  // A deep frame and visible mullions stand against the bright inner lightwell.
  {
    const a=collector[0],b=collector[1],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;
    const at=(s,y,d)=>[a[0]+s*dx+nx*d,y,a[2]+s*dz+nz*d];
    const head=s=>a[1]+s*(b[1]-a[1])-.43;
    const foot=s=>58.15-.30*s;
    const back=s=>at(s,foot(s),.22);
    const n=5;
    for(let i=0;i<n;i++){
      const s=.075+i*.84/n,t=.075+(i+1)*.84/n;
      trim.quad(back(s),back(t),at(t,head(t),.22),at(s,head(s),.22),i%2?'#b7c0b5':'#a5b8b2');
      panes.quad(at(s,foot(s),.48),at(t,foot(t),.48),at(t,head(t),.48),at(s,head(s),.48),'#b3d2cf');
      trim.quad(at(s,foot(s),.50),at(s+.010,foot(s),.50),at(s+.010,head(s),.50),at(s,head(s),.50),bronze);
      const y=foot(s)+2.08,yt=foot(t)+2.08;
      trim.quad(at(s,y,.50),at(t,yt,.50),at(t,yt+.07,.50),at(s,y+.07,.50),bronze);
    }
    trim.quad(at(0,head(0),.58),at(1,head(1),.58),at(1,head(1),-.07),at(0,head(0),-.07),soffit);
    // A second white blade crowns the east dining wing; roof-class returns
    // follow its dark copper rim from 56.6 m at the heel to 63.05 m at the tip.
    const heel=[-258.9,56.57,-143.8],tip=[-254.0,63.05,-133.8],base=[-254.1,55.08,-133.85];
    trim.tri(heel,tip,base,'#dedace');
    trim.quad(heel,tip,[tip[0]+.18,tip[1],tip[2]],[heel[0]+.18,heel[1],heel[2]],bronze);
  }
  // The architect's east-ramp photo shows pale glass on the left and a slate
  // parapet with segmented stone coping on the right of the upper approach.
  const [jamb,turn,south]=entrance.side,{north,sill,head}=entrance,n=wangDeck.length;
  const deck=[...wangDeck,[[south[0],sill,south[1]],[north[0],sill,north[1]]]];
  function outerEdge([inside,edge]){
    const dx=edge[0]-inside[0],dz=edge[2]-inside[2],scale=.31/Math.hypot(dx,dz);
    return [edge[0]+dx*scale,edge[1],edge[2]+dz*scale];
  }
  const raised=(p,h)=>[p[0],p[1]+h,p[2]];
  const parapet=[-.23,.88],copingHeight=.94;
  let parapetDistance=0;
  for(let i=1;i<deck.length;i++){
    const [a,b]=deck[i-1],[c,d]=deck[i];
    trim.part('pavement').quad(a,c,d,b,'#b0aaa2');
    for(const [k,[u,end]] of [[a,c],[b,d]].entries()){
      const up=raised;
      trim.quad(up(u,-.23),up(end,-.23),end,u,oxide);
      if(k===1&&i>=3){
        const outerStart=outerEdge(deck[i-1]),outerEnd=outerEdge(deck[i]);
        const [bottom,top]=parapet,length=Math.hypot(end[0]-u[0],end[2]-u[2]);
        const left=parapetDistance/3.8,right=(parapetDistance+length)/3.8,height=(top-bottom)/2.3;
        const wall=(p,q,s,t)=>approachSlate.quad(up(p,bottom),up(q,bottom),up(q,top),up(p,top),'#ffffff',
          [[s,0],[t,0],[t,height],[s,height]]);
        wall(u,end,left,right);
        wall(outerEnd,outerStart,right,left);
        if(i===3)wall(outerStart,u,0,.31/3.8);
        if(i===deck.length-1)wall(end,outerEnd,right,right+.31/3.8);
        trim.quad(up(u,top),up(end,top),up(outerEnd,top),up(outerStart,top),'#555659');
        const stones=Math.ceil(length/.72);
        for(let j=0;j<stones;j++){
          const start=j/stones,finish=(j+1)/stones-.009/length;
          const at=(p,q,t,h)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t+h,p[2]+(q[2]-p[2])*t];
          const p=at(u,end,start,copingHeight),q=at(u,end,finish,copingHeight);
          const r=at(outerStart,outerEnd,finish,copingHeight),s=at(outerStart,outerEnd,start,copingHeight);
          trim.quad(p,q,r,s,j%3===0?'#85888b':'#777b80');
          trim.quad(up(p,top-copingHeight),up(q,top-copingHeight),q,p,'#727679');
          trim.quad(up(r,top-copingHeight),up(s,top-copingHeight),s,r,'#727679');
        }
        parapetDistance+=length;
        continue;
      }
      // Inside the recess the south balustrade gives way to the return wall.
      if(k===0&&i>=n-1)continue;
      const v=k===0&&i===n-2?[jamb[0],u[1]+(end[1]-u[1])*(jamb[0]-u[0])/(end[0]-u[0]),jamb[1]]:end;
      panes.quad(up(u,.14),up(v,.14),up(v,.96),up(u,.96),'#b1c3b9');
      trim.quad(up(u,.96),up(v,.96),up(v,1.04),up(u,1.04),bronze);
      const len=Math.hypot(v[0]-u[0],v[2]-u[2]),count=Math.max(1,Math.ceil(len/2.25));
      for(let j=0;j<count;j++){
        const t=j/count,x=u[0]+t*(v[0]-u[0]),z=u[2]+t*(v[2]-u[2]),y=u[1]+t*(v[1]-u[1]);
        trim.quad([x-.027,y,z],[x+.027,y,z],[x+.027,y+1.04,z],[x-.027,y+1.04,z],bronze);
      }
    }
  }
  // The east entrance closes the recess at the head of the ramp: a bronze-framed
  // glazed wall under the 46.1 m soffit with a pair of glazed leaves on the
  // centreline, a transom over them, and shingled returns out to the outline.
  // The 2.3 m leaves, 95 cm each, and the frame sections are estimates.
  {
    const {origin,along,inward,span:[lo,hi]}=entrance,H=head-sill,leaf=.95,doorHead=2.3;
    const at=(s,h,d=0)=>[origin[0]+along[0]*s+inward[0]*d,sill+h,origin[1]+along[1]*s+inward[1]*d];
    const face=(batch,s0,s1,h0,h1,color,d=0)=>batch.quad(at(s0,h0,d),at(s1,h0,d),at(s1,h1,d),at(s0,h1,d),color);
    const down=Math.min(ground(...north),ground(...south),ground(...jamb))-.42-sill;
    face(skin,lo,hi,down,0,oxide);
    // The lobby wall close behind the glass. The leaves are tinted, as before.
    face(modernWall,lo,hi,0,H,'#72695d',1.15);
    for(const [s0,s1,h0,h1,tint] of [[lo,-leaf,0,H,interior[0]],[leaf,hi,0,H,interior[1]],[-leaf,0,doorHead,H,interior[2]],[0,leaf,doorHead,H,interior[3]]])face(panes,s0,s1,h0,h1,tint);
    for(const s of [-leaf,0])face(trim,s,s+leaf,0,doorHead,'#65827d');
    // Frame, mullions and head; then each leaf's stiles, rails and push bar.
    for(const s of [lo,-leaf-.07,leaf,hi-.07])face(trim,s,s+.07,0,H,bronze,-.03);
    face(trim,-.03,.03,doorHead,H,bronze,-.03);
    for(const h of [doorHead,H-.11])face(trim,lo,hi,h,h+.09,bronze,-.035);
    for(const [s0,s1] of [[lo,-leaf],[leaf,hi]])face(trim,s0,s1,0,.10,bronze,-.035);
    for(const side of [-1,1]){
      const a=Math.min(side*.012,side*leaf),b=Math.max(side*.012,side*leaf);
      for(const s of [a,b-.065])face(trim,s,s+.065,0,doorHead,bronze,-.045);
      for(const [h0,h1] of [[0,.20],[1.02,1.08],[doorHead-.08,doorHead]])face(trim,a,b,h0,h1,bronze,-.045);
    }
    // Shingled south return along the deck edge, and the soffit over the recess.
    const wall=(p,q)=>{
      const l=Math.hypot(q[0]-p[0],q[1]-p[1]);
      const h=(H-down)/2.3;
      approachSlate.quad([p[0],sill+down,p[1]],[q[0],sill+down,q[1]],[q[0],head,q[1]],[p[0],head,p[1]],
        '#ffffff',[[0,0],[l/3.8,0],[l/3.8,h],[0,h]]);
    };
    wall(jamb,turn);wall(turn,south);
    const lid=[north,ring[8],jamb,turn,south].map(([x,z])=>[x,head,z]);
    for(let k=1;k+1<lid.length;k++)trim.tri(lid[0],lid[k],lid[k+1],soffit);
  }

  // A low shingled projection covers the southwest entrance stairs. Its
  // measured roof is ~4.9 m above the separate, lower pedestrian landing.
  const canopy=landingRoof.map(([x,z])=>[x,southwestRoofY,z]);
  for(let i=0;i<canopy.length;i++){
    const a=canopy[i],b=canopy[(i+1)%canopy.length],l=Math.hypot(a[0]-b[0],a[2]-b[2]);
    skin.quad([a[0],a[1]-.86,a[2]],[b[0],b[1]-.86,b[2]],b,a,slate,[[0,0],[l/3.8,0],[l/3.8,.38],[0,.38]]);
    if(i>0&&i<canopy.length-1){
      roofs.tri(canopy[0],a,b,'#acaeaa');
      trim.tri(...[canopy[0],a,b].map(p=>[p[0],p[1]-.86,p[2]]),soffit);
    }
  }
  for(const [x,z,radius,head] of wangPiers)pier(x,z,ground(x,z)-.12,head,radius);

  const mesh=skin.mesh(scene,slateTexture());
  if(mesh)mesh.name='Wang Campus Center slate and copper cladding';
  const approach=approachSlate.mesh(scene,slateTexture(true));
  if(approach)approach.name='Wang east approach variegated slate';
  const glazing=panes.mesh(scene);
  if(glazing){
    glazing.name='Wang Campus Center curtain walls';
    glazing.material.transparent=true;glazing.material.opacity=.44;
    glazing.material.depthWrite=false;glazing.material.forceSinglePass=true;
  }
  return true;
}
