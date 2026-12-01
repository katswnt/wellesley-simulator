import * as T from './vendor/three.module.min.js';

// The Fall 2025 CS240 syllabus identifies L037 as the Systems Lab. The College
// department's photograph shows black monitors, pale benches and blue trainers.
// Stylized teaching graphics below are original; no photographed documents,
// faces or text from the pictured workstations are reproduced.
function labAtlas(){
  const c=document.createElement('canvas');c.width=512;c.height=384;
  const g=c.getContext('2d');g.fillStyle='#e9eae1';g.fillRect(0,0,512,384);
  // A projected digital-logic slide, a workstation display, a keyboard and a trainer.
  g.fillStyle='#edf0e8';g.fillRect(0,0,512,176);g.fillStyle='#597886';g.font='bold 24px sans-serif';g.fillText('Digital logic',23,39);
  g.fillStyle='#8c9e9b';g.fillRect(24,54,457,2);
  const traces=['#538981','#b88958','#7286a0'];
  for(let j=0;j<3;j++){
    const y=79+32*j;g.fillStyle='#5b7479';g.font='14px monospace';g.fillText(['A','B','Q'][j],24,y+6);
    g.strokeStyle=traces[j];g.lineWidth=3;g.beginPath();g.moveTo(50,y);
    for(let k=0;k<9;k++){const off=((k>>(j%2))%2)*12;g.lineTo(50+k*47,y-off);g.lineTo(50+(k+1)*47,y-off);}g.stroke();
  }
  const monitor=g.createLinearGradient(0,181,0,315);monitor.addColorStop(0,'#7795a5');monitor.addColorStop(1,'#547685');
  g.fillStyle=monitor;g.fillRect(0,180,248,128);g.fillStyle='#a2b9c2';g.fillRect(18,197,210,11);
  g.fillStyle='#d8e3df';g.fillRect(18,208,210,79);g.fillStyle='#546d77';
  for(let j=0;j<6;j++)g.fillRect(28+(j%3)*4,218+j*10,43+(j*23)%114,3);
  g.fillStyle='#343b3f';g.fillRect(256,179,256,84);g.fillStyle='#51565a';
  for(let j=0;j<5;j++)for(let i=0;i<16;i++)g.fillRect(260+i*12+(j%2)*2,184+j*15,9,11);
  for(let j=0;j<5;j++)for(let i=0;i<3;i++)g.fillRect(460+i*15,184+j*15,11,11);
  g.fillStyle='#bec5c0';g.fillRect(256,270,256,110);g.fillStyle='#f3f0e1';g.fillRect(277,284,179,71);
  for(let j=0;j<8;j++)for(let i=0;i<31;i++){g.fillStyle=j%4===0?'#9ea3a0':'#969a93';g.fillRect(282+i*5.45,291+j*7.52,2,2);}
  for(let j=0;j<4;j++){g.fillStyle=['#ce7853','#bad19b','#a49761','#648f9f'][j];g.fillRect(467,286+j*19,22,8);}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export function systemsLabBenches(){
  const benches=[];
  // The published figure is workstation count. Use grouped movable bench rows
  // in the rectangle shown by the 2020 teaching plan, with a clear central aisle.
  for(let row=0;row<4;row++)for(const side of [-1,1]){
    const seats=row===3?2:3,spacing=.87,w=seats*spacing+.08;
    benches.push({x:side*(.68+w/2),z:-2.68+row*1.82,w,seats,spacing});
  }return benches;
}
export function buildSystemsLab(group,b,p,doorHalf){
  const {width,depth,height}=p,W=width/2,D=depth/2,solids=[],pos=[],uv=[];
  const ink='#393d3f',aluminum='#858b88';
  const solid=(x,z,w,d)=>solids.push([x-w/2,z-d/2,x+w/2,z+d/2]);
  function graphic(a,c,d,e,rect){
    const [l,t,r,v]=rect;
    for(const [point,xx,yy] of [[a,l,v],[c,r,v],[d,r,t],[a,l,v],[d,r,t],[e,l,t]]){
      pos.push(...point);uv.push(xx/512,1-yy/384);
    }
  }
  for(const s of [-1,1]){
    b.box(s*W,height/2,0,.11,height,depth,'#e4e2d8');b.box(s*(W-.065),.075,0,.05,.15,depth,'#888b85');
    b.box(s*(W+doorHalf)/2,height/2,D,W-doorHalf,height,.1,'#e4e2d8');b.box(s*doorHalf,1.08,D,.09,2.16,.15,aluminum);
  }
  b.box(0,(height+2.17)/2,D,2*doorHalf,height-2.17,.1,'#e4e2d8');b.box(0,2.17,D,2*doorHalf+.1,.09,.15,aluminum);
  b.box(0,height/2,-D,width,height,.12,'#e4e2d8');b.box(0,height+.04,0,width,.08,depth,'#e6e5dd');
  for(let z=-D+1;z<D;z+=2.45)for(const s of [-1,1])b.box(s*W*.52,height-.041,z,.25,.069,1.26,'#f7efd7');
  const boardW=width-1.10;
  b.box(0,1.87,-D+.099,boardW,1.60,.065,'#979f9b');b.box(0,1.87,-D+.145,boardW-.08,1.52,.034,'#e7e9dc');
  b.box(0,1.06,-D+.155,boardW+.02,.052,.17,aluminum);
  graphic([-1.43,1.25,-D+.168],[1.43,1.25,-D+.168],[1.43,2.57,-D+.168],[-1.43,2.57,-D+.168],[1,1,510,175]);
  for(let j=0;j<12;j++){
    const x=(j-5.5)*.36;b.box(x,.80,-D+.082,.27,.31,.022,j%3?'#d6d9cb':'#d1c6bf');
    b.box(x,.89,-D+.099,.20,.018,.008,'#87968e');
  }
  function trainer(x,z){
    const w=.31,d=.23,y=.811;
    b.box(x,y+.042,z,w,.087,d,'#306592');b.box(x,y+.096,z,w,.056,d,'#387aa1',0,.133);
    const top=(u,v)=>[x+u*w,y+.129-.033*v,z+v*d];
    graphic(top(-.48,.48),top(.48,.48),top(.48,-.48),top(-.48,-.48),[257,271,510,379]);
    // Three color patch cords arch between contacts on the bench-top unit.
    for(let j=0;j<3;j++){
      const col=['#a34e43','#c29c56','#688f89'][j],start=x-.094+j*.04;
      for(let n=0;n<4;n++){
        const xx=start+n*.026,yy=y+.136+.058*Math.sin(n*Math.PI/4),up=y+.136+.058*Math.sin((n+1)*Math.PI/4);
        b.box(xx+.013,(yy+up)/2,z+j*.019,Math.hypot(.026,up-yy),.008,.008,col,0,0,Math.atan2(up-yy,.026));
      }
    }
  }
  for(const bench of systemsLabBenches()){
    const {x,z,w,spacing,seats}=bench;
    b.box(x,.746,z,w,.080,.78,'#ad9e86');b.box(x,.79,z,w,.022,.78,'#deded8');
    for(const end of [-1,1])b.box(x+end*(w*.5-.16),.37,z,.082,.70,.61,'#788484');
    solid(x,z+.20,w,1.08);
    for(let i=0;i<seats;i++){
      const xx=x+(i-(seats-1)/2)*spacing;
      b.box(xx,.823,z-.08,.31,.043,.21,ink);b.box(xx,.952,z-.11,.057,.23,.06,ink);
      b.box(xx,1.142,z-.14,.49,.301,.046,ink);
      graphic([xx-.225,1.012,z-.114],[xx+.225,1.012,z-.114],[xx+.225,1.272,z-.114],[xx-.225,1.272,z-.114],[1,181,247,307]);
      b.box(xx,.815,z+.22,.425,.025,.156,'#373c3d');
      graphic([xx-.21,.830,z+.295],[xx+.21,.830,z+.295],[xx+.21,.830,z+.145],[xx-.21,.830,z+.145],[257,180,510,261]);
      b.round(xx+.275,.830,z+.21,.062,.048,.104,ink);
      const cz=z+.60;b.box(xx,.446,cz,.45,.065,.43,'#687272');b.box(xx,.656,cz+.19,.44,.36,.07,'#5a6566',0,.07);
      b.box(xx,.222,cz,.075,.40,.075,aluminum);b.box(xx,.048,cz,.42,.043,.066,ink);b.box(xx,.048,cz,.066,.043,.40,ink);
      if(i===0||i===2)trainer(xx+.276,z-.048);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:labAtlas(),side:T.DoubleSide}));mesh.name='Systems Lab displays and circuit trainers';group.add(mesh);
  return solids;
}
