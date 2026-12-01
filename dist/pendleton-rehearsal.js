import * as T from './vendor/three.module.min.js';

// Quarter-sawn white oak with the 3½-inch face and 1-inch gap published by
// the project architects. The upper wall has plywood behind the slats.
function slatMaterial(){
  const c=document.createElement('canvas');c.width=256;c.height=128;
  const g=c.getContext('2d');g.fillStyle='#a58a66';g.fillRect(0,0,256,128);
  const oak=['#c6a679','#cca979','#c4a071','#cfb086','#c9a679','#c9a879','#c1a077','#ccab7c'];
  for(let i=0;i<8;i++){
    const x=i*32;g.fillStyle=oak[i];g.fillRect(x,0,25,128);
    g.fillStyle='#d2b589';g.fillRect(x+1,0,1.4,128);
    g.fillStyle='#ba996e';g.fillRect(x+16+i%3,0,1,128);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  map.userData.columnsPerTile=8;
  return new T.MeshLambertMaterial({map,side:T.DoubleSide});
}

// The 2017 plan and section set the box dimensions. Michael Moran's published
// interior shows corner clerestories, another low window, two flown speakers
// and a central white reflector flanked by strips of red acoustic ceiling.
export function buildRehearsalShell(group,b,profile,windowTexture,doorHalf){
  const {width,depth,height}=profile,W=width/2,D=depth/2;
  const slats={positions:[],uv:[]},windows={positions:[],uv:[]};
  const front=(u,y)=>[u,y,-D],left=(u,y)=>[-W,y,-u],right=(u,y)=>[W,y,u],rear=(u,y)=>[-u,y,D];
  function pane(batch,face,l,r,bottom,top){
    const vertices=[[l,bottom],[r,bottom],[r,top],[l,bottom],[r,top],[l,top]];
    for(const [u,y] of vertices){
      batch.positions.push(...face(u,y));
      if(batch===slats)batch.uv.push(u/.9144,y/1.5);
      else batch.uv.push((u-l)/(r-l),(y-bottom)/(top-bottom));
    }
  }
  function mesh(batch,mat,name){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(batch.positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));geo.computeVertexNormals();
    const obj=new T.Mesh(geo,mat);obj.name=name;group.add(obj);
  }
  function glazing(face,l,r,bottom,top,count){
    pane(windows,face,l,r,bottom,top);
    const side=face===left||face===right;
    for(let j=0;j<=count;j++){
      const [x,y,z]=face(l+(r-l)*j/count,(bottom+top)/2);
      b.box(x,y,z,side?.13:.075,top-bottom+.06,side?.075:.13,'#a68660');
    }
    for(const y of [bottom,top]){
      const [x,,z]=face((l+r)/2,y);b.box(x,y,z,side?.14:r-l,.083,side?r-l:.14,'#a68660');
    }
  }
  const highSill=height-2.24,head=height-.40;
  // The side clerestory returns into the high corner of the end wall.
  pane(slats,left,-D,D,0,highSill);glazing(left,-D,D,highSill,head,8);pane(slats,left,-D,D,head,height);
  pane(slats,front,-W,.94,0,2.45);glazing(front,.94,W-.16,0,2.45,3);pane(slats,front,W-.16,W,0,2.45);
  pane(slats,front,-W,W,2.45,highSill);glazing(front,-W,-W+3.35,highSill,head,3);
  pane(slats,front,-W+3.35,W,highSill,head);pane(slats,front,-W,W,head,height);
  pane(slats,right,-D,D,0,height);
  pane(slats,rear,-W,-doorHalf,0,2.16);pane(slats,rear,doorHalf,W,0,2.16);pane(slats,rear,-W,W,2.16,height);
  mesh(slats,slatMaterial(),'Pendleton rehearsal hall white oak walls');
  mesh(windows,new T.MeshBasicMaterial({map:windowTexture,side:T.DoubleSide}),'Pendleton rehearsal hall corner glazing');
  for(const x of [-doorHalf,doorHalf])b.box(x,1.08,D-.025,.10,2.2,.13,'#98754f');
  b.box(0,2.17,D-.025,doorHalf*2+.10,.09,.13,'#98754f');
  for(const x of [-W,W])for(const y of [1.14,2.46])b.box(x,y,0,.09,.055,depth,'#ba976b');
  for(let y=2.49;y<highSill;y+=.61)b.box(0,y,-D+.017,width,.027,.038,'#c8ad85');

  b.box(0,height+.03,0,width,.10,depth,'#8e3730');
  for(let z=-D+.36;z<D;z+=1.14)b.box(0,height-.10,z,width,.16,.14,'#9b7956');
  const ry=height-.80,span=width*.60,length=depth*.86;
  for(let j=-1;j<=1;j++)b.box(j*span/3,ry+Math.abs(j)*.09,0,span/3+.025,.105,length,'#f0eee6',0,0,j*.085);
  for(const z of [-length/2,-length*.16,length*.17,length/2]){
    b.box(0,ry-.115,z,span+.08,.19,.16,'#363534');
    for(let x=-span/2+.24;x<span/2;x+=.53)b.box(x,ry-.232,z,.092,.037,.092,'#f7e9c1');
  }
  for(const x of [-1.89,1.89]){
    b.box(x,(ry+6.34)/2,-D+.6,.04,ry-6.34,.046,'#595953');
    b.box(x,5.87,-D+.6,.54,1.15,.43,'#393939',0,.05);
    b.box(x,5.73,-D+.84,.47,.77,.034,'#292b2b',0,.05);
  }
  return [];
}
