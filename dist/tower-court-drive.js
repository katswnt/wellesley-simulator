// The Wellesley College landscape master plan, Working Paper 4, p. 17,
// shows the two-storey north porte cochère from College Road. The stone figure
// and enclosing basin follow the two independent views in the Swellesley Report.
// https://www1.wellesley.edu/sites/default/files/assets/departments/facilities/files/1998_landscape_master_planpt2.pdf#page=17
// https://theswellesleyreport.com/artsentertainment/wellesley-outdoor-art-gallery/
import {archRise} from './tower-court-passages.js';

export function addTowerCourtDrive({ashlar,trim,roofs,face,ground,hAt,box,quad}){
  const stone='#c2bfb7',highlight='#d6d0c6',recess='#a8a498',mortar='#99978e',base=46.67;
  const north=-8.14,south=-.05,east=2.99,west=-2.92,ceiling=base+3.83,wallTop=53.16;
  const ash=(f,l,r,lo,hi,d=0,col=stone)=>f.panel(ashlar,l,r,lo,hi,col,d,[[l/2.8,lo/2.8],[r/2.8,lo/2.8],[r/2.8,hi/2.8],[l/2.8,hi/2.8]]);
  const plain=(f,l,r,y,h,d,col)=>f.panel(trim,l,r,y,h,col,d);
  // The service loop returns to College Road on both sides of the porch.
  // Subdivide the surveyed line so the resurfaced drive follows the terrain.
  const drive=[[-289.4,23.6],[-284.4,31.3],[-278.2,36.1],[-272.9,36.7],[-269.5,37.1],[-267,36.2],[-263.7,34.6],[-260.7,30.9],[-258.5,21.9],[-258.2,17.6],[-260.1,12.3]];
  const sections=drive.map(([x,z],i)=>{
    const prev=drive[Math.max(0,i-1)],next=drive[Math.min(i+1,drive.length-1)];
    const dx=next[0]-prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz);
    return [[x+dz/len*2.27,z-dx/len*2.27],[x-dz/len*2.27,z+dx/len*2.27]];
  });
  // It is ploughed with the campus roads; the floor under the shelter stays dry. It is cut across
  // as well as along: laid edge to edge in one piece, it stood up to 0.38 m over the hollow in its
  // middle, above the walk the visitor stands on beneath it.
  const surf=(x,z)=>[x,hAt(x,z)+.172,z],across=4,drivePaving=trim.part('pavement'),shelterFloor=trim.part('sheltered');
  for(let i=1;i<drive.length;i++){
    const last=sections[i-1],next=sections[i],steps=Math.ceil(Math.hypot(drive[i][0]-drive[i-1][0],drive[i][1]-drive[i-1][1])/1.1);
    const station=(side,t)=>[last[side][0]+(next[side][0]-last[side][0])*t,last[side][1]+(next[side][1]-last[side][1])*t];
    const at=(f,t)=>{const a=station(0,t),b=station(1,t);return surf(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);};
    for(let j=0;j<steps;j++)for(let k=0;k<across;k++)
      drivePaving.quad(at(k/across,j/steps),at((k+1)/across,j/steps),at((k+1)/across,(j+1)/steps),at(k/across,(j+1)/steps),'#747573');
  }
  // The pavement widens inside the shelter beneath the ceiling.
  const floorPoint=(u,v)=>[u,ground(u,v)+.188,v];
  for(let i=0;i<4;i++)for(let j=0;j<5;j++){
    const u=west+.12+i*1.424,v=north+.75+j*1.38;
    quad(shelterFloor,[floorPoint(u,v),floorPoint(u,v+1.38),floorPoint(u+1.424,v+1.38),floorPoint(u+1.424,v)],'#737472');
  }
  function portal(f,left,right,center,half,spring,rise,upperWindows){
    const sill=base-.66;
    function pt(t,y,d){return f.at(t,y,d);}
    // The shallow Tudor arch has concentric mouldings. Spandrels and upper
    // wall are solid, and the horizontal returns have real reveals.
    const curve=(u,offset)=>base+archRise(u,half+offset,spring+.35*offset,rise)+offset*.72;
    for(const [a,b]of [[left,center-half],[center+half,right]]){
      ash(f,a,b,sill,wallTop);
      for(let y=base+.36;y<wallTop-.16;y+=.49)plain(f,a,b,y,y+.013,.009,mortar);
    }
    const widths=[0,.09,.15,.22,.31,.39],depths=[-.29,.048,.077,.014,.098,.078];
    const tMax=14;
    for(let i=0;i<tMax;i++){
      const r=-1+i*2/tMax,s=-1+(i+1)*2/tMax;
      for(let k=1;k<widths.length;k++){
        const a=widths[k-1],b=widths[k],p=(q,w,d)=>pt(center+q*(half+w),curve(q*(half+w),w),d);
        quad(trim,[p(r,a,depths[k-1]),p(s,a,depths[k-1]),p(s,b,depths[k]),p(r,b,depths[k])],
          [recess,highlight,stone,recess,highlight][k-1]);
      }
      const a=center+r*half,b=center+s*half,ya=curve(r*half,0),yb=curve(s*half,0);
      quad(ashlar,[pt(a,ya,0),pt(b,yb,0),pt(b,wallTop,0),pt(a,wallTop,0)],stone,
        [[a/2.8,ya/2.8],[b/2.8,yb/2.8],[b/2.8,wallTop/2.8],[a/2.8,wallTop/2.8]]);
      quad(trim,[pt(a,ya,-.015),pt(b,yb,-.015),pt(b,yb,-.42),pt(a,ya,-.42)],recess);
      // Individual voussoirs remain legible just above the inner bead.
      const t=center+r*(half+.32),cy=curve(r*(half+.32),.32);
      quad(trim,[pt(t,cy,.102),pt(t+.022,cy,.102),pt(t+.032,cy+.060,.099),pt(t+.010,cy+.060,.099)],mortar);
    }
    for(const sign of [-1,1]){
      const t=center+sign*half;
      for(let j=1;j<widths.length;j++){
        const i=widths[j-1],k=widths[j],a=t+sign*i,b=t+sign*k;
        quad(trim,[pt(a,sill,depths[j-1]),pt(b,sill,depths[j]),pt(b,curve(sign*(half+k),k),depths[j]),pt(a,curve(sign*(half+i),i),depths[j-1])],j%2?highlight:recess);
      }
      // Weathered bases and shallow carved leaves flank the arch.
      const lo=t+sign*.12,hi=t+sign*.38;
      plain(f,Math.min(lo,hi),Math.max(lo,hi),base-.30,base+.25,.09,'#a4a493');
      for(let i=0;i<6;i++){
        const u=sign*(.39+i*.104)*(half+.245),x=center+u,y=curve(u,.245);
        const a=pt(x-.041,y+.032,.103),b=pt(x,y+.112,.149),c=pt(x+.052,y+.041,.107),d=pt(x,y+.004,.131);
        quad(trim,[a,b,c,d],'#c5c1b5');
      }
      const p1=pt(t,0,-.42),p0=pt(t,0,0);
      quad(trim,[[p1[0],sill,p1[2]],[p0[0],sill,p0[2]],[p0[0],base+spring,p0[2]],[p1[0],base+spring,p1[2]]],recess);
    }
    const courses=[base+3.98,base+4.22,wallTop-.33,wallTop-.11];
    for(const y of courses)plain(f,left,right,y,y+.042,.055,y===wallTop-.11?highlight:mortar);
    // The photograph resolves the grouped upper casements over the arch.
    f.window(center,base+4.25,upperWindows==='four'?2.87:2.18,1.40,upperWindows,.09);
    plain(f,center-1.55,center+1.55,base+5.70,base+5.80,.14,highlight);
    plain(f,left-.045,right+.045,wallTop-.08,wallTop+.12,.095,highlight);
  }
  // North front facing College Road, and the two drive-through elevations.
  portal(face(0,north,1,0,0,-1),west,east,0,1.82,2.26,1.24,'triple');
  portal(face(west,0,0,1,-1,0),north,south,-4.21,2.47,2.39,1.26,'four');
  portal(face(east,0,0,1,1,0),north,south,-4.21,2.47,2.39,1.26,'four');
  for(const u of [west,east])for(const v of [north,south]){
    const y=ground(u,v);box(u,v,.46,.46,y-.23,wallTop,stone);box(u,v,.54,.54,y-.23,y+.46,recess);
    box(u,v,.59,.59,wallTop-.13,wallTop+.18,highlight);
  }
  // Dark timber soffit, cornices, ceiling lantern and the stepped stone curb.
  box(0,-4.10,5.81,8.11,ceiling,ceiling+.10,'#464941');
  for(let u=west+.25;u<east;u+=.34)box(u,-4.10,.018,7.91,ceiling-.014,ceiling,'#3c3d37');
  for(const v of [-6.31,-2.18])box(0,v,5.81,.14,ceiling-.13,ceiling,'#514f45');
  box(0,-4.94,.12,.12,ceiling-.31,ceiling,'#505247');
  box(0,-4.94,.22,.22,ceiling-.65,ceiling-.32,'#f4e9c4');
  for(const y of [ceiling-.67,ceiling-.34])box(0,-4.94,.27,.27,y,y+.05,'#5b5b50');
  for(const u of [-.115,.115])for(const v of [-5.055,-4.825])box(u,v,.028,.028,ceiling-.65,ceiling-.31,'#5a5d52');
  // The main door in the photo stands on a low sill at the back of the porch.
  const door=face(0,-1.20,1,0,0,-1),floor=ground(0,-1.30);
  ash(door,west+.13,east-.13,floor-.55,ceiling+.08,.018,'#86877d');
  for(let y=floor+.30;y<ceiling;y+=.45){
    plain(door,west+.13,east-.13,y,y+.017,.025,'#707469');
    for(let x=west+.43+(Math.round((y-floor)/.45)%2)*.41;x<east-.23;x+=.83)plain(door,x,x+.014,y,y+.44,.026,'#73766b');
  }
  box(0,-1.49,4.26,.91,floor-.10,floor+.20,'#a3a194');
  door.panel(trim,-1.79,1.79,floor+.19,base+3.54,'#787970',.035);
  door.panel(trim,-1.67,1.67,floor+.21,base+3.34,'#44483f',.049);
  for(const side of [-1,1]){
    const left=side<0?-1.13:.025,right=side<0?-.025:1.13;
    plain(door,left,right,floor+.22,base+2.68,.055,'#44453f');
    plain(door,left+.08,right-.08,floor+.36,base+1.04,.073,'#3d413b');
    plain(door,left+.08,right-.08,base+1.16,base+2.58,.073,'#3b4745');
    for(let col=1;col<=4;col++){const x=left+.08+(right-left-.16)*col/5;plain(door,x,x+.012,base+1.15,base+2.58,.078,'#737a6e');}
    for(let y=base+1.38;y<base+2.60;y+=.26)plain(door,left+.08,right-.08,y,y+.012,.078,'#73796f');
    plain(door,side*.22-.017,side*.22+.017,base+1,base+1.21,.085,'#a79d78');
    for(const t of [1.19,1.58,1.78]){const x=side*t;plain(door,x-.045,x+.045,floor+.19,base+3.30,.087,'#96958a');}
    const l=side<0?-1.49:1.26,r=side<0?-1.26:1.49;
    plain(door,l,r,floor+.29,base+2.83,.069,'#545d54');
    for(let y=base+.51;y<base+2.84;y+=.31)plain(door,l,r,y,y+.020,.077,'#8c8d7f');
  }
  // A shallow arched stone head surrounds the old double doors.
  for(let i=0;i<18;i++){
    const a=-1.76+i*3.52/18,b=a+3.52/18,top=t=>base+archRise(t,1.76,2.70,.67);
    quad(trim,[door.at(a,top(a),.081),door.at(b,top(b),.081),door.at(b,top(b)+.17,.111),door.at(a,top(a)+.17,.111)],i%3===0?'#949486':'#a09d90');
    quad(trim,[door.at(a,base+2.67,.065),door.at(b,base+2.67,.065),door.at(b,top(b),.070),door.at(a,top(a),.070)],'#485149');
  }
  // Fallback roof for data without survey triangles.
  return {roof(){
    quad(roofs,[[west,wallTop,north],[east,wallTop,north],[east,wallTop+.55,south],[west,wallTop+.55,south]],'#70948b');
  }};
}
