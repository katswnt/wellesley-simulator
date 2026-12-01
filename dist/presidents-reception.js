import {campusRoomKit} from './campus-room-kit.js';

const ivory='#e5dfcf', trim='#f4efdf', wood='#5c3d30', brass='#9c794a';

// The reception was photographed after dark. Make the sash, the slim folded
// shutters and the curved hem of the fabric shade separately from the glass.
function eveningWindow(k,x,z){
  const f=k.faceOnWall(x,z,Math.PI/2),{b}=k;
  const part=(u,y,n,w,h,d,c)=>b.box(...f(u,y,n),w,h,d,c,Math.PI/2);
  const pane=(l,r,lo,hi,n,c)=>k.face(f(l,lo,n),f(r,lo,n),f(r,hi,n),f(l,hi,n),c);
  const half=.75,sill=.19,head=2.85;
  pane(-half,half,sill,head,.075,'#424744');
  for(let i=0;i<6;i++){
    const lo=sill+i*.405;
    pane(-half+.02,half-.02,lo,lo+.405,.080,['#534e42','#484842','#383a36','#343836','#373a36','#3e423a'][i]);
  }
  // Faint reflections of the warm reception and a lamp interrupt the dark glass.
  pane(-.71,-.48,.30,.75,.087,'#696053');pane(-.48,-.21,.30,.52,.087,'#5d5549');
  pane(.46,.73,.42,.83,.087,'#575445');pane(-.68,-.31,1.36,1.40,.087,'#716859');
  for(const u of [-.55,-.40,.57])pane(u,u+.024,2.03,2.08,.092,'#aa9873');
  for(const sign of [-1,1]){
    part(sign*(half+.085),1.54,.099,.17,2.95,.095,ivory);
    for(let j=0;j<21;j++)part(sign*(half+.093),.29+j*.122,.154,.123,.018,.018,'#c7c2b5');
    part(sign*(half+.178),1.54,.100,.040,2.96,.105,trim);
    part(sign*half,1.54,.112,.052,2.7,.084,trim);
  }
  part(0,sill-.055,.122,1.88,.113,.21,trim);
  part(0,head+.145,.12,1.91,.10,.16,trim);
  part(0,1.51,.117,.035,2.64,.055,'#e5dfcd');
  for(const y of [.97,1.75,2.46])part(0,y,.121,1.49,.047,.068,'#d8d3c2');
  const hem=t=>2.16+.11*t*t;
  for(let i=0;i<16;i++){
    const t=i/8-1,s=(i+1)/8-1;
    for(const [base,hi,d,c] of [[0,.052,.162,'#c7bfa9'],[.052,.10,.170,'#ded4bc'],[.10,null,.176,'#e9dfc7']]){
      const top=a=>hi==null?head+.087:hem(a)+hi;
      k.face(f(t*half,hem(t)+base,d),f(s*half,hem(s)+base,d),f(s*half,top(s),d),f(t*half,top(t),d),c);
    }
  }
}

// Build a cream ground and small, spaced motifs rather than transferring the
// College's photograph. Positions beyond the photographed seating are estimates.
function carpet(k,x,z,w,d){
  for(const [inset,tone] of [[0,'#bdb5a2'],[.044,'#9f9c88'],[.057,'#d9d0b8'],[.17,'#bdb6a2'],[.181,'#e0d7bf']]){
    k.floor(x,z,w-2*inset,d-2*inset,tone,.009+inset*.025);
  }
  function petal(cx,cz,angle,length,width,tone){
    const a=Math.cos(angle),s=Math.sin(angle),p=(u,v)=>[cx+a*u-s*v,.015,cz+s*u+a*v];
    k.face(p(0,0),p(length*.54,-width),p(length,0),p(length*.54,width),tone);
  }
  for(let i=1;i<=9;i++)for(let j=1;j<=8;j++){
    const cx=x-w/2+.22+(i-.5)*(w-.44)/9,cz=z-d/2+.22+(j-.5)*(d-.44)/8;
    for(let n=0;n<4;n++)petal(cx,cz,n*Math.PI/2+(i+j)%2*.58,.087,.018,n%2?'#bbb39e':'#c6baa9');
  }
}

function upholsteredChair(k,x,z,yaw,upholstery,exposed=false){
  const f=k.faceOnWall(x,z,yaw),part=(u,y,v,w,h,d,c)=>k.b.box(...f(u,y,v),w,h,d,c,yaw);
  const frame=exposed?'#96764d':wood;
  for(const u of [-.31,.31])for(const v of [-.28,.28]){
    part(u,.20,v,.061,.38,.065,frame);
    part(u,.055,v,.072,.035,.075,frame);
  }
  part(0,.36,0,.77,.14,.72,frame);
  function cushion(l,r,front,back,bottom,top){
    const bevel=.062;
    const rounded=(inset,y)=>[[l+bevel,front+inset],[r-bevel,front+inset],[r-inset,front+bevel],
      [r-inset,back-bevel],[r-bevel,back-inset],[l+bevel,back-inset],[l+inset,back-bevel],[l+inset,front+bevel]].map(([u,v])=>f(u,y,v));
    const a=rounded(.019,bottom),m=rounded(0,top-.041),c=rounded(.031,top);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      k.face(a[i],a[j],m[j],m[i],upholstery);k.face(m[i],m[j],c[j],c[i],upholstery);
      k.face(c[i],c[j],f((l+r)/2,top,(front+back)/2),c[i],upholstery);
    }
  }
  cushion(-.361,.361,-.36,.32,.382,.509);
  cushion(-.375,.375,.227,.36,.435,.895);
  part(0,.88,.31,.66,.049,.075,exposed?frame:upholstery);
  for(const u of [-.355,.355]){
    if(exposed)part(u,.57,-.24,.05,.27,.05,frame);
    else cushion(u-.068,u+.068,-.337,.28,.47,.693);
    part(u,.696,.007,.105,.043,.67,exposed?frame:upholstery);
  }
  const sx=Math.abs(Math.cos(yaw))*.79+Math.abs(Math.sin(yaw))*.78;
  const sz=Math.abs(Math.sin(yaw))*.79+Math.abs(Math.cos(yaw))*.78;
  k.solid(x,z,sx,sz);
}

