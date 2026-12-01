// Jewett 465. Both College photographs show the same partitioned enlarger
// stations and amber light. The room envelope and doorway are illustrative.
import {campusRoomKit} from './campus-room-kit.js';
import * as T from './vendor/three.module.min.js';

// Diffuse amber spill on large surfaces, baked into vertex colors. There are
// no added lights or images to load, including on the indoor Canvas renderer.
function roomSurfaces(group,W,D,H){
  const vertices=[],colors=[];
  const shadow=new T.Color(),bright=new T.Color(),ink=new T.Color();
  const emit=(point,intensity)=>{
    vertices.push(...point);ink.copy(shadow).lerp(bright,intensity);
    colors.push(ink.r,ink.g,ink.b);
  };
  function panel(nx,ny,pointAt,dark,light){
    shadow.set(dark);bright.set(light);
    const samples=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const pt=pointAt(i/nx,j/ny),[x,y,z]=pt;
      const intensity=.08+.56/(1+.14*((x+.75)**2+(z+.25)**2+(y-3.05)**2))+
        .32/(1+.21*((x+2.3)**2+(z+2.7)**2+(y-2.95)**2));
      samples.push([pt,intensity]);
    }
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const a=j*(nx+1)+i,b=a+1,d=a+nx+1,c=d+1;
      for(const n of [a,b,c,a,c,d])emit(...samples[n]);
    }
  }
  panel(12,10,(u,v)=>[(2*u-1)*W,0,(2*v-1)*D],'#38251d','#a26930');
  panel(12,10,(u,v)=>[(2*u-1)*W,H,(2*v-1)*D],'#743a12','#ffbb38');
  panel(12,5,(u,v)=>[(2*u-1)*W,v*H,-D+.014],'#9d521f','#ec9c38');
  for(const side of [-1,1])panel(10,5,(u,v)=>[side*(W-.014),v*H,(2*u-1)*D],'#65361b','#d28a39');
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const mesh=new T.Mesh(geom,material);mesh.name='Amber safelight spill';group.add(mesh);
}

function enlargerBay(k,x,z,angle,width,index,last){
  const {b}=k,loc=k.faceOnWall(x,z,angle);
  const rect=(u,y,v,w,h,d,color,tilt=0)=>b.box(...loc(u,y,v),w,h,d,color,angle,tilt);
  const round=(u,y,v,w,h,d,color,rx=0)=>b.round(...loc(u,y,v),w,h,d,color,angle,rx);
  const dark='#352a23',iron='#242321',metal='#806b4c';
  const oak=index%2?'#bb873c':'#b57c35';
  rect(0,.405,.37,width-.015,.76,.68,oak);
  rect(0,.858,.405,width+.008,.079,.80,'#aa7739');
  rect(0,.909,.40,width-.035,.024,.77,'#dbad60');
  rect(0,.09,.37,width-.027,.115,.67,'#72512e');
  for(const side of [-1,1]){
    rect(side*width*.247,.438,.716,width*.48,.625,.030,oak);
    rect(side*.105,.65,.742,.078,.024,.020,'#76552f');
  }
  // Full-height light shields between enlargers, low enough to expose the beams.
  for(const edge of (last?[-1,1]:[-1])){
    rect(edge*width/2,1.63,.43,.036,1.48,.83,'#c58a37');
    rect(edge*width/2,1.63,.849,.043,1.48,.024,'#e1b062');
  }
  const shift=index%2===0?-.053:.031;
  rect(shift,.947,.445,.54,.044,.47,'#30271e');
  rect(shift,.974,.479,.44,.012,.33,'#765c38');
  rect(shift,1.49,.246,.088,1.026,.081,iron,-.065);
  rect(shift-.035,1.51,.294,.016,.90,.026,metal,-.065);
  rect(shift,1.73,.348,.095,.105,.245,dark);
  const h=(index%3-1)*.057;
  rect(shift,1.80+h,.475,.295,.235,.235,dark);
  rect(shift,1.935+h,.475,.265,.071,.214,iron);
  rect(shift,1.761+h,.599,.202,.091,.012,'#c4a55c');
  // Stacked bellows ridges taper to the lens. Their lower edge floats over the easel.
  for(let i=0;i<4;i++)rect(shift,1.665+h-i*.035,.477,.228-.016*i,.033,.216-.015*i,i%2?iron:'#514133');
  round(shift,1.489+h,.477,.143,.062,.143,iron);
  round(shift,1.461+h,.477,.115,.016,.115,metal);
  // The side adjustment wheel and projecting negative carrier break the
  // head's silhouette against its lighter divider.
  round(shift+.184,1.676+h,.503,.087,.043,.087,'#211e1c',Math.PI/2);
  rect(shift-.025,1.665+h,.521,.337,.023,.229,'#6e583c');
  for(const du of [-.07,.07])rect(shift+du,2.039+h,.448,.033,.163,.046,dark);
  round(shift+.165,1.707+h,.472,.063,.062,.063,metal);
  rect(-width*.36,1.003,.68,.146,.14,.093,'#52412d',-.13);
  round(-width*.36,1.014,.734,.065,.014,.065,'#a58e63',Math.PI/2);
}

