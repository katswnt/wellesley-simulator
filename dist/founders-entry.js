// The north elevation faces the Academic Quad. Day & Klauder show three paired
// classroom bays east of the landing window and four to the west (LOC 2016649910).
// The central bay and the portal relief follow the alum's frontal photograph.
export function foundersEntry(face,t,ground,{bricks,trim,window,block,hAt,eave}){
  const base=ground+.27;
  // Preserve human-scale doors below the pointed arch. The casement heads meet
  // the surveyed eave while the carved spandrels occupy the space between floors.
  const upperStretch=(eave-.24-base-2.50)/(7.66-2.50);
  const elevation=y=>y<=base+2.50?y:base+2.50+(y-base-2.50)*upperStretch;
  const f={pt:(u,y,d)=>face.pt(u,elevation(y),d),
    rect:(batch,u,v,lo,hi,d,color,uv)=>face.rect(batch,u,v,elevation(lo),elevation(hi),d,color,uv)};
  const point=(x,y,d)=>f.pt(t+x,base+y,d);
  const panel=(x,y,w,h,d,c)=>f.rect(trim,t+x-w/2,t+x+w/2,base+y,base+y+h,d,c);
  const cream='#d2c7ad',light='#e5dbc4',shadow='#9b917d',bronze='#665d50';
  const brick='#985f4f';
  function band(a,b,col){for(let j=0;j<a.length-1;j++)trim.quad(a[j],a[j+1],b[j+1],b[j],col);}
  function curve(w,top,d){
    const spring=2.18,r=top-spring,p=[point(-w,0,d)];
    for(let i=0;i<=12;i++){const u=i/12;p.push(point(-w*(1-u*u),spring+r*u,d));}
    for(let i=1;i<=12;i++){const u=(12-i)/12;p.push(point(w*(1-u*u),spring+r*u,d));}
    p.push(point(w,0,d));return p;
  }
  const outer=curve(1.49,3.81,.29),upperSill=5.55;
  const origin=point(0,0,0),tangent=point(1,0,0).map((v,i)=>v-origin[i]);
  function brickFace(vertices){
    // The courses above the voussoirs run horizontally across the spandrel.
    const uv=vertices.map(p=>[((p[0]-origin[0])*tangent[0]+(p[2]-origin[2])*tangent[2])/3.5,p[1]/3.5]);
    bricks.quad(...vertices,brick,uv);
  }
  for(const [l,r] of [[-2.08,-1.49],[1.49,2.08]])brickFace([point(l,0,.28),point(r,0,.28),point(r,upperSill,.28),point(l,upperSill,.28)]);
  for(let i=1;i<outer.length-2;i++){
    const a=outer[i],b=outer[i+1];
    brickFace([a,b,[b[0],elevation(base+upperSill),b[2]],[a[0],elevation(base+upperSill),a[2]]]);
  }
  const brickEdge=curve(1.50,3.82,.32),brickInner=curve(1.34,3.66,.327);
  band(brickEdge,brickInner,'#8a594b');
  for(let i=2;i<brickEdge.length-2;i++){
    const a=brickEdge[i],b=brickInner[i],c=brickInner[i+1],d=brickEdge[i+1];
    const mortar=(p,q)=>p.map((v,j)=>v+(q[j]-v)*.093);
    trim.quad(a,b,mortar(b,c),mortar(a,d),'#b3a08a');
  }
  // Slim raised beads alternate with three darker, recessed mouldings.
  let last=brickInner;
  for(const [w,top,d,col] of [[1.314,3.636,.385,light],[1.274,3.596,.396,cream],[1.244,3.559,.322,shadow],
    [1.213,3.528,.323,'#a89e8d'],[1.185,3.500,.372,light],[1.150,3.465,.366,cream],[1.117,3.428,.260,'#8d8575'],
    [1.082,3.391,.254,'#b7ad98'],[1.046,3.353,.317,light],[1.018,3.325,.321,cream],[.993,3.298,.245,shadow],
    [.965,3.271,.242,'#b6aa91'],[.945,3.246,.205,'#796d5f'],[.930,3.231,.147,'#4a4538']]){
    const next=curve(w,top,d);band(last,next,col);last=next;
  }
  for(let i=0;i<last.length-1;i++)trim.tri(point(0,1.45,.140),last[i],last[i+1],'#194537');
  trim.tri(point(0,1.45,.140),last.at(-1),last[0],'#194537');
  panel(0,.06,.027,2.57,.164,'#142e25');
  for(const sign of [-1,1]){
    const x=sign*.461;
    panel(x,.12,.87,2.41,.156,'#20513f');
    panel(x,.20,.73,.99,.161,'#1d483a');
    panel(x,.215,.70,.94,.165,'#204c3d');
    panel(x,2.49,.87,.07,.169,'#284e40');
    panel(x,.09,.86,.061,.177,'#395844');
    for(const dx of [-.195,.195]){
      panel(x+dx,1.51,.145,.82,.17,'#a29980');
      panel(x+dx,1.535,.119,.767,.179,'#394644');
      panel(x+dx-.042,1.55,.018,.735,.182,'#54605c');
    }
    // Shallow carved timber in the fixed pointed transom above the leaves.
    trim.tri(point(sign*.42,2.69,.164),point(sign*.125,3.05,.164),point(sign*.25,2.73,.172),'#234e3d');
    trim.tri(point(sign*.35,2.70,.176),point(sign*.16,3.00,.176),point(sign*.235,2.73,.18),'#163e30');
  }
  panel(-.086,1.17,.052,.16,.182,'#a88d51');
  trim.quad(point(-.082,1.259,.21),point(-.234,1.226,.235),point(-.223,1.195,.235),point(-.076,1.228,.21),'#d1b46d');
  panel(0,.015,1.88,.065,.18,'#6f7967');

  function pinnacle(x,y,w,h,front){
    const a=point(x-w/2,y,front),b=point(x+w/2,y,front),c=point(x+w/2,y,front-.16),d=point(x-w/2,y,front-.16),peak=point(x,y+h,front-.07);
    trim.tri(a,b,peak,light);trim.tri(b,c,peak,shadow);trim.tri(c,d,peak,cream);trim.tri(d,a,peak,'#c3b79c');
  }
  function blindLight(x,y,w,h,front){
    const s=y+h*.61,apex=y+h;
    panel(x,y,w,h*.63,front,'#a99f88');
    trim.tri(point(x-w/2,s,front),point(x+w/2,s,front),point(x,apex,front),'#aa9f88');
    for(const dir of [-1,1]){
      const u=x+dir*w*.5;
      panel(u,y,.028,s-y+.015,front+.024,light);
      trim.quad(point(u-.015,s,front+.024),point(u+.015,s,front+.024),point(x+.014,apex,front+.02),point(x-.014,apex,front+.02),light);
      trim.tri(point(x+dir*w*.43,s+.08,front+.031),point(x+dir*w*.11,s+.04,front+.031),point(x+dir*w*.24,s+.19,front+.034),'#d8cfb8');
    }
  }
  // Stepped brick buttresses carry tiers of carved blind lancets and pinnacles.
  for(const sign of [-1,1]){
    const x=sign*2.01;
    block(f,t+x,base,.57,1.98,.38,'#89594c',.34);
    block(f,t+x,base+1.98,.53,.14,.50,cream,.39);
    block(f,t+x,base+2.12,.47,2.84,.44,'#c8bea4',.32);
    for(const dir of [-1,1])blindLight(x+dir*.101,2.24,.115,1.45,.459);
    pinnacle(x,3.62,.49,.64,.61);
    for(const dir of [-1,1])pinnacle(x+dir*.19,3.71,.13,.46,.56);
    block(f,t+x,base+4.08,.40,1.63,.43,cream,.28);
    for(const dir of [-1,1])blindLight(x+dir*.09,4.16,.091,1.13,.448);
    pinnacle(x,5.30,.38,.58,.56);
    for(const dir of [-1,1])pinnacle(x+dir*.142,5.46,.115,.39,.51);
    block(f,t+x,base+5.72,.28,.74,.40,'#c5b99e',.23);
    blindLight(x,5.79,.11,.50,.419);pinnacle(x,6.35,.31,.63,.49);
    // A small oxidized rainwater head sits above each paired vertical group.
    panel(x,6.95,.087,.53,.18,'#73796a');panel(x,7.37,.24,.20,.21,'#748d7d');
  }
  // A continuous limestone sill and restrained brick strings frame the shield.
  block(f,t,base+upperSill,2.87,.12,.44,light,.25);
  for(const y of [4.86,5.22])block(f,t,base+y,2.73,.047,.337,'#a97965',.08);
  panel(0,4.62,.50,.66,.353,'#9d907a');panel(0,4.64,.46,.62,.370,light);
  panel(0,4.69,.37,.52,.385,'#b1a78d');
  trim.quad(point(-.146,5.145,.403),point(.146,5.145,.403),point(.124,4.90,.416),point(-.124,4.90,.416),light);
  trim.tri(point(-.124,4.90,.416),point(.124,4.90,.416),point(0,4.79,.414),'#dfd5bc');
  for(const a of [-1,1])for(let j=0;j<3;j++)pinnacle(a*(.177-.018*j),4.77+j*.109,.062,.09,.416);

  // The central opening has three lights, a heavy transom and lower arches.
  window(f,t,base+5.72,1.94,1.93,3,.292);
  block(f,t,base+6.48,2.06,.115,.428,'#d2c6ad',.14);
  function cuspedHead(x,y,w,h,d){
    // Solid spandrels shape each individual lower light beneath the transom.
    for(let j=0;j<12;j++){
      const a=j*Math.PI/12,b=(j+1)*Math.PI/12;
      const ax=x+w*.5*Math.cos(a),bx=x+w*.5*Math.cos(b),ay=y+h*Math.sin(a),by=y+h*Math.sin(b);
      trim.quad(point(ax,ay,d),point(bx,by,d),point(bx,y+h+.017,d),point(ax,y+h+.017,d),cream);
      trim.quad(point(ax,ay,d),point(bx,by,d),point(bx,by-.025,d+.012),point(ax,ay-.025,d+.012),shadow);
    }
  }
  for(const x of [-.64,0,.64])cuspedHead(x,6.20,.57,.26,.399);
  // Two-storey stone window surrounds flank the entry. The carved spandrel
  // between floors is solid with paired, trefoil-headed blind panels.
  for(const s of [-1,1]){
    const x=s*3.62,w=1.85;
    panel(x,.80,w+.34,6.86,.145,'#b3a995');
    window(f,t+x,base+.88,w,3.82,2,.213);
    window(f,t+x,base+5.64,w,2.02,2,.213);
    for(const a of [-1,1]){
      block(f,t+x+a*(w/2+.083),base+.82,.16,6.87,.31,cream,.16);
      const cx=x+a*w*.25;
      cuspedHead(cx,4.32,w*.47,.37,.3);
      blindLight(cx,4.82,w*.30,.685,.235);
      for(const k of [-1,1])pinnacle(cx+k*.11,5.39,.11,.11,.288);
    }
    block(f,t+x,base+4.64,w+.24,.13,.33,light,.16);
    block(f,t+x,base+5.55,w+.27,.10,.35,light,.17);
  }
  // The patinated wall lantern projects from the right buttress over the sill.
  const lx=1.94;
  panel(lx,1.39,.13,.23,.455,bronze);
  trim.quad(point(lx-.14,1.71,.69),point(lx+.14,1.71,.69),point(lx+.10,1.43,.66),point(lx-.10,1.43,.66),'#a5a899');
  for(const off of [-.12,0,.12])panel(lx+off,1.45,.018,.25,.70,'#4a4e44');
  pinnacle(lx,1.70,.37,.28,.72);
  trim.tri(point(lx-.20,1.72,.736),point(lx+.20,1.72,.736),point(lx,1.97,.67),'#719483');
  for(let i=0;i<3;i++)block(f,t,ground+i*.09,3.45,.09,1.47-i*.30,'#77776b',1.47-i*.30);
  // Follow the rising terrain to the edge of the Academic Quad walk.
  const walk=(u,d,raise=0)=>{
    const [x,,z]=face.pt(t+u,0,d);return [x,hAt(x,z)+.045+raise,z];
  };
  for(let i=0;i<3;i++){
    const d=1.39+i*1.44,w=1.72+i*.03;
    trim.quad(walk(-w,d),walk(w,d),walk(w+.03,d+1.44),walk(-w-.03,d+1.44),'#686b67');
  }
  for(const side of [-1,1]){
    const edge=(d,h,off=0)=>walk(side*(1.73+off),d,h);
    trim.quad(edge(.45,.35),edge(1.63,.23),edge(1.63,.23,.18),edge(.45,.35,.18),cream);
    trim.quad(edge(.45,0),edge(1.63,0),edge(1.63,.23),edge(.45,.35),shadow);
    trim.quad(edge(1.63,.23),edge(1.63,0),edge(1.63,0,.18),edge(1.63,.23,.18),'#aeaa95');
  }
}
