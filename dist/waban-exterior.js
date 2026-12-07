// Waban House, 756 Washington Street. The NIOST office photograph supports
// the west gable, north-set porch and south bay. 2025 aerial and 2021 3DEP
// returns fix the four roof ranges; heights are in the campus datum.
import {seatedSill} from './landscape-kit.js';
import {wabanColumnRadius,wabanColumns,wabanDeckHeight,wabanStepBase,wabanSteps,wabanRails} from './waban-site.js';
const siding='#b7b9b5',line='#9fa39e',white='#f5f1e7',slate='#5e6463',shutter='#34483d';
// The ground-wall calibration is about 1.2 m north of the EPT sample grid.
const p=(x,y,z)=>[x,y,z-1.2];
// Every pane is seated clear of the ground under both jambs.
let groundAt=()=>-Infinity;
const seat=(y,h,a,c)=>{const sill=seatedSill(groundAt,y,y+h,p(...a),p(...c));return sill===null?null:[sill,h-(sill-y)];};
const wall=(b,a,c,low,high,color=siding)=>b.quad(p(a[0],low,a[1]),p(c[0],low,c[1]),p(c[0],high,c[1]),p(a[0],high,a[1]),color);
function lap(b,a,c,low,high){
  wall(b,a,c,low,high);
  for(let y=low+.26;y<high-.08;y+=.235)wall(b,a,c,y,y+.012,line);
}
function windowZ(b,g,x,z,y,w=1.02,h=1.42){
  const s=seat(y,h,[x-w/2,y,z],[x+w/2,y,z]);if(!s)return;[y,h]=s;
  const d=z>740?.055:-.055,l=x-w/2,r=x+w/2;
  b.quad(p(l-.13,y-.12,z+d),p(r+.13,y-.12,z+d),p(r+.13,y+h+.12,z+d),p(l-.13,y+h+.12,z+d),white);
  g.quad(p(l,y,z+d+.02),p(r,y,z+d+.02),p(r,y+h,z+d+.02),p(l,y+h,z+d+.02),'#a5bbb5');
  b.quad(p(x-.025,y,z+d+.04),p(x+.025,y,z+d+.04),p(x+.025,y+h,z+d+.04),p(x-.025,y+h,z+d+.04),white);
  wall(b,[l-.34,z+d+.06],[l-.12,z+d+.06],y,y+h,shutter);
  wall(b,[r+.12,z+d+.06],[r+.34,z+d+.06],y,y+h,shutter);
}
function windowX(b,g,x,z,y,w=.95,h=1.42){
  const s=seat(y,h,[x,y,z-w/2],[x,y,z+w/2]);if(!s)return;[y,h]=s;
  const d=x<240?-.055:.055,l=z-w/2,r=z+w/2;
  const face=x+d+(x<240?-.02:.02),mullion=x+d+(x<240?-.04:.04);
  b.quad(p(x+d,y-.12,l-.13),p(x+d,y-.12,r+.13),p(x+d,y+h+.12,r+.13),p(x+d,y+h+.12,l-.13),white);
  g.quad(p(face,y,l),p(face,y,r),p(face,y+h,r),p(face,y+h,l),'#a5bbb5');
  b.quad(p(mullion,y,l-.025),p(mullion,y,l+.025),p(mullion,y+h,l+.025),p(mullion,y+h,l-.025),white);
  b.quad(p(x+d,y,l-.34),p(x+d,y,l-.12),p(x+d,y+h,l-.12),p(x+d,y+h,l-.34),shutter);
  b.quad(p(x+d,y,r+.12),p(x+d,y,r+.34),p(x+d,y+h,r+.34),p(x+d,y+h,r+.12),shutter);
}
// Two sashes in one frame under shared shutters, on the west gable.
function pairX(b,g,x,z,y,w=1.74,h=1.42){
  const s=seat(y,h,[x,y,z-w/2],[x,y,z+w/2]);if(!s)return;[y,h]=s;
  const d=-.055,l=z-w/2,r=z+w/2,face=x+d-.02,bar=x+d-.04;
  b.quad(p(x+d,y-.12,l-.13),p(x+d,y-.12,r+.13),p(x+d,y+h+.12,r+.13),p(x+d,y+h+.12,l-.13),white);
  g.quad(p(face,y,l),p(face,y,r),p(face,y+h,r),p(face,y+h,l),'#a5bbb5');
  for(const [m,half] of [[z,.07],[z-w/4,.025],[z+w/4,.025]])
    b.quad(p(bar,y,m-half),p(bar,y,m+half),p(bar,y+h,m+half),p(bar,y+h,m-half),white);
  b.quad(p(x+d,y,l-.34),p(x+d,y,l-.12),p(x+d,y+h,l-.12),p(x+d,y+h,l-.34),shutter);
  b.quad(p(x+d,y,r+.12),p(x+d,y,r+.34),p(x+d,y+h,r+.34),p(x+d,y+h,r+.12),shutter);
}
function bayWindow(b,g,a,c,y){
  if(!seat(y,1.34,[a[0],y,a[1]],[c[0],y,c[1]]))return;
  const at=(t,yy,offset=0)=>p(a[0]+(c[0]-a[0])*t,yy,a[1]+(c[1]-a[1])*t+offset);
  b.quad(at(.09,y-.12,.065),at(.91,y-.12,.065),at(.91,y+1.46,.065),at(.09,y+1.46,.065),white);
  g.quad(at(.17,y,.09),at(.83,y,.09),at(.83,y+1.34,.09),at(.17,y+1.34,.09),'#a5bbb5');
  b.quad(at(.49,y,.11),at(.51,y,.11),at(.51,y+1.34,.11),at(.49,y+1.34,.11),white);
}
// A round column on a square plinth under a square cap, in world (site) coordinates.
function column(b,x,z,y0,y1){
  const r=wabanColumnRadius,box=(s,lo,hi)=>{
    const q=[[x-s,z-s],[x+s,z-s],[x+s,z+s],[x-s,z+s]];
    for(let i=0;i<4;i++)b.quad([q[i][0],lo,q[i][1]],[q[(i+1)%4][0],lo,q[(i+1)%4][1]],[q[(i+1)%4][0],hi,q[(i+1)%4][1]],[q[i][0],hi,q[i][1]],white);
  };
  box(r+.03,y0,y0+.22);box(r+.04,y1-.16,y1);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,c=(i+1)*Math.PI/4;
    b.quad([x+r*Math.cos(a),y0+.22,z+r*Math.sin(a)],[x+r*Math.cos(a),y1-.16,z+r*Math.sin(a)],[x+r*Math.cos(c),y1-.16,z+r*Math.sin(c)],[x+r*Math.cos(c),y0+.22,z+r*Math.sin(c)],white);
  }
}
function sharedRoof(b){
  const ranges=[
    {box:[235.1,732.6,244.3,741.4],at:(x,z)=>43.75+2.30*Math.max(0,1-Math.abs(x-239.6)/(x<239.6?4.5:4.7))},
    {box:[240.1,732.6,249.1,739.4],at:(x,z)=>43.75+2.07*Math.max(0,1-Math.abs(z-736)/(z<736?3.4:3.4))},
    {box:[233.1,739.4,244.4,747.4],at:(x,z)=>43.75+2.30*Math.max(0,1-Math.abs(z-743.4)/4)},
    {box:[244.3,739.3,249.1,747.4],at:(x,z)=>41.55+2.17*Math.max(0,1-Math.abs(z-743.4)/(z<743.4?4.1:4))}
  ];
  const axis=(a,c,breaks)=>[...new Set([a,c,...breaks,...Array.from({length:Math.ceil((c-a)/.38)},(_,i)=>Math.min(c,a+i*.38))])].sort((x,y)=>x-y);
  const xs=axis(233.1,249.1,[235.1,239.6,240.1,244.3,244.4]);
  const zs=axis(732.6,747.4,[736,739.3,739.4,741.4,743.4]);
  const cells=[];
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
    const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;
    const active=ranges.filter(r=>x>=r.box[0]&&x<=r.box[2]&&z>=r.box[1]&&z<=r.box[3]);
    if(!active.length)continue;
    const y=(xx,zz)=>Math.max(...active.map(r=>r.at(xx,zz)));
    const a=p(xs[i],y(xs[i],zs[j]),zs[j]),c=p(xs[i+1],y(xs[i+1],zs[j]),zs[j]);
    const d=p(xs[i+1],y(xs[i+1],zs[j+1]),zs[j+1]),e=p(xs[i],y(xs[i],zs[j+1]),zs[j+1]);
    b.quad(a,c,d,e,slate);cells.push({i,j,a,c,d,e});
  }
  // Where a lower wing meets the tall range, close the short vertical step.
  const grid=new Map(cells.map(c=>[c.i+','+c.j,c]));
  for(const cell of cells){
    const east=grid.get((cell.i+1)+','+cell.j),south=grid.get(cell.i+','+(cell.j+1));
    if(east&&Math.max(Math.abs(cell.c[1]-east.a[1]),Math.abs(cell.d[1]-east.e[1]))>.12)
      b.quad(cell.c,east.a,east.e,cell.d,siding);
    if(south&&Math.max(Math.abs(cell.e[1]-south.a[1]),Math.abs(cell.d[1]-south.c[1]))>.12)
      b.quad(cell.e,cell.d,south.c,south.a,siding);
  }
}
export function addWabanHouse(_building,hAt,{trim,roofs,plainWindows}){
  groundAt=hAt;
  const ground=Math.min(...[[233,742.8],[240,734.8],[249,743.8]].map(q=>hAt(...q)))-.2;
  for(const [a,c,top] of [
    [[235.1,732.6],[249.1,732.6],43.75],[[249.1,732.6],[249.1,739.3],43.75],
    [[249.1,739.3],[249.1,747.4],41.55],[[249.1,747.4],[244.4,747.4],41.55],
    [[244.4,747.4],[233.1,747.4],43.75],[[233.1,747.4],[233.1,739.6],43.75],
    [[233.1,739.6],[235.1,739.6],43.75],[[235.1,739.6],[235.1,732.6],43.75]
  ])lap(trim,a,c,ground,top);
  // Main north-south roof, east cross roof, steep west-front cross gable,
  // and the visibly lower south-east wing.
  sharedRoof(roofs);
  trim.tri(p(233.1,43.75,739.4),p(233.1,46.05,743.4),p(233.1,43.75,747.4),siding);
  // White verge boards and a lighter projecting eave outline the street gable.
  trim.quad(p(232.92,43.71,739.26),p(232.92,46.11,743.4),p(232.92,46.26,743.4),p(232.92,43.86,739.26),white);
  trim.quad(p(232.92,46.11,743.4),p(232.92,43.71,747.54),p(232.92,43.86,747.54),p(232.92,46.26,743.4),white);
  trim.quad(p(232.92,43.67,739.25),p(244.5,43.67,739.25),p(244.5,43.9,739.25),p(232.92,43.9,739.25),white);
  trim.quad(p(232.92,43.67,747.55),p(244.5,43.67,747.55),p(244.5,43.9,747.55),p(232.92,43.9,747.55),white);
  trim.tri(p(249.1,43.75,732.6),p(249.1,45.82,736),p(249.1,43.75,739.4),siding);
  trim.tri(p(249.1,41.55,739.3),p(249.1,43.72,743.4),p(249.1,41.55,747.4),siding);
  trim.tri(p(235.1,43.75,732.6),p(239.6,46.05,732.6),p(244.3,43.75,732.6),siding);
  // The street gable: a paired window below, one window above, one in the attic.
  pairX(trim,plainWindows,233.1,743.3,ground+1.18);
  windowX(trim,plainWindows,233.1,743.35,ground+4.13);
  windowX(trim,plainWindows,233.1,743.38,44.13,.72,.93);
  // One brick chimney rises from the cross-gable ridge behind the street gable.
  {
    const [cx,cz]=[241.0,743.4],hw=.34,hd=.5,lo=45.6,top=46.85,brick='#8b5546';
    const q=[[cx-hw,cz-hd],[cx+hw,cz-hd],[cx+hw,cz+hd],[cx-hw,cz+hd]];
    for(let i=0;i<4;i++)wall(trim,q[i],q[(i+1)%4],lo,top,brick);
    trim.quad(p(cx-hw,top,cz-hd),p(cx+hw,top,cz-hd),p(cx+hw,top,cz+hd),p(cx-hw,top,cz+hd),'#3a3330');
    const cap=[[cx-hw-.05,cz-hd-.05],[cx+hw+.05,cz-hd-.05],[cx+hw+.05,cz+hd+.05],[cx-hw-.05,cz+hd+.05]];
    for(let i=0;i<4;i++)wall(trim,cap[i],cap[(i+1)%4],top-.14,top,'#7a4a3d');
  }
  for(const z of [735.4,738.15])windowX(trim,plainWindows,235.1,z,ground+5.15,.84,1.28);
  // Google Earth's 3D view puts the two south windows east of the bay well
  // clear of it, two to a storey.
  for(const [x,z] of [[241.2,747.4],[243.2,747.4],[246.6,747.4],[238.3,732.6],[243.8,732.6]]){
    windowZ(trim,plainWindows,x,z,ground+1.05,x>244.4?.81:1.02,1.38);
    if(x<244.4)windowZ(trim,plainWindows,x,z,ground+4.04,1,1.38);
  }
  // Earth 3D: the tall east gable has one central column of three windows;
  // the lower south-east wing's gable has two windows above, a window and a
  // door below.
  for(const y of [ground+1.03,ground+4.03])windowX(trim,plainWindows,249.1,736,y);
  windowX(trim,plainWindows,249.1,736,44.13,.72,.93);
  windowX(trim,plainWindows,249.1,741.7,ground+1.03);
  for(const z of [741.9,745])windowX(trim,plainWindows,249.1,z,ground+3.55,.9,1.3);
  {
    const z=746.05,foot=hAt(249.3,z-1.2)+.04;
    trim.quad(p(249.16,foot,z-.62),p(249.16,foot,z+.62),p(249.16,foot+2.3,z+.62),p(249.16,foot+2.3,z-.62),white);
    trim.quad(p(249.18,foot+.02,z-.48),p(249.18,foot+.02,z+.48),p(249.18,foot+2.16,z+.48),p(249.18,foot+2.16,z-.48),'#443d34');
  }
  // Two-story canted bay faces south near the west front.
  const bay=[[235.1,747.4],[235.72,748.48],[238.32,748.48],[238.94,747.4]],cap=43.57;
  for(let i=1;i<bay.length;i++){
    lap(trim,bay[i-1],bay[i],ground,cap);
    for(const y of [ground+1.03,ground+3.94])bayWindow(trim,plainWindows,bay[i-1],bay[i],y);
  }
  roofs.quad(p(234.9,cap+.11,747.25),p(239.15,cap+.11,747.25),p(238.45,cap+.11,748.65),p(235.6,cap+.11,748.65),slate);
  trim.quad(p(235.55,cap+.05,748.58),p(238.5,cap+.05,748.58),p(238.5,cap+.24,748.58),p(235.55,cap+.24,748.58),white);
  for(const [a,c] of [[[234.97,747.33],[235.62,748.58]],[[238.43,748.58],[239.08,747.33]]])
    trim.quad(p(a[0],cap+.05,a[1]),p(c[0],cap+.05,c[1]),p(c[0],cap+.24,c[1]),p(a[0],cap+.24,a[1]),white);
  // The photograph shows white panels between the bay's storeys and a white
  // frieze with brackets under its flat cap.
  for(let i=1;i<bay.length;i++){
    const a=bay[i-1],c=bay[i],l=Math.hypot(c[0]-a[0],c[1]-a[1]),nx=-(c[1]-a[1])/l,nz=(c[0]-a[0])/l;
    const at=(t,y,o)=>p(a[0]+(c[0]-a[0])*t+nx*o,y,a[1]+(c[1]-a[1])*t+nz*o);
    const face=(t0,t1,y0,y1,o,color)=>trim.quad(at(t0,y0,o),at(t1,y0,o),at(t1,y1,o),at(t0,y1,o),color);
    face(0,1,ground+2.49,ground+3.82,.05,white);
    const m=.14/l;
    face(m,1-m,ground+2.66,ground+3.65,.065,'#e2ddd1');
    face(m+.03/l,1-m-.03/l,ground+2.69,ground+3.62,.075,white);
    face(0,1,cap-.48,cap,.05,white);
    // Brackets at both ends of each face, and one more between on the front.
    for(const t of l>2?[.03,.5,.97]:[.12,.88]){
      const w=.05/l;
      face(t-w,t+w,cap-.44,cap,.21,white);
      for(const s of [t-w,t+w])trim.quad(at(s,cap-.44,.05),at(s,cap-.44,.21),at(s,cap,.21),at(s,cap-.12,.05),white);
    }
  }
  // An open porch sits behind the front gable, its deck raised on a white
  // skirt with a railing between the column pairs and treads down the middle.
  const porchY=wabanDeckHeight(hAt),canopy=40.45,base=wabanStepBase(hAt);
  const [x0,z0,x1,z1]=[232.1,734.6,235.1,739.55];
  trim.quad(p(x0,porchY,z0),p(x1,porchY,z0),p(x1,porchY,z1),p(x0,porchY,z1),'#b6aa95');
  roofs.quad(p(x0-.18,canopy,z0-.2),p(x1+.12,canopy+.17,z0-.2),p(x1+.12,canopy+.17,z1+.2),p(x0-.18,canopy,z1+.2),slate);
  for(const [x,z] of wabanColumns)column(trim,x,z,porchY,canopy);
  trim.quad(p(x0-.18,canopy-.16,z0-.2),p(x0-.18,canopy-.16,z1+.2),p(x0-.18,canopy+.04,z1+.2),p(x0-.18,canopy+.04,z0-.2),white);
  // The skirt, in world coordinates: the west front either side of the treads, and both ends.
  const {x:front,tread,count,z0:s0,z1:s1}=wabanSteps,low=Math.min(base,hAt(x0,733.4),hAt(x1,733.4))-.08;
  const skirt=(a,c)=>{
    trim.quad([a[0],low,a[1]],[c[0],low,c[1]],[c[0],porchY,c[1]],[a[0],porchY,a[1]],white);
    const l=Math.hypot(c[0]-a[0],c[1]-a[1]),nx=-(c[1]-a[1])/l*.012,nz=(c[0]-a[0])/l*.012,i=.1/l;
    const A=[a[0]+(c[0]-a[0])*i+nx,a[1]+(c[1]-a[1])*i+nz],C=[c[0]-(c[0]-a[0])*i+nx,c[1]-(c[1]-a[1])*i+nz];
    trim.quad([A[0],low+.1,A[1]],[C[0],low+.1,C[1]],[C[0],porchY-.12,C[1]],[A[0],porchY-.12,A[1]],'#6f6a61');
  };
  skirt([front,733.4],[front,s0]);skirt([front,s1],[front,738.35]);
  skirt([x1,733.4],[front,733.4]);skirt([front,738.35],[x1,738.35]);
  // Two treads and their risers.
  for(let k=1;k<=count;k++){
    const y=base+(porchY-base)*(count+1-k)/(count+1),xa=front-tread*k,xb=front-tread*(k-1);
    trim.quad([xa,y,s1],[xb,y,s1],[xb,y,s0],[xa,y,s0],'#c9c1b2');
    trim.quad([xa,low,s1],[xa,low,s0],[xa,y,s0],[xa,y,s1],white);
    for(const z of [s0,s1])trim.quad([xa,low,z],[xb,low,z],[xb,y,z],[xa,y,z],white);
  }
  trim.quad([front,low,s1],[front,low,s0],[front,porchY,s0],[front,porchY,s1],white);
  // The railing: a top and bottom rail with square balusters.
  for(const [rx0,rz0,rx1,rz1] of wabanRails){
    const along=rx1-rx0>rz1-rz0,len=along?rx1-rx0:rz1-rz0,cx=(rx0+rx1)/2,cz=(rz0+rz1)/2;
    const at=(t,y,o)=>along?[rx0+t,y,cz+o]:[cx+o,y,rz0+t];
    for(const o of [-.03,.03])for(const [lo,hi] of [[porchY+.08,porchY+.14],[porchY+.8,porchY+.88]])
      trim.quad(at(0,lo,o),at(len,lo,o),at(len,hi,o),at(0,hi,o),white);
    trim.quad(at(0,porchY+.88,-.04),at(len,porchY+.88,-.04),at(len,porchY+.88,.04),at(0,porchY+.88,.04),white);
    const n=Math.max(1,Math.round(len/.14));
    for(let i=1;i<n;i++){
      const t=i*len/n;
      for(const o of [-.022,.022])trim.quad(at(t-.022,porchY+.14,o),at(t+.022,porchY+.14,o),at(t+.022,porchY+.8,o),at(t-.022,porchY+.8,o),white);
    }
  }
  // The door is inside the porch.
  trim.quad(p(235.02,porchY,736.28),p(235.02,porchY,737.95),p(235.02,porchY+2.35,737.95),p(235.02,porchY+2.35,736.28),white);
  trim.quad(p(234.985,porchY+.03,736.43),p(234.985,porchY+.03,737.8),p(234.985,porchY+2.2,737.8),p(234.985,porchY+2.2,736.43),'#443d34');
}