function wetIsland(k){
  const {b}=k,x=.03,z=.22,w=2.48,d=3.18,y=.93;
  const rim='#eabd76',steel='#86602e';
  b.box(x,.429,z,w-.07,.81,d-.07,'#956731');
  b.box(x,.064,z,w-.16,.124,d-.16,'#775530');
  b.box(x,.843,z,w-.11,.035,d-.10,'#935e31');
  for(const sign of [-1,1]){
    b.box(x+sign*(w/2-.064),y,z,.126,.13,d,rim);
    b.box(x,y,z+sign*(d/2-.074),w-.16,.13,.148,rim);
    b.box(x+sign*(w/2-.05),.50,z+.29,.025,.64,1.21,steel);
  }
  b.box(x,y,z,.21,.13,d-.15,'#d5a664');
  b.box(x,y,z-.22,w-.17,.13,.17,rim);
  for(const sx of [-1,1])for(const [zc,length] of [[-.83,1.13],[.69,1.67]]){
    const cx=x+sx*.61,cz=z+zc,tw=.89,td=length-.23;
    const color=sx<0&&zc>0?'#e3b675':sx<0?'#c4a876':'#af8450';
    b.box(cx,.850,cz,tw,.028,td,'#956a37');
    for(const s of [-1,1]){
      b.box(cx+s*(tw/2-.019),.912,cz,.038,.11,td,color);
      b.box(cx,.912,cz+s*(td/2-.019),tw-.07,.11,.038,color);
    }
  }
  // A light molded tray rises above the near lip. Its sloped sides and
  // contrasting interior are conspicuous in the department's wider view.
  const tx=x-.61,tz=z+.85;
  const corners=(y,w,d,clip)=>[
    [-w+clip,-d],[w-clip,-d],[w,-d+clip],[w,d-clip],
    [w-clip,d],[-w+clip,d],[-w,d-clip],[-w,-d+clip]
  ].map(([u,v])=>[tx+u,y,tz+v]);
  const rings=[corners(.92,.35,.50,.044),corners(1.09,.44,.59,.069),
    corners(1.09,.413,.563,.055),corners(.951,.334,.484,.038)];
  for(let r=1;r<rings.length;r++)for(let i=0;i<8;i++){
    const j=(i+1)%8;
    k.face(rings[r-1][i],rings[r-1][j],rings[r][j],rings[r][i],
      r===2?'#ffe3a3':r===3?'#e0ac5c':i%3?'#e8bc76':'#f3c982');
  }
  b.box(tx,.951,tz,.66,.014,.96,'#dfae61');
  for(let i=0;i<6;i++)b.box(tx-.20,.968,tz+(i-2.5)*.058,.21,.013,.016,'#eabf78',.18);
  // Squared, tall faucets read above the rim from a standing visitor's eye.
  for(const [fz,sign] of [[-.61,1],[.85,-1]]){
    const tapZ=z+fz;
    b.round(x,.999,tapZ,.100,.054,.100,'#b29565');
    b.round(x,1.153,tapZ,.045,.302,.045,'#bc9b62');
    b.box(x+sign*.099,1.301,tapZ,.209,.043,.043,'#c8a66c');
    b.round(x+sign*.19,1.271,tapZ,.046,.069,.046,'#ac8b5e');
    b.box(x,1.080,tapZ,.118,.023,.036,'#7e6745');
  }
  k.solid(x,z,w,d);
}

