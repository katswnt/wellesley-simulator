const steel='#647476';
function court(k){
  // Wellesley College's 2018 overall photograph, including the competition
  // floor, folded divider curtain, white steel roof and adjoining tennis bays.
  // https://wellesley-college.files.svdcdn.com/production/components/CPA_2018_ACH_Untitled_HDR2.jpg
  const {W,D,H,b}=k,halfW=7.62,halfD=14.325,line='#252e4d',blue='#193f7e';
  const far=W+46,eave=H*.69,peak=H+.18,white='#e5e8e8',steel='#c3cbd1';
  const xmid=(far-W)/2,span=far+W;
  function mark(x,z,w,d,c=line,y=.028){k.floor(x,z,w,d,c,y);}
  function endFace(x0,x1,y0,y1,z,color){k.face([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],color);}
  function raf(x,z1,y1,z2,y2,w,c){
    b.box(x,(y1+y2)/2,(z1+z2)/2,w,w,Math.hypot(z2-z1,y2-y1),c,0,-Math.atan2(y2-y1,z2-z1));
  }
  function arc(x,z,r,a1,a2,c=line){
    const n=Math.ceil((a2-a1)*r/.35);
    for(let j=0;j<n;j++){
      const a=a1+(a2-a1)*j/n,t=a1+(a2-a1)*(j+1)/n,pt=(angle,r)=>[x+Math.cos(angle)*r,.034,z+Math.sin(angle)*r];
      k.face(pt(a,r-.026),pt(a,r+.026),pt(t,r+.026),pt(t,r-.026),c);
    }
  }
  k.floor(xmid,0,span,2*D,'#989fa8');
  // The walkable part is the competition court. Three blue tennis surfaces
  // remain visible past its eastern sideline, inside the same open hall.
  for(let n=0;n<3;n++){
    const x=W+7.1+n*14.4,w=10.97,d=23.77;
    k.floor(x,0,w+1.35,d+1.08,'#335e8e',.005);
    for(const s of [-1,1]){
      mark(x+s*w/2,0,.05,d,'#dbe4df',.012);mark(x,s*d/2,w,.05,'#dbe4df',.012);
      mark(x+s*4.115,0,.036,d,'#dbe4df',.012);mark(x,s*6.40,8.23,.036,'#dbe4df',.012);
    }mark(x,0,.035,12.8,'#dbe4df',.012);
  }
  for(const side of [-1,1]){
    k.floor(xmid,side*(D-1.06),span,2.12,'#546b93',.009);
    for(let i=0;i<3;i++)mark(xmid,side*(D-.48-i*.60),span,.043,'#d9deda',.015);
  }
  const wood=['#d9b17f','#ddb887','#dab581','#dfba8b','#d5ad7a'];
  for(let i=0;i<58;i++){
    const x=(i-28.5)*(halfW+1.8)/29;
    k.floor(x,0,(halfW+1.8)/29,2*(halfD+.76),wood[i*7%5],.018);
  }
  for(const s of [-1,1]){
    mark(0,s*(halfD+.32),2*(halfW+.67),.64,'#ac815f',.023);
    mark(s*(halfW+.34),0,.68,2*halfD,'#ac815f',.023);
    mark(s*halfW,0,.054,2*halfD);mark(0,s*halfD,2*halfW,.054);
    const z=s*(halfD-1.56);
    k.floor(0,s*(halfD-2.86),3.65,5.72,'#b28768',.023);
    mark(0,s*(halfD-5.72),3.69,.055);for(const edge of [-1,1])mark(edge*1.82,s*(halfD-2.86),.05,5.72);
    arc(0,z,6.75,s===1?Math.PI:0,s===1?Math.PI*2:Math.PI);
    arc(0,s*(halfD-5.72),1.83,0,Math.PI*2);
    const glassZ=s*(halfD-1.13),hoopZ=s*(halfD-1.47),rim=.235;
    // The white backstop is triangulated to the roof. Leave the backboard
    // open between the perimeter and target so the gym is visible through it.
    for(const u of [-.91,.91])b.box(u,3.48,glassZ,.062,1.05,.077,white);
    for(const y of [2.96,4.00])b.box(0,y,glassZ,1.88,.062,.077,white);
    for(const u of [-.295,.295])b.box(u,3.28,glassZ,.035,.48,.079,white);
    for(const y of [3.05,3.51])b.box(0,y,glassZ,.61,.035,.078,white);
    b.box(0,3.01,glassZ,1.92,.067,.13,'#3b536f');
    for(const u of [-.20,.20]){
      raf(u,s*(halfD-.84),3.6,s*(D-.43),eave+.16,.10,white);
      raf(u,s*(halfD-.84),3.6,s*(halfD-1.55),eave+.89,.082,white);
    }
    b.box(0,4.33,s*(halfD-.79),.59,.55,.10,'#2c3543');
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,t=(j+1)*Math.PI/8,pt=(q,r,y)=>[Math.cos(q)*r,y,hoopZ+Math.sin(q)*r];
      k.face(pt(a,rim+.019,3.05),pt(t,rim+.019,3.05),pt(t,rim-.019,3.05),pt(a,rim-.019,3.05),'#c66442');
      for(const twist of [-1,1])k.face(pt(a,rim,3.04),pt(a+.031,rim,3.04),pt(twist*.38+a+.025,.14,2.69),pt(twist*.38+a,.14,2.69),white);
    }
  }
  mark(0,0,2*halfW,.052);arc(0,0,1.83,0,Math.PI*2);
  // Interlocking double-V with a slab serif. The mark reads from the
  // spectator sideline, across the width of the regulation court.
  const logo=(u,v)=>[(.5-v)*2.80,.042,(u-.5)*4.38];
  const ink=(a,b,c,d)=>k.face(logo(...a),logo(...b),logo(...c),logo(...d),blue);
  for(const sign of [-1,1]){
    const mirror=u=>sign===1?u:1-u;
    ink([mirror(.02),.02],[mirror(.235),.02],[mirror(.23),.09],[mirror(.02),.09]);
    ink([mirror(.075),.085],[mirror(.185),.085],[mirror(.385),.92],[mirror(.337),.92]);
    ink([mirror(.336),.92],[mirror(.383),.92],[mirror(.709),.085],[mirror(.595),.085]);
  }
  ink([.26,.02],[.74,.02],[.735,.085],[.265,.085]);
  // End walls follow the two eaves of the hall; the court threshold still
  // opens to the shared corridor. Retractable seating occupies one sideline.
  k.rear(2*W,eave,'#dadcde');endFace(W,far,0,eave,D,'#dcdddf');endFace(-W,far,0,eave,-D,'#d8dbdd');
  for(const x of [-W,far]){
    const q=(y,z)=>[x,y,z];k.face(q(0,-D),q(0,D),q(eave,D),q(eave,-D),'#dcdfe1');
    k.face(q(eave,-D),q(eave,D),q(peak,0),q(peak,0),'#d8dcdf');
  }
  for(const s of [-1,1])for(const x of [-W+2.12,W+3.4,W+18.2,W+33.1]){
    const z=s*(D-.13),inward=z-s*.039;
    endFace(x-.79,x+.79,0,2.32,z,'#bec5c9');endFace(x-.70,x+.70,.06,2.21,inward,'#737c84');
    endFace(x-.49,x-.15,1.14,1.89,inward-s*.013,'#475767');endFace(x+.15,x+.49,1.14,1.89,inward-s*.013,'#475767');
  }
  for(const s of [-1,1])k.face([-W,eave,s*D],[far,eave,s*D],[far,peak,0],[-W,peak,0],'#e2e5e6');
  for(let x=-W+.52;x<far;x+=5.2){
    for(const s of [-1,1]){
      raf(x,s*(D-.13),.15,s*(D-.13),eave,.16,steel);
      raf(x,s*(D-.13),3.02,s*(D-1.87),eave+.02,.13,white);
      raf(x,s*D,eave-.14,0,peak-.14,.19,white);
      raf(x,s*D,eave-.33,0,peak-.88,.11,steel);
      for(let j=0;j<5;j++){
        const t=j/5,v=(j+1)/5;
        raf(x,s*D*(1-t),eave+(peak-eave)*t-.23,s*D*(1-v),eave+(peak-eave)*v-.42-.42*v,.075,white);
      }
      k.strip(x,s*D*.51,1.55,.27,(eave+peak)*.5-.97);
    }
  }
  for(const z of [-.72,-.44,0,.44,.72]){
    const y=peak-Math.abs(z)*(peak-eave)-.26;b.box(xmid,y,z*D,span,.08,.08,steel);
  }
  // A parked divider curtain runs under the ridge above the tennis courts.
  for(let i=0;i<4;i++){
    const x=W+2.7+i*12.5,z=i%2?.14:-.14;
    b.box(x,H-1.05,z,12.55,.23,.28,'#727a83');
  }
  for(const z of [-6.2,5.6])for(let j=0;j<4;j++){
    const x=-W+1.55-j*.36,y=.19+j*.22;
    b.box(x,y,z,.40,.11,9.15,'#8d999f');b.box(x-.17,y-.13,z,.071,.22,9.15,'#536577');
  }
  k.solid(-W+.91,-.3,1.74,21.0);
  for(const s of [-1,1])for(let j=0;j<5;j++)k.seat(W-.78,s*(2+j*.57),0,'#365878',Math.PI/2);
  b.box(W-.77,.69,0,.79,1.02,2.52,'#314b6a');k.solid(W-.77,0,.83,2.55);
  const boardZ=-D+.13,bx=-.75;
  endFace(bx-2.45,bx+2.45,4.72,6.70,boardZ,'#d3d8de');endFace(bx-2.40,bx+2.40,4.77,6.66,boardZ+.012,blue);
  for(const [x,y,w,h] of [[0,6.08,1.03,.37],[-1.53,5.78,.61,.38],[1.53,5.78,.61,.38],[0,5.33,.68,.30],[-.88,5.11,.36,.18],[.88,5.11,.36,.18]]){
    endFace(bx+x-w/2,bx+x+w/2,y-h/2,y+h/2,boardZ+.027,'#202d3c');
  }
  // The suspended blue athletic banner in the College photograph has a
  // large white player silhouette. The scoreboard is unlit in this view.
  const pennantX=3.8,pz=0,low=H-2.53,high=H-.37;
  const at=(z,y)=>[pennantX,y,pz+z];
  k.face(at(-1.10,low),at(1.10,low),at(1.10,high),at(-1.10,high),'#264b91');
  function shape(points){const a=at(points[0][0],low+points[0][1]);a[0]-=.012;
    for(let i=2;i<points.length;i++){const b=at(points[i-1][0],low+points[i-1][1]),c=at(points[i][0],low+points[i][1]);b[0]-=.012;c[0]-=.012;k.face(a,b,c,c,'#f3f2e8');}}
  shape([[-.45,1.35],[-.15,1.44],[.22,1.07],[.10,.74],[-.41,.91]]);
  shape([[-.37,.96],[.10,.84],[-.46,.46],[-.63,.08],[-.94,.06],[-.74,.53]]);
  shape([[.06,.89],[.27,.88],[.54,.49],[.13,.31],[.05,.47],[.25,.56]]);
  shape([[-.06,1.40],[.06,1.52],[.39,1.31],[.95,1.19],[.87,1.08],[.35,1.17]]);
  const head=[];for(let j=0;j<10;j++){const a=j*Math.PI/5;head.push([-.17+.17*Math.cos(a),1.69+.20*Math.sin(a)]);}shape(head);
  return k.finish();
}
function pool(k){
  const {W,D,H,b}=k,w=18.4,d=22.86,lane=w/8;
  k.shell('#d6dfdc','#d6d3c5','#e2dfd2');k.floor(0,0,w+.32,d+.32,'#e8e5d8',.022);
  for(let j=0;j<8;j++){
    const x=(j-3.5)*lane;
    k.floor(x,0,lane,d,j%2?'#72acae':'#78b1b4',.033);
    k.floor(x,0,.10,d-1,'#52868e',.04);
    for(const side of [-1,1])k.floor(x,side*(d/2-.55),.66,.085,'#52868e',.042);
    b.box(x,.17,-d/2-.48,.49,.34,.42,steel);b.box(x,.385,-d/2-.44,.60,.091,.63,'#5b8496',0,-.07);
  }
  for(let j=1;j<8;j++)for(let n=0;n<42;n++){
    const z=(n-20.5)*d/42,x=(j-4)*lane;
    b.box(x,.062,z,.10,.075,d/42+.002,(n<6||n>35)?'#916358':n%4<2?'#e0d9b7':'#678fa2');
  }
  k.solid(0,0,w,d);k.solid(0,-d/2-.48,w,.61);
  for(let j=0;j<5;j++)k.window(-W,-D+(j+.5)*2*D/5,Math.PI/2,4.4,2.28,2.12,3);
  for(let z=-D+1.1;z<D;z+=3.28){b.box(0,H-.32,z,2*W,.37,.13,steel);k.strip(0,z,7,.19,H-.60);}
  return k.finish();
}
function boats(k,stored){
  const {W,D,H,b}=k;
  k.shell(stored?'#d5d1ba':'#e3decc',stored?'#9b9c91':'#b8ae96','#dbd5bf');
  for(let z=-D+.5;z<D;z+=1.85)b.box(0,H-.15,z,2*W,.26,.18,stored?'#baaa85':'#d3cdb5');
  k.window(0,-D,0,stored?3.15:2.76,stored?.19:.82,stored?2.45:1.67,4,true);
  k.strip(0,-D*.34,.22,1.53,H-.25);k.strip(0,D*.38,.22,1.53,H-.25);
  if(!stored){
    k.table(0,-D*.12,1.86,3,.75,false,'#a99b7f');
    for(const s of [-1,1])for(let j=-1;j<=1;j++){k.seat(s*1.24,j*.91-D*.12,0,'#535c58',s*Math.PI/2);k.solid(s*1.24,j*.91-D*.12,.46,.50);}
    b.box(0,1.57,-D+.07,1.87,.97,.045,'#668269');return k.finish();
  }
  const hues=['#ae6653','#d9b84b','#92b26e','#598394','#a85944','#dfbd58'];
  for(const s of [-1,1]){
    const x=s*(W-.67);k.solid(x,0,1.20,D*1.74);
    for(const z of [-D*.64,0,D*.64]){
      b.box(s*(W-.12),1.53,z,.11,2.97,.10,steel);
      for(let j=0;j<3;j++)b.box(x,.52+j*.84,z,1.15,.081,.13,steel);
    }
    // Each hull tapers at the bow and stern and has an inset cockpit lip.
    for(let j=0;j<3;j++)for(const end of [-1,1]){
      const cz=end*D*.43,y=.69+j*.84,len=4.54-j*.22,out=hues[(j+(s>0?2:0)+(end>0?1:0))%hues.length];
      const hull=(t,edge,h)=>[x+edge*Math.sin(t*Math.PI)*.40,y+h*Math.sin(t*Math.PI),cz+(t-.5)*len];
      for(let n=0;n<12;n++){
        const a=n/12,c=(n+1)/12;
        for(const sd of [-1,1]){
          k.face(hull(a,sd,.06),hull(c,sd,.06),hull(c,0,-.21),hull(a,0,-.21),out);
          k.face(hull(a,0,.125),hull(c,0,.125),hull(c,sd,.06),hull(a,sd,.06),out);
        }
      }
      b.round(x,y+.133,cz,.40,.025,.79,'#414d49');
    }
  }return k.finish();
}
export function buildActivity(k,model){
  if(model==='court')return court(k);
  if(model==='pool')return pool(k);
  if(model==='boats'||model==='quarterdeck')return boats(k,model==='boats');
  return null;
}
