// Shafer's main west entrance, from the College housing photograph.
// Three risers above the surveyed court, which lies at 48.42 m at the foot of the stair.
export const shaferThreshold=48.91;
export const shaferDoorDepth=-.11;
export const shaferStairWidth=2.76;

export function addShaferQuadDoor(face,station,{bricks,trim,doors}){
  const spring=2.22,radius=.79,rise=.51,cutHalf=1.11;
  const buff='#c9bca3',light='#ded1b5',shade='#94836e';
  const leaf='#25483b',panel='#1d382e',bead='#3a6050';
  const at=(x,y,depth)=>face.at(station+x,shaferThreshold+y,depth);
  const rect=(batch,left,right,bottom,top,color,depth)=>face.rect(batch,station+left,station+right,
    shaferThreshold+bottom,shaferThreshold+top,color,depth);
  const arc=(angle,width,height,depth)=>at(width*Math.cos(angle),spring+height*Math.sin(angle),depth);

  // A pair of panelled leaves sits back in the opening below a glazed fanlight.
  const uv=Array(4).fill([.25,.033]);
  rect(trim,-radius,radius,0,spring,'#172d25',shaferDoorDepth-.02);
  for(const side of [-1,1]){
    const x=side*.395,l=x-.377,r=x+.377;
    doors.quad(at(l,.03,shaferDoorDepth),at(r,.03,shaferDoorDepth),
      at(r,spring-.055,shaferDoorDepth),at(l,spring-.055,shaferDoorDepth),leaf,uv);
    for(const [bottom,top] of [[.17,.80],[.97,2.06]]){
      rect(trim,l+.09,r-.09,bottom,top,bead,shaferDoorDepth+.014);
      rect(trim,l+.108,r-.108,bottom+.022,top-.022,panel,shaferDoorDepth+.024);
    }
    const y=1.14;
    trim.quad(at(x-.115,y,shaferDoorDepth+.027),at(x,y-.15,shaferDoorDepth+.027),
      at(x+.115,y,shaferDoorDepth+.027),at(x,y+.15,shaferDoorDepth+.027),bead);
    trim.quad(at(x-.078,y,shaferDoorDepth+.029),at(x,y-.105,shaferDoorDepth+.029),
      at(x+.078,y,shaferDoorDepth+.029),at(x,y+.105,shaferDoorDepth+.029),leaf);
    rect(trim,x-side*.265-.027,x-side*.265+.027,.95,1.11,'#807452',shaferDoorDepth+.041);
    const lo=side<0?-radius-.21:radius,hi=side<0?-radius:radius+.21;
    rect(trim,lo,hi,0,spring,buff,.13);
    rect(trim,side*.96-.035,side*.96+.035,0,spring,light,.166);
    const edge=side*radius;
    trim.quad(at(edge,0,shaferDoorDepth),at(edge,0,.13),at(edge,spring,.13),at(edge,spring,shaferDoorDepth),shade);
    for(let j=0;j<7;j++){
      const y=.08+j*.414;
      rect(trim,side*1.185-.195,side*1.185+.195,y,y+.15,j%2?buff:light,.117);
    }
    rect(trim,side*1.185-.2,side*1.185+.2,3.02,3.20,light,.14);
  }
  rect(trim,-.87,.87,spring-.063,spring+.009,light,.151);
  const rings=[
    [radius,rise,shaferDoorDepth,bead],
    [.822,.55,-.064,shade],
    [.858,.60,.130,light],
    [.902,.635,.081,'#865542'],
    [.942,.674,.16,light],
    [1.024,.765,.111,buff]
  ];
  for(let i=0;i<24;i++){
    const a=Math.PI*i/24,b=Math.PI*(i+1)/24;
    const glass=['#303e38','#35443f','#334142','#40534b','#36463f','#2e3f39'][Math.floor(i/4)];
    trim.tri(at(0,spring,shaferDoorDepth-.008),arc(a,radius,rise,shaferDoorDepth-.008),arc(b,radius,rise,shaferDoorDepth-.008),glass);
    for(let j=1;j<rings.length;j++){
      const [w,h,d]=rings[j-1],[v,k,e,color]=rings[j];
      trim.quad(arc(a,w,h,d),arc(b,w,h,d),arc(b,v,k,e),arc(a,v,k,e),color);
    }
    if(i%3===0&&i>0){
      const d=shaferDoorDepth+.018;
      trim.tri(at(0,spring,d),arc(a-.013,radius,rise,d),arc(a+.013,radius,rise,d),'#d2bb8a');
    }
  }
  // Shoulder brickwork closes the rectangular wall cut around the curved stone.
  const top=x=>Math.abs(x)>=.99?spring:spring+.735*Math.sqrt(1-(x/.99)**2);
  for(let i=0;i<28;i++){
    const l=-cutHalf+2*cutHalf*i/28,r=l+2*cutHalf/28;
    bricks.quad(at(l,top(l),-.018),at(r,top(r),-.018),at(r,3.32,-.018),at(l,3.32,-.018),'#996e5c',
      [[l/3.3,top(l)/3.3],[r/3.3,top(r)/3.3],[r/3.3,3.32/3.3],[l/3.3,3.32/3.3]]);
    if (Math.abs((l+r)/2)>.96) rect(bricks,l,r,-.58,spring,'#996e5c',-.018);
  }
  rect(bricks,-.96,.96,-.58,0,'#996e5c',-.018);
  // A carved name stone sits between the round arch and the diamond in the
  // brick band. The photograph gives the relief outline, with worn lettering.
  const oval=(x,y,w,h,depth,color)=>{
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
      const rim=k=>at(x+w*Math.cos(k),y+h*Math.sin(k),depth);
      trim.tri(at(x,y,depth),rim(a),rim(b),color);
    }
  };
  oval(0,3.16,.58,.16,.178,shade);
  for(const x of [-.47,.47]){
    oval(x,3.16,.135,.145,.192,buff);
    oval(x,3.16,.075,.100,.205,light);
    oval(x,3.16,.037,.058,.212,shade);
  }
  oval(0,3.16,.42,.136,.217,buff);
  oval(0,3.16,.353,.105,.227,light);
  for(const [y,w] of [[3.37,1.45],[3.70,1.39]]) {
    rect(trim,-w,w,y,y+.093,buff,.15);
    rect(trim,-w-.027,w+.027,y+.069,y+.106,light,.182);
  }
  trim.quad(at(-.23,3.57,.081),at(0,3.435,.081),at(.23,3.57,.081),at(0,3.706,.081),light);

  // The first sash is directly over the doorway. A small pediment and two
  // obelisks give this bay its silhouette above the stone belt course.
  rect(trim,-.66,.66,3.82,5.42,buff,.071);
  rect(trim,-.565,.565,3.91,5.37,'#2b4139',.084);
  for(let row=0;row<2;row++)for(let column=0;column<3;column++){
    const x=-.50+column*.34,y=3.99+row*.65;
    rect(trim,x,x+.317,y,y+.61,row===0?'#4f655c':'#657b70',.097);
  }
  rect(trim,-.66,.66,5.36,5.49,light,.193);
  trim.tri(at(-.55,5.47,.143),at(.55,5.47,.143),at(.08,5.75,.105),buff);
  for(const x of [-1.12,1.12]){
    rect(trim,x-.16,x+.16,3.78,3.92,buff,.146);
    trim.tri(at(x-.145,3.92,.137),at(x+.145,3.92,.137),at(x,4.94,.091),light);
    trim.tri(at(x-.145,3.92,.137),at(x,3.92,.236),at(x,4.94,.091),shade);
  }

  for(const side of [-1,1]){
    const x=side*1.22,iron='#2e332f';
    for(const [d,bottom] of [[.28,0],[1.46,-.38]]){
      trim.quad(at(x-.020,bottom,d),at(x+.020,bottom,d),at(x+.020,bottom+.82,d),at(x-.020,bottom+.82,d),iron);
      trim.quad(at(x-.020,bottom,d),at(x-.020,bottom,d+.04),at(x-.020,bottom+.82,d+.04),at(x-.020,bottom+.82,d),iron);
    }
    for(const [d,h,e,k] of [[.18,.84,.55,.84],[.55,.84,1.46,.46],[1.46,.46,1.57,.39]]){
      trim.quad(at(x-.024,h,d),at(x+.024,h,d),at(x+.024,k,e),at(x-.024,k,e),iron);
      trim.quad(at(x-.024,h-.036,d),at(x-.024,h,d),at(x-.024,k,e),at(x-.024,k-.036,e),iron);
      trim.quad(at(x+.024,h,d),at(x+.024,h-.036,d),at(x+.024,k-.036,e),at(x+.024,k,e),iron);
    }
  }
}