export function buildJewettDarkroom(group,b,p){
  const k=campusRoomKit(group,b,p),{W,D,H}=k;
  roomSurfaces(group,W,D,H);k.rear(2*W,H,'#906030');
  for(const x of [-3.34,-1.67,0,1.67,3.34])b.box(x,H-.095,0,.16,.19,2*D,'#a4652c');
  for(const z of [-2.60,.55])b.box(0,H-.22,z,2*W,.060,.066,'#704724');
  // The overhead safelight is a squat amber box suspended between the beams.
  for(const x of [-1.6,1.94]){
    b.box(x,H-.24,-.70,.033,.28,.033,'#67502f');
    b.box(x,H-.43,-.70,.43,.26,.34,'#af7935',0,.23);
    b.box(x,H-.556,-.685,.387,.031,.295,'#ffdc77',0,.23);
  }
  for(let i=0;i<4;i++)enlargerBay(k,-3.42+i*1.52,-D+.064,0,1.52,i,i===3);
  for(let i=0;i<3;i++)enlargerBay(k,W-.064,-2.72+i*1.49,-Math.PI/2,1.49,i+4,i===2);
  // The photograph shows a dark framed panel and a slatted grille between
  // the two banks, providing a visual break behind the wet island.
  const panelX=2.71;
  b.box(panelX,1.05,-D+.05,.91,2.09,.060,'#784d2b');
  b.box(panelX,1.035,-D+.095,.813,1.99,.044,'#553c2d');
  b.box(panelX,2.48,-D+.066,.86,.238,.045,'#855e32');
  for(let i=0;i<8;i++)b.box(panelX+(i-3.5)*.096,2.48,-D+.094,.070,.192,.012,'#64452c');
  k.solid(-1.14,-D+.48,6.08,.84);
  k.solid(W-.48,-1.23,.84,4.47);
  // A round clock with a light dial is visible above the back bank.
  const cx=-.89,cy=2.715,cz=-D+.079;
  b.round(cx,cy,cz,.369,.056,.369,'#44311f',0,Math.PI/2);
  b.round(cx,cy,cz+.037,.306,.022,.306,'#e5bc78',0,Math.PI/2);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    b.box(cx+Math.sin(a)*.123,cy+Math.cos(a)*.123,cz+.054,.010,i%3?.018:.030,.011,'#513321',0,0,-a);
  }
  b.box(cx-.027,cy+.031,cz+.06,.013,.083,.011,'#4b3120',0,0,.67);
  b.box(cx+.009,cy+.048,cz+.063,.012,.099,.011,'#4b3120',0,0,-.18);
  // Hanging studio aprons on the unpictured entry side are illustrative.
  for(const [i,ax] of [-2.66,-2.11].entries()){
    const az=D-.09,ink=i?'#60412b':'#4e3b30';
    b.box(ax,1.69,az,.062,.055,.085,'#a48451');
    for(const s of [-1,1])b.box(ax+s*.054,1.58,az-.046,.026,.20,.018,ink,0,0,s*.37);
    k.face([ax-.073,1.49,az-.053],[ax+.073,1.49,az-.053],[ax+.213,.76,az-.061],[ax-.211,.76,az-.060],ink);
  }
  wetIsland(k);
  return k.finish().solids;
}
