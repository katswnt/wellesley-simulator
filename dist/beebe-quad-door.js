// Original visitor-side elevation after an alum's head-on photograph of Beebe.
// The door centre is the existing walk-in target. Profiles and finish colours
// are estimated from the photo. A former resident places the pirate flag on a
// pole fixed to the wall above the name stone; its sizes are estimates.
// Three risers above the surveyed court, which lies at 48.44 m at the foot of the stair.
export const beebeThreshold=48.89;

export function addBeebeQuadDoor(f,station,{bricks,trim,doors}){
  const point=(u,y,d=0)=>f.at(station-u,beebeThreshold+y,d);
  const quad=(a,b,c,d,color)=>trim.quad(point(...a),point(...b),point(...c),point(...d),color);
  const tri=(a,b,c,color)=>trim.tri(point(...a),point(...b),point(...c),color);
  const rect=(l,r,lo,hi,d,color)=>quad([l,lo,d],[r,lo,d],[r,hi,d],[l,hi,d],color);
  // Bevels, rolls and reveals project from the brick. The public doorway is
  // viewed right-way round when horizontal distances increase towards north.
  const pale='#cbbc9e',light='#ddd0b4',shade='#9b8b73',green='#20483b',edge='#375f4a';
  function box(l,r,b,h,back,front,color){
    rect(l,r,b,h,front,color);
    quad([l,h,back],[r,h,back],[r,h,front],[l,h,front],color);
    for(const x of [l,r])quad([x,b,back],[x,b,front],[x,h,front],[x,h,back],color);
    quad([l,b,back],[l,b,front],[r,b,front],[r,b,back],color);
  }
  function stroke(a,b,width,d,color){
    const dx=b[0]-a[0],dy=b[1]-a[1],scale=width/(2*Math.hypot(dx,dy));
    const u=dy*scale,y=-dx*scale;
    quad([a[0]+u,a[1]+y,d],[b[0]+u,b[1]+y,d],[b[0]-u,b[1]-y,d],[a[0]-u,a[1]-y,d],color);
  }
  const path=(pts,width,d,color)=>{for(let i=1;i<pts.length;i++)stroke(pts[i-1],pts[i],width,d,color);};
  function mould(outer,inner,back,front,color){
    for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length;
      quad([...outer[i],back],[...outer[j],back],[...inner[j],front],[...inner[i],front],color);
    }
  }
  const rectangle=(x,y,w,h)=>[[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]];
  const diamond=(x,y,w,h)=>[[x-w,y],[x,y-h],[x+w,y],[x,y+h]];
  const ellipse=(x,y,w,h,n)=>Array.from({length:n},(_,i)=>[x+w*Math.cos(i*Math.PI*2/n),y+h*Math.sin(i*Math.PI*2/n)]);
  function disk(x,y,w,h,d,color){
    const rim=ellipse(x,y,w,h,24);
    for(let i=0;i<rim.length;i++)tri([x,y,d],[...rim[i],d],[...rim[(i+1)%rim.length],d],color);
  }

  // Paired leaves, with one long rebated panel and a raised lozenge per leaf.
  const spring=2.16,radius=.88,rise=.76;
  rect(-radius,radius,0,spring,-.046,'#132c24');
  for(const sign of [-1,1]){
    const x=sign*.442;
    // Map the plain sill swatch of the existing door atlas to these painted
    // leaves; the panel mouldings are independent physical profiles.
    const leafDepth=-.005,uv=Array(4).fill([.25,.033]);
    doors.quad(point(x-.429,.035,leafDepth),point(x+.429,.035,leafDepth),
      point(x+.429,2.095,leafDepth),point(x-.429,2.095,leafDepth),'#326953',uv);
    mould(rectangle(x,1.07,.342,.876),rectangle(x,1.07,.322,.853),.001,.033,edge);
    mould(rectangle(x,1.07,.322,.853),rectangle(x,1.07,.288,.817),.033,.011,'#193b30');
    mould(diamond(x,1.07,.253,.356),diamond(x,1.07,.219,.303),.015,.049,edge);
    mould(diamond(x,1.07,.219,.303),diamond(x,1.07,.184,.257),.049,.020,'#16372c');
    const peak=[x,1.07,.078],rim=diamond(x,1.07,.155,.221);
    for(let j=0;j<4;j++)tri([...rim[j],.021],[...rim[(j+1)%4],.021],peak,j%2?green:edge);
  }
  // Narrow dark brass hardware; the paired stiles meet in the centre.
  box(.045,.105,.89,1.14,-.003,.030,'#524e3d');
  box(.060,.153,1.025,1.05,.028,.067,'#937e57');
  const arc=(a,w,h,d)=>[w*Math.cos(a),spring+h*Math.sin(a),d];
  const panes=['#ad956c','#b79c6f','#b29466','#c0a87c','#ab9270','#c3ac82','#b69b71','#ad906a'];
  const turn=Math.PI/24;
  for(let k=0;k<24;k++){
    const a=k*turn,b=a+turn;
    tri([0,spring,-.061],arc(a,radius,rise,-.061),arc(b,radius,rise,-.061),panes[Math.floor(k/3)]);
    // Dark inner timber bead, stone reveal and two concentric stepped rolls.
    for(const [w,h,d,ww,hh,dd,c] of [
      [radius,rise,-.059,.91,.79,.008,edge],
      [.91,.79,.008,.93,.82,.153,shade],
      [.93,.82,.153,.984,.87,.207,light],
      [.984,.87,.207,1.037,.931,.169,pale],
      [1.037,.931,.169,1.13,1.025,.236,light],
      [1.13,1.025,.236,1.185,1.081,.186,pale]
    ])quad(arc(a,w,h,d),arc(b,w,h,d),arc(b,ww,hh,dd),arc(a,ww,hh,dd),c);
  }
  for(let i=1;i<8;i++){
    const a=i*Math.PI/8;
    stroke([0,spring],[radius*Math.cos(a),spring+rise*Math.sin(a)],.022,-.024,'#435346');
  }
  box(-.90,.90,spring-.061,spring+.025,-.055,.004,edge);
  disk(0,spring+.037,.062,.046,.009,'#6b7160');
  // Lower pilasters alternate buff courses and red masonry. Brick infill at
  // the curve's shoulders prevents open slivers round the original wall cut.
  const shoulder=t=>spring+Math.sqrt(Math.max(0,1-(t/.93)**2))*.82;
  for(let j=0;j<24;j++){
    const l=-1.12+j*2.24/24,r=l+2.24/24;
    bricks.quad(point(l,shoulder(l),-.067),point(r,shoulder(r),-.067),point(r,3.9,-.067),point(l,3.9,-.067),'#995e52',
      [[l/3.3,shoulder(l)/3.3],[r/3.3,shoulder(r)/3.3],[r/3.3,3.9/3.3],[l/3.3,3.9/3.3]]);
  }
  for(const s of [-1,1]){
    const center=s*1.27;
    box(center-.19,center+.19,-.38,3.30,-.03,.122,'#966652');
    for(let k=0;k<9;k++){
      const y=-.30+.40*k;
      box(center-.205,center+.205,y,y+.152,.12,.167,k%3===2?'#c5b394':pale);
    }
    for(const [w,d,c] of [[.21,.093,shade],[.147,.156,light],[.090,.192,pale],[.045,.145,light]]){
      const x=s*(.90+w/2);
      box(x-w/2,x+w/2,.01,spring,-.051,d,c);
    }
    box(center-.25,center+.25,-.12,.10,.03,.197,pale);
    box(center-.255,center+.255,2.13,2.26,.10,.209,light);
    box(center-.245,center+.245,3.18,3.38,.10,.21,pale);
  }
  // Keystone, flat-bed moulding and the scrollwork round an oval name field.
  quad([-.125,2.875,.258],[.125,2.875,.258],[.207,3.29,.264],[-.207,3.29,.264],'#ccb792');
  quad([-.112,2.90,.272],[.112,2.90,.272],[.162,3.245,.279],[-.162,3.245,.279],light);
  box(-1.54,1.54,3.26,3.365,-.02,.221,pale);
  box(-1.59,1.59,3.345,3.412,.035,.286,light);
  const cy=3.487;
  for(const s of [-1,1]){
    const scroll=[[s*.59,cy+.10],[s*.75,cy+.14],[s*.86,cy+.11],[s*.87,cy+.057],[s*.82,cy+.027],[s*.77,cy+.052],
      [s*.70,cy+.062],[s*.68,cy],[s*.78,cy-.085],[s*.86,cy-.038],[s*.88,cy-.075],[s*.84,cy-.135],[s*.72,cy-.15],[s*.59,cy-.087]];
    for(let i=1;i<scroll.length;i++)tri([s*.69,cy,.284],[...scroll[i-1],.291],[...scroll[i],.291],pale);
    path(scroll,.024,.308,light);
    path([[s*.64,cy-.03],[s*.73,cy-.046],[s*.79,cy-.012]],.019,.308,shade);
  }
  const outer=ellipse(0,cy,.686,.190,36),lip=ellipse(0,cy,.649,.164,36);
  mould(outer,lip,.269,.317,light);
  mould(lip,ellipse(0,cy,.619,.139,36),.317,.298,pale);
  disk(0,cy,.631,.146,.300,'#d3c3a5');

  // Original single-line Roman caps, small serifs and a recessed-shadow tint.
  // Geometry keeps the name legible from close by without a new texture load.
  const stems={
    A:[[[0,0],[.4,1],[.81,0]],[[.18,.40],[.62,.40]]],
    B:[[[0,0],[0,1],[.47,1],[.68,.88],[.69,.68],[.55,.55],[0,.52]],[[.38,.52],[.64,.46],[.74,.29],[.69,.105],[.48,0],[0,0]]],
    E:[[[.72,1],[0,1],[0,0],[.75,0]],[[0,.51],[.55,.51]]],
    H:[[[0,0],[0,1]],[[.70,0],[.70,1]],[[0,.51],[.70,.51]]],
    L:[[[0,1],[0,0],[.68,0]]]
  };
  let x=-.538;
  for(const ch of 'BEEBE HALL'){
    if(ch===' '){x+=.057;continue;}
    for(const line of stems[ch]){
      const pts=line.map(([u,y])=>[x+.105*u,cy-.060+.126*y]);
      path(pts,.013,.307,'#766c57');
    }
    x+=.116;
  }

  // Green sash immediately over the cartouche. The flagpole's bracket sits
  // on the sill stone between the two, covering neither.
  box(-.565,.565,3.785,5.55,.007,.096,pale);
  rect(-.493,.493,3.825,5.505,.11,'#28473c');
  for(const [i,c] of ['#69807a','#667b77','#788a80','#75867d','#71837b','#829388'].entries()){
    const col=i%2,row=Math.floor(i/2),l=-.443+col*.461,b=3.889+row*.531;
    rect(l,l+.423,b,b+.492,.123,c);
  }
  box(-.598,.598,3.728,3.792,.028,.177,light);
  for(const s of [-1,1]){
    const x=s*1.28;
    box(x-.198,x+.198,3.41,3.556,.033,.203,pale);
    box(x-.163,x+.163,3.556,3.674,.055,.184,light);
    const base=3.674,tip=4.965,d=.138;
    tri([x-.131,base,d],[x+.131,base,d],[x,tip,.082],pale);
    tri([x,base,.226],[x+.131,base,d],[x,tip,.082],shade);
    tri([x-.131,base,d],[x,base,.226],[x,tip,.082],light);
  }
  // The pirate flag as a former resident describes it: a short pole fixed to
  // the wall just above the name stone, raked up and out over the steps. The
  // 1.7 m pole at 45 degrees and the 0.9 by 1.5 m cloth are estimates, as is
  // the plain skull and crossed bones. The cloth is held still in a light
  // breeze along the wall, so its device faces the Quad lawn.
  const rake=Math.SQRT1_2,foot=[0,3.76,.19],reach=1.7,hoist=.9,fly=1.5,cs=.906,sn=.423;
  box(-.05,.05,3.732,3.79,.177,.20,'#2c2f2d');
  const pole=(k,t)=>[.017*Math.cos(t),foot[1]+rake*(k+.017*Math.sin(t)),foot[2]+rake*(k-.017*Math.sin(t))];
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,b=a+Math.PI/2;
    quad(pole(0,a),pole(0,b),pole(reach,b),pole(reach,a),i%2?'#8f918a':'#b9bbb3');
  }
  quad(...[0,1,2,3].map(i=>pole(reach,i*Math.PI/2)),'#b9bbb3');
  // a runs out along the fly and b up the hoist; o lifts the device off the
  // cloth. The cloth sags a little and billows across its own plane.
  const flag=(a,b,o=0)=>{
    const k=reach-.05-hoist+b,sag=sn*a+.05*a*a,w=.03*Math.sin(3.3*a)+o;
    return [cs*a+sn*w,foot[1]+rake*(k-sag+cs*w),foot[2]+rake*(k+sag-cs*w)];
  };
  for(let i=0;i<8;i++){
    const a=i*fly/8,b=a+fly/8;
    quad(flag(a,0),flag(b,0),flag(b,hoist),flag(a,hoist),i%2?'#1b1d1f':'#141618');
  }
  const bone='#e9e6da',ink='#141618';
  const mark=(pts,color,o)=>{for(let i=2;i<pts.length;i++)tri(flag(...pts[0],o),flag(...pts[i-1],o),flag(...pts[i],o),color);};
  const skull=[[.75,.74],[.85,.712],[.925,.645],[.952,.555],[.915,.47],[.86,.44],[.84,.335],
    [.66,.335],[.64,.44],[.585,.47],[.548,.555],[.575,.645],[.65,.712]];
  for(const side of [-1,1]){
    const o=side*.01,over=side*.018;
    for(const [p,q] of [[[.47,.10],[1.03,.34]],[[.47,.34],[1.03,.10]]]){
      const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len,h=.026;
      const at=g=>[p[0]+dx*g,p[1]+dy*g];
      for(const [[x0,y0],[x1,y1]] of [[p,at(.5)],[at(.5),q]]){
        mark([[x0+nx*h,y0+ny*h],[x1+nx*h,y1+ny*h],[x1-nx*h,y1-ny*h],[x0-nx*h,y0-ny*h]],bone,o);
      }
      for(const [x,y] of [p,q])for(const k of [-1,1])mark(ellipse(x+k*nx*.032,y+k*ny*.032,.04,.04,5),bone,o);
    }
    mark(skull,bone,o);
    for(const k of [-1,1])mark(ellipse(.75+k*.088,.55,.06,.055,6),ink,over);
    mark([[.75,.478],[.718,.415],[.782,.415]],ink,over);
    for(const x of [.705,.75,.795])mark([[x-.007,.335],[x+.007,.335],[x+.007,.39],[x-.007,.39]],ink,over);
  }

  // Forged handrails flank the same three treads that carry the visitor.
  // Each folds down at the foot and returns into the wall at the landing.
  for(const s of [-1,1]){
    const u=s*1.17;
    const rail=(d,y,e,h,w)=>{
      const a=u-w/2,b=u+w/2,c='#292e2b';
      quad([a,y,d],[a,h,e],[b,h,e],[b,y,d],c);
      quad([a,y-w,d],[a,h-w,e],[a,h,e],[a,y,d],c);
      quad([b,y,d],[b,h,e],[b,h-w,e],[b,y-w,d],c);
    };
    for(const [d,y] of [[.45,0],[1.45,-.34]]){
      box(u-.024,u+.024,y,y+.835,d-.023,d+.023,'#262b28');
    }
    rail(.13,.875,.54,.875,.046);
    rail(.54,.875,1.54,.513,.046);
    rail(1.54,.513,1.59,.45,.046);
    rail(1.59,.45,1.58,.365,.042);
    rail(.45,.40,1.45,.05,.026);
  }
}
