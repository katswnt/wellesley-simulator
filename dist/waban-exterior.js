// Waban House, 756 Washington Street. The NIOST office photograph supports
// the west gable, north-set porch and south bay. 2025 aerial and 2021 3DEP
// returns fix the four roof ranges; heights are in the campus datum.
const siding='#b7b9b5',line='#9fa39e',white='#f5f1e7',slate='#5e6463',shutter='#34483d';
// The ground-wall calibration is about 1.2 m north of the EPT sample grid.
const p=(x,y,z)=>[x,y,z-1.2];
const wall=(b,a,c,low,high,color=siding)=>b.quad(p(a[0],low,a[1]),p(c[0],low,c[1]),p(c[0],high,c[1]),p(a[0],high,a[1]),color);
function lap(b,a,c,low,high){
  wall(b,a,c,low,high);
  for(let y=low+.26;y<high-.08;y+=.235)wall(b,a,c,y,y+.012,line);
}
function windowZ(b,g,x,z,y,w=1.02,h=1.42){
  const d=z>740?.055:-.055,l=x-w/2,r=x+w/2;
  b.quad(p(l-.13,y-.12,z+d),p(r+.13,y-.12,z+d),p(r+.13,y+h+.12,z+d),p(l-.13,y+h+.12,z+d),white);
  g.quad(p(l,y,z+d+.02),p(r,y,z+d+.02),p(r,y+h,z+d+.02),p(l,y+h,z+d+.02),'#a5bbb5');
  b.quad(p(x-.025,y,z+d+.04),p(x+.025,y,z+d+.04),p(x+.025,y+h,z+d+.04),p(x-.025,y+h,z+d+.04),white);
  wall(b,[l-.34,z+d+.06],[l-.12,z+d+.06],y,y+h,shutter);
  wall(b,[r+.12,z+d+.06],[r+.34,z+d+.06],y,y+h,shutter);
}
function windowX(b,g,x,z,y,w=.95,h=1.42){
  const d=x<240?-.055:.055,l=z-w/2,r=z+w/2;
  const face=x+d+(x<240?-.02:.02),mullion=x+d+(x<240?-.04:.04);
  b.quad(p(x+d,y-.12,l-.13),p(x+d,y-.12,r+.13),p(x+d,y+h+.12,r+.13),p(x+d,y+h+.12,l-.13),white);
  g.quad(p(face,y,l),p(face,y,r),p(face,y+h,r),p(face,y+h,l),'#a5bbb5');
  b.quad(p(mullion,y,l-.025),p(mullion,y,l+.025),p(mullion,y+h,l+.025),p(mullion,y+h,l-.025),white);
  b.quad(p(x+d,y,l-.34),p(x+d,y,l-.12),p(x+d,y+h,l-.12),p(x+d,y+h,l-.34),shutter);
  b.quad(p(x+d,y,r+.12),p(x+d,y,r+.34),p(x+d,y+h,r+.34),p(x+d,y+h,r+.12),shutter);
}
function bayWindow(b,g,a,c,y){
  const at=(t,yy,offset=0)=>p(a[0]+(c[0]-a[0])*t,yy,a[1]+(c[1]-a[1])*t+offset);
  b.quad(at(.09,y-.12,.065),at(.91,y-.12,.065),at(.91,y+1.46,.065),at(.09,y+1.46,.065),white);
  g.quad(at(.17,y,.09),at(.83,y,.09),at(.83,y+1.34,.09),at(.17,y+1.34,.09),'#a5bbb5');
  b.quad(at(.49,y,.11),at(.51,y,.11),at(.51,y+1.34,.11),at(.49,y+1.34,.11),white);
}
function post(b,x,z,y0,y1){
  const r=.12,a=[x-r,z-r],c=[x+r,z-r],d=[x+r,z+r],e=[x-r,z+r];
  for(const [u,v] of [[a,c],[c,d],[d,e],[e,a]])wall(b,u,v,y0,y1,white);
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
  for(const z of [741.65,745.03])for(const y of [ground+1.18,ground+4.13])windowX(trim,plainWindows,233.1,z,y);
  windowX(trim,plainWindows,233.1,743.38,44.13,.72,.93);
  for(const z of [735.4,738.15])windowX(trim,plainWindows,235.1,z,ground+5.15,.84,1.28);
  for(const [x,z] of [[238.9,747.4],[242,747.4],[246.6,747.4],[238.3,732.6],[243.8,732.6]]){
    windowZ(trim,plainWindows,x,z,ground+1.05,x>244.4?.81:1.02,1.38);
    if(x<244.4)windowZ(trim,plainWindows,x,z,ground+4.04,1,1.38);
  }
  for(const z of [735.1,738.2])for(const y of [ground+1.03,ground+4.03])windowX(trim,plainWindows,249.1,z,y);
  // Two-story canted bay faces south near the west front.
  const bay=[[235.1,747.4],[235.72,748.48],[238.32,748.48],[238.94,747.4]],cap=43.57;
  for(let i=1;i<bay.length;i++){
    lap(trim,bay[i-1],bay[i],ground,cap);
    for(const y of [ground+1.03,ground+3.94])bayWindow(trim,plainWindows,bay[i-1],bay[i],y);
  }
  roofs.quad(p(234.9,cap+.11,747.25),p(239.15,cap+.11,747.25),p(238.45,cap+.11,748.65),p(235.6,cap+.11,748.65),slate);
  trim.quad(p(235.55,cap+.05,748.58),p(238.5,cap+.05,748.58),p(238.5,cap+.24,748.58),p(235.55,cap+.24,748.58),white);
  // An open, walkable porch sits behind the front gable.
  const porchY=Math.max(ground+.24,hAt(233.5,736)+.11),canopy=40.45;
  const [x0,z0,x1,z1]=[232.1,734.6,235.1,739.55];
  trim.quad(p(x0,porchY,z0),p(x1,porchY,z0),p(x1,porchY,z1),p(x0,porchY,z1),'#b6aa95');
  roofs.quad(p(x0-.18,canopy,z0-.2),p(x1+.12,canopy+.17,z0-.2),p(x1+.12,canopy+.17,z1+.2),p(x0-.18,canopy,z1+.2),slate);
  for(const z of [z0+.22,z1-.22])for(const x of [x0+.18,x1-.12])
    post(trim,x,z,porchY,canopy);
  trim.quad(p(x0-.18,canopy-.16,z0-.2),p(x0-.18,canopy-.16,z1+.2),p(x0-.18,canopy+.04,z1+.2),p(x0-.18,canopy+.04,z0-.2),white);
  // The door is inside the porch, with a short west approach.
  trim.quad(p(235.02,porchY,736.28),p(235.02,porchY,737.95),p(235.02,porchY+2.35,737.95),p(235.02,porchY+2.35,736.28),white);
  trim.quad(p(234.985,porchY+.03,736.43),p(234.985,porchY+.03,737.8),p(234.985,porchY+2.2,737.8),p(234.985,porchY+2.2,736.43),'#443d34');
  trim.quad(p(x0-.9,porchY-.16,736.45),p(x0,porchY-.16,736.45),p(x0,porchY,737.8),p(x0-.9,porchY-.16,737.8),'#aaa08f');
}
