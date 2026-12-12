// Shepley Bulfinch’s completed Vivian A. Kao ’04 Health and Counseling Center.
// Public exterior photographs by James Ewing / JBSA (Bowdoin and Bensonwood),
// the College’s named west façade, and the spring 2025 MassGIS orthophoto.
import {sillClears,triangles} from './landscape-kit.js';
import {kaoCottageSeam,kaoLocal,kaoPoint,kaoWingLocal,kaoWestLobbyU,kaoTables,kaoSeats,createKaoCourt} from './kao-site.js';

// Cut the old hospital off the 2021 survey without re-triangulating the intact
// cottage. The matching wall cutter uses the same vertical plane at the join.
function distanceToSeam(p){return kaoLocal(p[0],p[2])[1]-kaoCottageSeam;}
function crossSeam(a,b,d,e){return a.map((v,i)=>v+(b[i]-v)*d/(d-e));}
export function cottageWall(p,q){
  const d=distanceToSeam(p),e=distanceToSeam(q);
  if(d<0&&e<0)return null;
  return [d<0?crossSeam(p,q,d,e):p,e<0?crossSeam(p,q,d,e):q];
}
export function addCottageRoof(batch,roof,tone){
  const points=[];for(let i=0;i<roof.v.length;i+=3)points.push(roof.v.slice(i,i+3).map(v=>v/10));
  for(let i=0;i<roof.t.length;i+=3){
    const source=roof.t.slice(i,i+3).map(index=>points[index]),part=[];
    for(let j=0;j<3;j++){
      const a=source[(j+2)%3],b=source[j],d=distanceToSeam(a),e=distanceToSeam(b);
      if((d>=0)!==(e>=0))part.push(crossSeam(a,b,d,e));
      if(e>=0)part.push(b);
    }
    for(let j=1;j+1<part.length;j++){
      const pts=[part[0],part[j],part[j+1]];
      batch.tri(...pts,tone,pts.map(([x,,z])=>[x/3,z/3]));
    }
  }
}

const iron='#474b45',wood='#a98357',stone='#bcbab0';
const outlines={
  '0':['111','101','101','101','111'],'4':['101','101','111','001','001'],
  A:['010','101','111','101','101'],C:['111','100','100','100','111'],D:['110','101','101','101','110'],
  E:['111','100','110','100','111'],G:['111','100','101','101','111'],H:['101','101','111','101','101'],
  I:['1','1','1','1','1'],K:['101','101','110','101','101'],L:['100','100','100','100','111'],
  N:['1001','1101','1011','1001','1001'],O:['111','101','101','101','111'],R:['110','101','110','101','101'],
  S:['111','100','111','001','111'],T:['111','010','010','010','010'],U:['101','101','101','101','111'],
  V:['101','101','101','101','010'],'.':['0','0','0','0','1'],'’':['1','1','0','0','0']
};
function lettering(face,line,x,base,cell,depth){
  for(const letter of line){
    const glyph=outlines[letter];if(!glyph){x+=cell*2.5;continue;}
    glyph.forEach((row,i)=>{
      for(const match of row.matchAll(/1+/g)){
        const left=x+match.index*cell,y=base+(4-i)*cell;
        face.rect(left,left+match[0].length*cell,y,y+cell,depth,'#e8e2cf');
      }
    });
    x+=cell*(glyph[0].length+1.15);
  }
}