function mirrorAndConsole(k,x,z){
  const {b}=k;
  // A static original reflection of opposite cream plaster, a shade and
  // candlelight gives the tall mirror depth in both indoor rendering paths.
  for(const [w,h,d,n,c] of [[1.83,1.73,.065,.083,'#684f33'],[1.79,1.69,.034,.132,'#c0a16a'],[1.73,1.63,.026,.154,'#584637'],[1.665,1.56,.019,.178,'#aba481']])
    b.box(x,2.17,z+n,w,h,d,c);
  b.box(x,2.17,z+.193,1.62,1.52,.016,'#c7c4ad');
  b.box(x-.51,2.16,z+.204,.35,1.47,.010,'#73756b');
  b.box(x-.51,2.57,z+.211,.31,.66,.011,'#ddd6bd');
  for(const v of [-.68,-.33])b.box(x+v,2.16,z+.218,.035,1.49,.010,ivory);
  b.box(x-.5,1.78,z+.224,.34,.039,.010,ivory);
  for(let i=0;i<5;i++){
    const u=.36+i*.067,vy=2.49+.13*Math.sin(i*.9);
    b.box(x+u,vy,z+.216,.024,.090,.011,'#ebddad');
    b.box(x+u,vy-.07,z+.213,.012,.084,.011,brass);
  }
  for(const u of [-.715,.715])for(const v of [.15,.55])b.box(x+u,.48,z+v,.075,.93,.072,wood);
  b.box(x,.84,z+.34,1.63,.21,.53,'#503a30');
  b.box(x,.984,z+.34,1.75,.092,.62,'#473c36');
  for(let i=0;i<4;i++)b.box(x+.45,.99+.033*i,z+.33,.43,.031,.25,['#c9b398','#859099','#b3a690','#e3d8c0'][i]);
  k.solid(x,z+.35,1.76,.63);
}

function buffet(k,x,z){
  const {b}=k,f=k.faceOnWall(x,z,-Math.PI/2);
  const part=(u,y,v,w,h,d,c)=>b.box(...f(u,y,v),w,h,d,c,-Math.PI/2);
  const round=(u,y,v,w,h,d,c)=>b.round(...f(u,y,v),w,h,d,c,-Math.PI/2);
  const walnut='#674233',silver='#bfbdab';
  for(const u of [-1.07,1.07])for(const v of [.13,.55])part(u,.21,v,.093,.37,.092,walnut);
  part(0,.59,.35,2.27,.58,.52,walnut);
  part(0,.90,.35,2.36,.07,.64,'#4b392d');
  for(const u of [-.76,0,.76]){
    part(u,.67,.62,.69,.25,.024,'#76503a');
    round(u,.68,.641,.054,.027,.061,brass);
  }
  for(const u of [-.71,.66]){
    round(u,.967,.36,.32,.057,.24,silver);
    round(u,1.022,.36,.285,.096,.221,'#958f7f');
    round(u,1.08,.36,.267,.045,.21,silver);
    round(u,1.125,.36,.044,.055,.044,brass);
  }
  for(const u of [-1.01,.03,1.01])round(u,1.29,.13,.020,.75,.020,brass);
  for(const y of [1.17,1.64])part(0,y,.13,2.04,.020,.020,brass);
  k.solid(x-.35,z,.67,2.36);
}

export function buildPresidentsReception(group,b,p){
  const k=campusRoomKit(group,b,p),{W,D,H}=k;
  k.shell('#dcd8c8','#b09473','#e6e0d2');
  for(const [y,h,thick] of [[.12,.24,.095],[.27,.038,.132],[H-.09,.15,.155],[H-.183,.045,.192]]){
    for(const side of [-1,1])b.box(side*(W-.060),y,0,thick,h,p.depth,ivory);
    b.box(0,y,-D+.060,p.width,h,thick,ivory);
  }
  eveningWindow(k,-W,-1.59);eveningWindow(k,-W,.92);
  // The photo shows a paneled leaf in white casing. Its plane is a scenery
  // detail. The model has a single public return threshold at the rear.
  const door=-.76;
  b.box(door,1.26,-D+.069,1.27,2.52,.035,'#76583d');
  for(const u of [-.69,.69])b.box(door+u,1.29,-D+.098,.11,2.58,.099,trim);
  b.box(door,2.60,-D+.111,1.51,.15,.139,trim);
  for(const u of [-.295,.295])for(const [y,h] of [[.50,.65],[1.62,1.15]]){
    b.box(door+u,y,-D+.105,.49,h,.035,'#634835');
    b.box(door+u,y,-D+.128,.41,h-.082,.021,'#856247');
  }
  mirrorAndConsole(k,1.22,-D);
  buffet(k,W,.42);
  carpet(k,-.74,.0,3.78,3.62);
  upholsteredChair(k,-1.98,-1.21,2.38,'#c9c6b3',true);
  upholsteredChair(k,-.79,-.89,2.69,'#c8c9b7');
  upholsteredChair(k,-1.68,.63,2.47,'#d4d2c0');
  upholsteredChair(k,1.85,-1.60,2.61,'#83817a',true);
  return k.finish();
}