export function addKaoExterior(parts,ground,makeFace,shrub){
  const {trim,bricks,roofs}=parts;
  // Local u runs northeast along the foundation, v southeast toward the
  // cottage. The sloping site meets the upper entrance on the south terrace.
  function point(u,y,v){const [x,z]=kaoPoint(u,v);return [x,y,z];}
  const grade=(u,v)=>ground(...kaoPoint(u,v));
  const mid=44.85,high=48.92,low=38.95;
  const face=(a,b)=>makeFace(kaoPoint(...a),kaoPoint(...b),-1,trim,ground);
  const roof=(poly,h,tone)=>{
    for(const tri of triangles(poly,[])){
      const points=tri.map(([u,v])=>point(u,h,v));
      roofs.tri(...points,tone,tri.map(([u,v])=>[u/3,v/3]));
    }
  };
  const cap=(f,top)=>f.box(-.04,f.len+.04,top-.13,top+.025,-.02,.085,iron);
  function brick(f,l,r,lo,top){
    const q=[[l,lo,0],[r,lo,0],[r,top,0],[l,top,0]];
    bricks.quad(...q.map(p=>f.p(...p)),stone,[[0,0],[(r-l)/3.4,0],[(r-l)/3.4,(top-lo)/3.4],[0,(top-lo)/3.4]]);
  }
  function panel(f,l,r,lo,hi,d=.042){
    f.rect(l,r,lo,hi,d,wood);
    // Horizontal wood grain cladding cut into large panels with dark reveals.
    for(let h=lo+.18;h<hi-.02;h+=.15)f.rect(l,r,h,h+.012,d+.008,'#94734e');
    const n=Math.max(1,Math.round((r-l)/2.45));
    for(let j=1;j<n;j++){const t=l+(r-l)*j/n;f.rect(t-.019,t+.019,lo,hi,d+.018,'#6c6254');}
    for(let h=lo+1.32;h<hi-.17;h+=1.32)f.rect(l,r,h,h+.032,d+.017,'#6d6454');
  }
  function glass(f,l,r,lo,hi,n,d=.085,segments=n>2?6:2){
    const q=.057,gray=['#8ba6a7','#89a5a1','#8a9f9c','#8aa2a3'];
    f.rect(l-.06,r+.06,lo-.075,hi+.07,d,iron);
    for(let i=0;i<n;i++){
      const a=l+(r-l)*i/n+q,b=l+(r-l)*(i+1)/n-q,shade=gray[i%gray.length];
      if(!sillClears(ground,f.p(a,lo+.045),f.p(b,lo+.045)))continue;
      f.rect(a,b,lo+.045,hi-.03,d+.009,shade);
      const height=(x,layer)=>{
        const bank=.49+.15*Math.sin(.82*x)+.064*Math.sin(2.18*x+.22*lo);
        const small=.041*Math.sin(5.9*x+lo)+.030*Math.sin(9.55*x+.34*lo);
        return lo+(hi-lo)*(bank+(layer===0?.16+small*.6:small));
      };
      // Two continuous, irregular tree lines reflect across the panes. The
      // brighter distant canopy sits behind the darker growth near the path.
      for(let j=0;j<segments;j++){
        const left=a+(b-a)*j/segments,right=a+(b-a)*(j+1)/segments;
        for(let layer=0;layer<2;layer++){
          const ref=d+.013+.003*layer;
          f.quad([[left,lo+.045,ref],[right,lo+.045,ref],[right,height(right,layer),ref],[left,height(left,layer),ref]],layer?'#415e53':'#647c6f');
        }
      }
    }
  }

  function door(f,x,y,d=.12){
    const w=1.86;glass(f,x-w/2,x+w/2,y,y+2.45,2,d);
    for(const at of [x-.14,x+.14])f.rect(at-.016,at+.016,y+.70,y+1.37,d+.035,'#bec6bc');
    f.rect(x-w/2,x+w/2,y+2.18,y+2.24,d+.021,iron);
  }
  // The lower lobby and upper doors are on different levels of the slope.
  const west=face([kaoWestLobbyU,0],[kaoWestLobbyU,19.35]);
  for(let i=0;i<kaoWingLocal.length;i++){
    const a=kaoWingLocal[i],b=kaoWingLocal[(i+1)%kaoWingLocal.length];
    const f=face(a,b);
    const commonWall=a[1]===kaoCottageSeam&&b[1]===kaoCottageSeam&&a[0]<b[0];
    if(commonWall)continue;
    brick(f,0,f.len,low,high);cap(f,high);
    if(f.len<5)continue;
    const westward=Math.abs(a[0]-b[0])<.02&&b[1]>a[1];
    const upperEntry=Math.abs(b[1]-19.35)<.01&&Math.abs(a[1]-19.35)<.01;
    if(westward||upperEntry)continue;
    if(a[1]===0&&b[1]===0){
      // Ewing's completed-building photograph registers this long elevation
      // between the stair enclosure and the taller glazed lobby return.
      // https://www.bowdoinconstruction.com/experiences/wellesley-college-vivian-a-kao-04-health-counseling-center/
      panel(f,0,f.len,44.02,high-.12);
      for(const [l,r,n] of [[5.45,6.72,1],[7.90,9.19,1],[12.00,13.32,1],[14.61,15.67,1],
        [18.71,19.96,1],[22.03,23.25,1],[26.22,28.35,1],[30.55,33.36,2]]){
        glass(f,l,r,45.08,47.72,n);
      }
      for(const [l,r,n] of [[6.78,7.94,1],[10.91,12.14,1],[15.61,16.85,1],[19.84,23.18,2],[28.42,33.36,3]]){
        glass(f,l,r,l>28?41.10:41.74,43.96,n,.085,2);
      }
    }else if(f.len>20){
      panel(f,0,f.len,mid+.04,high-.12);
      for(let x=1.75;x<f.len-1;x+=3.35){glass(f,x-.5,x+.5,mid+.8,high-.64,1);glass(f,x-.45,x+.45,41.47,43.34,1);}
    }else if(f.len>7){
      panel(f,.08,f.len*.62,mid+.07,high-.13);
      glass(f,f.len*.25,f.len*.25+1.04,mid+.8,high-.62,1);
      if(f.len>9)glass(f,f.len*.72,f.len*.86,41.55,43.32,1);
    }
  }
  roof(kaoWingLocal,high,'#d2d1c3');
  // The taller wood box projects above the shaded ground-level window wall.
  const woodFace=face([.07,0],[.07,6.12]);
  woodFace.box(0,6.12,mid-.07,high+.42,-1.02,0,wood);
  panel(woodFace,0,6.12,mid-.03,high+.38,.036);cap(woodFace,high+.45);
  glass(woodFace,.12,2.14,mid+1.05,high-.53,1,.071);
  lettering(woodFace,'VIVIAN A. KAO ’04',.28,mid+.48,.046,.10);
  lettering(woodFace,'HEALTH AND COUNSELING CENTER',.28,mid+.13,.044,.10);
  const woodTop=[[.04,-.025],[4.85,-.025],[4.85,6.17],[.04,6.17]];
  roof(woodTop,high+.45,'#d0d0c1');
  for(let i=0;i<woodTop.length;i++){
    const f=face(woodTop[i],woodTop[(i+1)%4]);f.rect(0,f.len,high,high+.44,0,wood);cap(f,high+.45);
  }
  // Separate the deeper ground-level warm bay from the continuous upper
  // window ribbon. Positive depth from the west face points downhill.
  const lower=face([1.05,0],[1.05,6.05]);
  glass(lower,.10,5.98,40.83,mid-.18,3);
  // The upper ribbon is eleven storey-high panes, wide and narrow in turn.
  for(let i=0,x=6.19,w=(18.50-6.19)/8.75;i<11;i++){
    const r=x+(i%2?.75*w:w);glass(west,x,r,mid+.56,high-.80,1);x=r;
  }
  for(const y of [mid+.08,high-.23])west.rect(6.06,18.64,y,y+.045,.069,'#95988e');
  // Ground glazing runs past the lobby door; the rest of the storey is dark
  // gray stacked masonry stepping into the slope, as the campus map shows.
  glass(west,6.19,13.10,41.49,mid-.20,3);
  const foot=Math.min(grade(kaoWestLobbyU,13.1),grade(kaoWestLobbyU,18.64))-.1;
  west.rect(13.22,18.64,foot,mid-.12,.07,'#5d5e5a');
  for(let y=foot+.19;y<mid-.16;y+=.19)west.rect(13.22,18.64,y,y+.022,.076,'#4b4c49');
  const lobbyY=grade(kaoWestLobbyU,10.35)+.045;door(west,10.35,lobbyY,.135);
  // A flat glass canopy on dark brackets shelters the lobby door.
  west.box(10.35-1.25,10.35+1.25,lobbyY+2.78,lobbyY+2.86,.12,1.45,'#a9bbb8');
  for(const x of [10.35-.95,10.35+.95])west.box(x-.04,x+.04,lobbyY+2.86,lobbyY+3.05,.12,1.32,iron);
  const upper=face([1.55,19.35],[10.35,19.35]);
  glass(upper,.15,4.99,mid-.32,high-.74,3);
  door(upper,5.72-1.55,Math.max(grade(5.72,19.35)+.09,mid-.32),.143);
  panel(upper,6.05,8.77,mid+.02,high-.14);
  // Higher gray stair enclosure at the far (lower service-road) end.
  const stair=[[29.45,5.0],[34.45,5.0],[34.45,11.3],[29.45,11.3]];
  roof(stair,high+.73,'#c4c5ba');
  for(let i=0;i<4;i++){const f=face(stair[i],stair[(i+1)%4]);brick(f,0,f.len,high-.01,high+.71);cap(f,high+.73);}

  // Abutting terrace pavers, planted edge, café tables and a rail along the
  // approach are visible from the public paths in both project photo sets.
  const court=createKaoCourt(ground),pavers=trim.part('pavement');
  court.faces.forEach((face,i)=>pavers.tri(...face,court.tones[i]));
  const base=([x,y,z])=>[x,y-.12,z];
  for(const [a,b] of court.sides){
    const length=Math.hypot(a[0]-b[0],a[2]-b[2]);
    bricks.quad(a,b,base(b),base(a),'#a09988',[[0,0],[length/3,0],[length/3,.04],[0,.04]]);
  }
  const floor=(u,v)=>court.height(...kaoPoint(u,v));
  function rail(u0,u1,v){
    const f=face([u0,v],[u1,v]);const n=Math.ceil(f.len/1.6);
    for(let j=0;j<=n;j++){
      const s=f.len*j/n,y=floor(u0+s,v)-.01;
      f.box(s-.035,s+.035,y,y+.93,-.035,.035,iron);
      if(j<n){const end=f.len*(j+1)/n,y2=floor(u0+end,v)-.01;
        for(const h of [.40,.89])f.quad([[s,y+h,-.03],[end,y2+h,-.03],[end,y2+h+.044,.03],[s,y+h+.044,.03]],iron);
      }
    }
  }
  for(const v of [8.95,11.70])rail(-15,-6.15,v);
  function table(u,v){
    const y=floor(u,v),at=[u,v];
    function disc(a,b,r,tone,n=10,cap=true){for(let j=0;j<n;j++){
      const pos=(k,y,rad)=>{const t=k*2*Math.PI/n;return point(at[0]+rad*Math.cos(t),y,at[1]+rad*Math.sin(t));};
      if(cap)trim.tri(point(at[0],b,at[1]),pos(j,b,r),pos(j+1,b,r),tone);
      trim.quad(pos(j,a,r),pos(j+1,a,r),pos(j+1,b,r),pos(j,b,r),tone);
    }}
    disc(y+.68,y+.73,.60,iron);disc(y-.016,y+.69,.065,iron,6,false);
    for(const offset of kaoSeats){
      const f=face([u-.27,v+offset],[u+.27,v+offset]);
      const h=floor(u,v+offset);
      f.box(.01,.53,h+.42,h+.46,-.22,.22,'#6b695d');
      const back=Math.sign(offset)*.205;
      f.box(.01,.53,h+.45,h+.89,back-.015,back+.015,'#6b695d');
      for(const x of [.055,.48])for(const d of [-.17,.17]){
        // Four sides, both ends seated in solid material.
        const bottom=floor(u-.27+x,v+offset+d)-.008,top=h+.43;
        for(const side of [-1,1]){
          const a=x+.023*side;
          f.rect(x-.023,x+.023,bottom,top,d+.022*side,iron);
          f.quad([[a,bottom,d-.022],[a,bottom,d+.022],[a,top,d+.022],[a,top,d-.022]],iron);
        }
      }
    }
  }
  for(const [u,v] of kaoTables)table(u,v);
  // Narrow arching blades soften the planted strip shown next to the rail.
  // Their positions avoid the pavers and both clear visitor approaches.
  function grasses(u,v,seed){
    const y=grade(u,v)+.04;
    for(let j=0;j<12;j++){
      const angle=2.40*j+.5*seed,dx=Math.cos(angle),dz=Math.sin(angle);
      const spread=.27+.17*Math.sin(j*4.7+seed),tip=.40+.17*Math.cos(j*3.4+seed);
      const pos=(distance,h,w)=>point(u+dx*distance-dz*w,y+h,v+dz*distance+dx*w);
      const col=['#738558','#8d9a66','#67794f','#9c9d72'][j%4];
      trim.tri(pos(.035,.015,-.032),pos(spread*.56,tip+.08,0),pos(.035,.015,.032),col);
      trim.tri(pos(spread*.44,tip*.86,-.023),pos(spread,tip,0),pos(spread*.43,tip*.87,.023),col);
    }
  }
  for(let i=0;i<20;i++){
    const v=.6+i*.83;if(v>8&&v<12.1)continue;
    grasses(-6.02-.8*(.5+.5*Math.sin(i*3.2)),v,i+2);
  }
  const planting=face([-6.4,0],[-6.4,17]);
  for(const [v,s] of [[.5,1.2],[2.3,.85],[4.1,1.15],[5.8,.74],[7.1,.87],[13.3,1.06],[15.15,.85],[16.6,1.05]]){
    shrub(planting,v,0,grade(-6.4,v)-.06,s,.52+.18*s,Math.floor(v*5));
  }
}
