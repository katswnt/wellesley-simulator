import * as T from './vendor/three.module.min.js';
import {plaque} from './indoor-kit.js';
import {conservatoryTexture} from './conservatory-materials.js';

// Scale the arc to the MassGIS roof outline. The college's May 2021 guide,
// pages 10–18, documents the adjoining sectors, planting forms and two paths.
// The glass partition between the biomes stands on the eleventh of the
// seventeen portals, as it meets a column in the architect's dry-biome photograph.
const inner=31,outer=43.8,west=-.655,east=.665,portals=17,divide=west+(east-west)*11/portals;
const polar=(angle,r,y=0)=>[r*Math.sin(angle),y,r*Math.cos(angle)-35];
const middle=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const pav=[17.15,2.1,-16.78],pavilionRadius=2.86,pavilionWalk=2.20;
const entry=polar(east,32.5,2.1);
const outside=[22.4,2.1,-17.8];
const onCircle=(center,angle,r,y)=>[center[0]+r*Math.cos(angle),y,center[2]+r*Math.sin(angle)];

function makeMesh(group,opacity=1){
  const position=[],color=[],indices=[],uv=[],tints=new Map();
  const texture=opacity===1?group.userData.conservatoryTexture:null;
  function vertices(points,tint,coords){
    if(!tints.has(tint))tints.set(tint,new T.Color(tint));
    const tone=tints.get(tint);
    const offset=position.length/3;
    for(let i=0;i<points.length;i++){
      const point=points[i];position.push(...point);color.push(tone.r,tone.g,tone.b);
      if(texture){
        if(coords){uv.push((2.016+coords[i][0]*.968)/3,.016+coords[i][1]*.968);continue;}
        // The projection is clipped to its atlas strip to avoid sampling a
        // neighbouring material. A gravel surface receives larger speckling.
        const mineral=tone.r>tone.g*1.18&&tone.g>tone.b*1.21;
        const x=(point[0]+point[1]*.34)*.33,z=(point[2]+point[1]*.73)*.33;
        uv.push(((mineral?1:0)+.04+.92*(x-Math.floor(x)))/3,z);
      }
    }
    return offset;
  }
  function triangle(a,b,c,tint,coords){const i=vertices([a,b,c],tint,coords);indices.push(i,i+1,i+2);}
  function quad(a,b,c,d,tint,coords){const i=vertices([a,b,c,d],tint,coords);indices.push(i,i+1,i+3,i+1,i+2,i+3);}
  function finish(){
    const geometry=new T.BufferGeometry();
    geometry.setIndex(indices);
    if(texture)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));geometry.computeVertexNormals();
    const mat=new T.MeshLambertMaterial({map:texture,vertexColors:true,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1});
    group.add(new T.Mesh(geometry,mat));
  }
  return {triangle,quad,finish};
}

function rod(mesh,a,b,r1,r2,tint,sides=5){
  const along=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
  const right=new T.Vector3().crossVectors(along,Math.abs(along.y)>.92?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
  const up=new T.Vector3().crossVectors(along,right);
  const ring=(p,r,i)=>p.map((v,k)=>v+r*(right.getComponent(k)*Math.cos(i*2*Math.PI/sides)+up.getComponent(k)*Math.sin(i*2*Math.PI/sides)));
  for(let i=0;i<sides;i++)mesh.quad(ring(a,r1,i),ring(a,r1,i+1),ring(b,r2,i+1),ring(b,r2,i),tint);
}

function makePaths(){
  const paths=[];
  function line(points,width,kind){for(let i=1;i<points.length;i++)paths.push({a:points[i-1],b:points[i],width,kind});}
  const high=2.1;
  line([west+.067,-.54,-.43,-.32,-.21,-.10,0,.10,.19,.30,.41,.53,east].map(a=>polar(a,32.5,high)),1.9,'upper');
  // The western gathering space occupies the roof of a mechanical room.
  line([polar(west+.066,32.5,high),polar(west+.066,37,high)],3.48,'mezzanine');
  line([entry,polar(.39,34.9,1.53),polar(.22,36.65,1.08),polar(.56,38.7,.43),polar(.59,39.7,.2),polar(.18,41.5,.12)],1.64,'ramp');
  line([[.18,41.5],[.055,41.5],[-.07,41.5],[-.13,41.25],[-.15,39.45],[-.27,39.3],[-.36,39.1],[-.43,38.8],[-.48,37],[-.47,34.7]].map(([a,r])=>polar(a,r,.12)),1.76,'lower');
  line([entry,middle(entry,outside,.45),outside],2.05,'link');
  const balcony=onCircle(pav,.60,pavilionWalk,high);
  line([middle(entry,outside,.45),balcony],1.75,'pavilion');
  line(Array.from({length:25},(_,i)=>onCircle(pav,.60+i*Math.PI/12,pavilionWalk,high)),1.13,'pavilion');
  return paths;
}
function nearSegment(x,z,line){
  const dx=line.b[0]-line.a[0],dz=line.b[2]-line.a[2];
  const t=Math.max(0,Math.min(1,((x-line.a[0])*dx+(z-line.a[2])*dz)/(dx*dx+dz*dz)));
  return {distance:Math.hypot(x-line.a[0]-t*dx,z-line.a[2]-t*dz),height:line.a[1]+t*(line.b[1]-line.a[1])};
}

function rail(mesh,a,b){
  const at=(p,h)=>[p[0],p[1]+h,p[2]];
  for(const h of [.18,.66,1.05])rod(mesh,at(a,h),at(b,h),h===1.05?.045:.014,h===1.05?.045:.014,'#83918d',5);
  const posts=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.55);
  for(let j=0;j<posts;j++){
    const post=middle(a,b,j/posts);rod(mesh,post,at(post,1.05),.035,.035,'#778582',5);
  }
  // The bridge has a wire infill. Short paired diagonals stay visible through the planting.
  const repeats=posts*3;
  for(let j=0;j<repeats;j++){
    const p=middle(a,b,j/repeats),q=middle(a,b,(j+1)/repeats);
    for(const [h,k] of [[.17,.67],[.67,.17]])rod(mesh,at(p,h),at(q,k),.005,.005,'#9ca6a2',3);
  }
}
function drawPaths(mesh,paths){
  for(const {a,b,width,kind} of paths){
    const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
    const offset=(p,k)=>[p[0]-k*dz/length,p[1],p[2]+k*dx/length];
    const l=offset(a,width/2),r=offset(a,-width/2),s=offset(b,-width/2),t=offset(b,width/2);
    mesh.quad(l,t,s,r,kind==='link'?'#acaea8':'#c2c9cb');
    if((kind==='upper'||kind==='ramp'||kind==='lower')&&length>2.15){
      const shadow=(p,q,f)=>{const v=middle(p,q,f);v[1]+=.008;return v;};
      mesh.quad(shadow(l,t,.31),shadow(l,t,.352),shadow(r,s,.675),shadow(r,s,.633),'#9fa8a7');
      mesh.quad(shadow(l,t,.39),shadow(l,t,.404),shadow(r,s,.729),shadow(r,s,.715),'#aeb4af');
    }
    // Continue the pavement around the outside of each bend. Straight strips
    // alone leave wedge-shaped gaps even though the same point is walkable.
    if(kind==='ramp'||kind==='lower'||kind==='upper'){
      for(let j=0;j<16;j++)mesh.triangle(a,onCircle(a,j*Math.PI/8,width/2,a[1]-.006),onCircle(a,(j+1)*Math.PI/8,width/2,a[1]-.006),'#c2c9cb');
    }
    for(const [p,q] of [[l,t],[s,r]]){
      const at=(point,h)=>[point[0],point[1]+h,point[2]];
      mesh.quad(p,q,at(q,-.23),at(p,-.23),'#808b8e');
      if(kind==='ramp'||kind==='lower'){
        const h=kind==='ramp'?.38:.27;
        const trim=Math.min(.38,.68/length),start=middle(p,q,trim),end=middle(p,q,1-trim);
        mesh.quad(start,end,at(end,h),at(start,h),'#a8aca5');
        rod(mesh,at(start,h),at(end,h),.016,.016,'#a1a69f',4);
      }
    }
    if(kind==='upper'&&Math.atan2(a[0],a[2]+35)<divide&&Math.atan2(b[0],b[2]+35)>west+.10)rail(mesh,l,t);
  }
}

// KVA's section has an asymmetric ridge, and clerestory panels rise out of
// the north wall. The architect's 2025 photograph from the visitor court counts
// seventeen portal bays between the gables. The short north slope has two rows
// of panes; the upper row is an operable vent in every other bay, beginning at
// the west gable. Inside, each long south cushion runs from the crest to the
// eave with no purlin across it.
function structure(mesh,glass){
  const spans=portals,stations=[0,.143,.23,1];
  function profile(a,t){
    const along=(a-west)/(east-west),peak=11.65-3.42*along;
    const h=t<=.23?peak-2.18*(1-t/.23):peak-(peak-2.6)*(t-.23)/.77;
    return polar(a,inner+(outer-inner)*t,h);
  }
  const metal='#758a90',face='#aabcc2',socket='#63757a';
  for(let i=0;i<spans;i++){
    const a=west+(east-west)*i/spans,b=west+(east-west)*(i+1)/spans;
    mesh.quad(polar(a,inner,0),polar(b,inner,0),polar(b,outer,0),polar(a,outer,0),a<divide?'#68583f':'#aa9172');
    const wall=5.25,rows=12;
    // Offset CMU faces and open cells are the north thermal planting wall.
    mesh.quad(polar(a,inner,0),polar(b,inner,0),polar(b,inner,wall),polar(a,inner,wall),'#9c9e96');
    for(let row=0;row<rows;row++)for(let j=0;j<5;j++){
      const shift=row%2*.5,u=a+(b-a)*Math.max(0,(j-shift)/4),v=a+(b-a)*Math.min(1,(j+1-shift)/4);
      if(v-u<.001)continue;
      const h=row*wall/rows,k=(row+1)*wall/rows,open=(i*19+row*7+j*5)%11<2&&row>2;
      const r=inner+(open?.15:.036);
      mesh.quad(polar(u+.0002,r,h+.011),polar(v-.0002,r,h+.011),polar(v-.0002,r,k-.01),polar(u+.0002,r,k-.01),['#b8bfbd','#c3c8c6','#b1b8b6'][(i*3+row+j)%3]);
      if(open){
        mesh.quad(polar(u+.001,r+.005,h+.10),polar(v-.001,r+.005,h+.10),polar(v-.001,r+.005,k-.09),polar(u+.001,r+.005,k-.09),'#7a8070');
        mesh.quad(polar(u,r+.005,h+.096),polar(v,r+.005,h+.096),polar(v,r+.17,h+.083),polar(u,r+.17,h+.083),'#b5b4a8');
      }
    }
    glass.quad(polar(a,inner,wall),polar(b,inner,wall),profile(b,0),profile(a,0),'#d3e4e5');
    rod(mesh,polar(a,inner+.09,wall),profile(a,0),.075,.075,face,5);
    for(let j=0;j<stations.length-1;j++){
      const p=profile(a,stations[j]),q=profile(b,stations[j]),u=profile(b,stations[j+1]),v=profile(a,stations[j+1]);
      const crest=stations[j]===.23,vent=j===1&&i%2===0;
      glass.quad(p,q,u,v,vent?'#bcd2d8':j%2?'#c1d9df':'#d9e7ec');
      rod(mesh,p,v,.095,.095,face,5);
      rod(mesh,p,q,crest?.1:.048,crest?.1:.048,metal,5);
      if(i===spans-1)rod(mesh,q,u,.09,.09,face,5);
      if(vent){
        // The vent sash is framed inside the portal, clear of both rafters.
        const l=middle(p,q,.1),r=middle(p,q,.9),m=middle(v,u,.1),n=middle(v,u,.9);
        rod(mesh,l,m,.04,.04,face,4);rod(mesh,r,n,.04,.04,face,4);
        rod(mesh,l,r,.055,.055,socket,5);
      }
    }
    const su=profile(a,1),sv=profile(b,1);
    glass.quad(polar(a,outer,.4),polar(b,outer,.4),sv,su,'#c2d8d9');
    mesh.quad(polar(a,outer,0),polar(b,outer,0),polar(b,outer,.4),polar(a,outer,.4),'#b8bab0');
    for(const h of [1.63,2.57])rod(mesh,polar(a,outer,h),polar(b,outer,h),.09,.09,metal,5);
    rod(mesh,polar(a,outer,.1),su,.095,.095,face,6);
    rod(mesh,polar(a,outer,.42),polar(b,outer,1.63),.034,.034,metal,4);
    rod(mesh,polar(a,outer,.9),polar(b,outer,.9),.11,.11,socket,6);
  }
  for(const a of [west,divide,east]){
    const openings=a===divide?[[31.36,33.68,2.1],[40.49,42.52,.12]]:a===east?[[31.28,33.7,2.1]]:[];
    const cuts=[inner,inner+(outer-inner)*.23,outer,...openings.flatMap(([l,r])=>[l,r])].sort((u,v)=>u-v);
    for(let i=1;i<cuts.length;i++){
      const l=cuts[i-1],r=cuts[i],opening=openings.find(([u,v])=>(l+r)/2>=u&&(l+r)/2<=v);
      const h=opening?opening[2]+2.28:.2,top=r=>profile(a,(r-inner)/(outer-inner));
      glass.quad(polar(a,l,h),polar(a,r,h),top(r),top(l),'#c8dfe2');
      rod(mesh,polar(a,l,opening?opening[2]:.2),top(l),.061,.061,metal,5);
      if(opening)rod(mesh,polar(a,l,h),polar(a,r,h),.065,.065,metal,5);
    }
  }
}

function leaf(mesh,base,angle,length,width,rise,tint){
  const dx=Math.cos(angle),dz=Math.sin(angle);
  const [x,y,z]=base;
  const tip=[x+dx*length,y+rise,z+dz*length];
  const mid=[x+dx*length*.45,y+rise*.58+length*.12,z+dz*length*.45];
  const a=[mid[0]-dz*width,mid[1],mid[2]+dx*width],b=[mid[0]+dz*width,mid[1],mid[2]-dx*width];
  const ridge=[mid[0],mid[1]+width*.34,mid[2]];
  mesh.triangle(base,a,ridge,tint,[[0,.50],[.45,0],[.45,.50]]);mesh.triangle(a,tip,ridge,tint,[[.45,0],[1,.50],[.45,.50]]);
  mesh.triangle(tip,b,ridge,tint,[[1,.50],[.45,1],[.45,.50]]);mesh.triangle(b,base,ridge,tint,[[.45,1],[0,.50],[.45,.50]]);
}
function rosette(mesh,pos,scale,palette,random){
  const n=9,offset=random()*6.28;
  for(let i=0;i<n;i++)leaf(mesh,pos,offset+i*2.40,(.5+random()*.4)*scale,.08*scale,(.25+random()*.4)*scale,palette[i%palette.length]);
}
const wetBlades=[
  ['#346747','#578157'],['#588848','#809c54'],['#456e44','#70934e'],
  ['#367257','#62946a'],['#638044','#8c9e52']
];

function broadLeaf(mesh,base,angle,length,width,lift,bend,colors){
  const dx=Math.cos(angle),dz=Math.sin(angle);
  const ribs=[0,.26,.56,.78,1].map(t=>{
    const w=width*Math.sin(t*Math.PI)**.76;
    const mid=[base[0]+dx*length*t,base[1]+lift*t+bend*Math.sin(t*Math.PI),base[2]+dz*length*t];
    return [mid,[mid[0]-dz*w,mid[1]-w*.35,mid[2]+dx*w],[mid[0]+dz*w*.92,mid[1]-w*.65,mid[2]-dx*w*.92]];
  });
  for(let i=1;i<ribs.length;i++){
    const [p,l,r]=ribs[i-1],[q,u,v]=ribs[i];
    const t=[0,.26,.56,.78,1],a=t[i-1],b=t[i];
    if(i===1){mesh.triangle(p,q,u,colors[0],[[0,.5],[b,.5],[b,0]]);mesh.triangle(p,v,q,colors[1],[[0,.5],[b,1],[b,.5]]);}
    else if(i===ribs.length-1){mesh.triangle(p,q,l,colors[0],[[a,.5],[1,.5],[a,0]]);mesh.triangle(r,q,p,colors[1],[[a,1],[1,.5],[a,.5]]);}
    else {mesh.quad(p,q,u,l,colors[0],[[a,.5],[b,.5],[b,0],[a,0]]);mesh.quad(r,v,q,p,colors[1],[[a,1],[b,1],[b,.5],[a,.5]]);}
  }
}

function broadClump(mesh,pos,height,width,random){
  const [x,y,z]=pos,offset=random()*6.28;
  const crown=[x+.12,y+height*.50,z-.08];
  rod(mesh,pos,crown,.08*height,.04*height,'#708050',5);
  for(let i=0;i<7;i++){
    const f=i/7,a=offset+i*2.4;
    const start=[crown[0]+Math.cos(a)*width*.10,y+height*(.16+f*.49),crown[2]+Math.sin(a)*width*.10];
    const span=width*(.72+random()*.32)*(1-.40*f);
    const petiole=[start[0]+Math.cos(a)*span*.24,start[1]+height*.18,start[2]+Math.sin(a)*span*.24];
    rod(mesh,start,petiole,height*.012,height*.009,'#7f904e',3);
    broadLeaf(mesh,petiole,a,span*.88,span*(.17+random()*.06),height*(.08+.16*f),height*.16,wetBlades[(i+Math.floor(offset))%wetBlades.length]);
  }
}

// Long rachises and paired tapered pinnae distinguish the tree fern from
// arching palm crowns and ground ferns, including at mobile resolution.
function fronds(mesh,pos,radius,random,fern){
  const count=fern?9:8,offset=random()*6.28;
  for(let i=0;i<count;i++){
    const a=offset+i*6.28/count,dx=Math.cos(a),dz=Math.sin(a),r=radius*(.77+random()*.28);
    const lift=fern?.35:.53,drop=fern?.15:.32;
    const ridge=t=>[pos[0]+dx*r*t,pos[1]+r*(lift*Math.sin(t*Math.PI)-drop*t),pos[2]+dz*r*t];
    const end=ridge(1);
    mesh.quad([pos[0]-.018*dz,pos[1],pos[2]+.018*dx],ridge(.55),end,[pos[0]+.018*dz,pos[1],pos[2]-.018*dx],'#9aa258');
    const pairs=fern?15:12;
    for(let j=0;j<pairs;j++){
      const t=.06+j*.87/pairs;
      const span=r*(fern?.22:.29)*Math.sin(Math.PI*(.18+.8*t))*(1-.25*t);
      const first=ridge(t),last=ridge(t+(fern?.041:.047));
      for(const sign of [-1,1]){
        const sweep=span*(fern?.53:.36),side=sign*span;
        const tip=[first[0]+dx*sweep-dz*side,first[1]-span*(fern?.18:.67),first[2]+dz*sweep+dx*side];
        const tint=fern?['#376b40','#4e8853','#608a4e']:['#457950','#588a4b','#71965b'];
        mesh.triangle(first,tip,last,tint[(i+j+(sign===1?1:0))%3]);
      }
    }
  }
}

function palm(mesh,pos,height,spread,random,fern){
  const [x,y,z]=pos,top=[x+.19,y+height,z-.14];
  rod(mesh,pos,top,height*(fern?.045:.028),height*.024,fern?'#655239':'#877b5c',6);
  if(fern)rod(mesh,[top[0],top[1]-.42,top[2]],top,.15,.22,'#665237',6);
  fronds(mesh,top,spread,random,fern);
}

function boulder(mesh,p,rise,radius,tints,random){
  const offset=random()*6.28,ring=[],shoulder=[];
  for(let i=0;i<7;i++){
    const a=offset+i*6.283/7,r=radius*(.84+random()*.18),h=rise*(.51+random()*.22);
    ring.push([p[0]+Math.cos(a)*r,p[1]-.04,p[2]+Math.sin(a)*r*.78]);
    shoulder.push([p[0]+Math.cos(a)*r*.79,p[1]+h,p[2]+Math.sin(a)*r*.64]);
  }
  const peak=[p[0]-.17*radius,p[1]+rise,p[2]+.12*radius];
  for(let i=0;i<7;i++){
    const n=(i+1)%7;
    mesh.quad(ring[i],ring[n],shoulder[n],shoulder[i],tints[i%tints.length]);
    mesh.triangle(shoulder[i],shoulder[n],peak,tints[n%tints.length]);
  }
}

function cactus(mesh,p,h,random){
  const top=[p[0],p[1]+h,p[2]],r=h*.105;
  rod(mesh,p,top,r,r*.82,'#748b64',8);
  rod(mesh,top,[p[0],top[1]+r*.55,p[2]],r*.82,r*.3,'#8c9d71',8);
  for(let i=0;i<2;i++){
    const a=i*Math.PI+.34+random()*.32,base=[p[0],p[1]+h*(.31+i*.16),p[2]];
    const elbow=[p[0]+Math.cos(a)*h*.21,base[1]+h*.064,p[2]+Math.sin(a)*h*.21];
    rod(mesh,base,elbow,r*.57,r*.58,'#748c66',6);
    rod(mesh,elbow,[elbow[0],elbow[1]+h*(.15+random()*.18),elbow[2]],r*.58,r*.49,'#8a9d70',6);
  }
}

function paddleCactus(mesh,p,h,random){
  function pad(base,angle,width,height,lean,tint){
    const dx=Math.cos(angle),dz=Math.sin(angle);
    const edge=(t,w)=>[base[0]+dx*(lean*t+w),base[1]+height*t,base[2]+dz*(lean*t+w)];
    const outline=[edge(0,0),edge(.28,-width*.82),edge(.67,-width),edge(.93,-width*.55),edge(1,0),
      edge(.92,width*.67),edge(.62,width),edge(.25,width*.73)];
    const mid=edge(.58,0);mid[0]-=dz*width*.21;mid[2]+=dx*width*.21;
    for(let i=0;i<8;i++)mesh.triangle(mid,outline[i],outline[(i+1)%8],tint);
    return edge(.80,0);
  }
  const a=random()*6.28,mid=pad(p,a,.22*h,.55*h,-.06*h,'#769887');
  for(const side of [-1,1]){
    const next=pad(mid,a+side*.33,.19*h,.42*h,side*.29*h,side===1?'#8eac89':'#6f9278');
    pad(next,a+.40,.13*h,.32*h,side*.16*h,'#90a880');
  }
}

function bromeliad(mesh,p,scale,random){
  const offset=random()*6.28;
  for(let j=0;j<12;j++)leaf(mesh,p,offset+j*2.4,(.30+.28*(j%3))*scale,.09*scale,(.14+.10*(j%3))*scale,
    ['#72914b','#507a50','#7c9254'][j%3]);
  const crest=[p[0],p[1]+.35*scale,p[2]];
  for(let k=0;k<8;k++)leaf(mesh,crest,offset+k*2.4,.16*scale,.047*scale,(.12+.032*k)*scale,
    ['#aa594c','#cb7050','#d18e58'][k%3]);
}

function camellia(mesh,random){
  const at=displayFrame(pav,.15),fork=at(.075,.90,.04),crotch=at(-.015,1.31,-.015);
  rod(mesh,pav,fork,.145,.108,'#756958',8);rod(mesh,fork,crotch,.107,.079,'#766856',8);
  const branchColors=['#71624f','#87745a','#7c6a54'];
  const leaves=[['#31593c','#4c734c'],['#375d40','#5b7c4c'],['#476943','#668253']];
  for(let i=0;i<6;i++){
    const a=i*2.40+.21,h=1.48+.13*i,root=i<3?fork:crotch;
    const arm=at(Math.cos(a)*.50,h,Math.sin(a)*.50);
    rod(mesh,root,arm,.082-i*.006,.047,branchColors[i%3],6);
    for(let j=0;j<5;j++){
      const d=a+(j-2)*.38,level=(j+i*.37)%4.8/4.8;
      const r=1.21-.54*level,end=at(Math.cos(d)*r,1.68+level*1.64,Math.sin(d)*r);
      rod(mesh,arm,end,.045,.024,branchColors[(i+j)%3],5);
      for(let k=0;k<4;k++){
        const t=.32+k*.19,base=middle(arm,end,t),theta=d+(k%2?1:-1)*(.44+random()*.52);
        const tip=[base[0]+Math.cos(theta)*.45,base[1]+.22+.19*random(),base[2]+Math.sin(theta)*.45];
        rod(mesh,base,tip,.019,.004,'#847255',4);
        for(let n=0;n<10;n++){
          const joint=middle(base,tip,.27+n*.073),side=theta+(n%2?1:-1)*(.48+.49*random());
          broadLeaf(mesh,joint,side,.15+.11*random(),.052+.018*random(),.015+.062*random(),.034,leaves[(i+n)%3]);
        }
        if((i+j+k)%5===0){
          for(let n=0;n<14;n++)leaf(mesh,tip,n*2.4,.063-.002*(n%4),.029,.017+.008*(n%3),['#bd5e6e','#b34f65','#d8818a'][n%3]);
        }
      }
    }
  }
}

// The guide identifies collections and planting forms. Individual crowns and
// rocks are grouped for the walkthrough rather than mapped accession by accession.
function vegetation(group,paths,random){
  const patches=Array.from({length:9},()=>makeMesh(group));
  const patch=a=>patches[Math.min(8,Math.max(0,Math.floor((a-west)/(east-west)*9)))];
  function clearance(p){
    return Math.min(...paths.map(line=>nearSegment(p[0],p[2],line).distance-line.width/2));
  }
  for(let row=0;row<3;row++){
    for(let i=0;i<11;i++){
      const a=west+.055+i*.072+(row%2)*.034+random()*.015;
      const r=34.7+row*2.55+random()*.5,p=polar(a,r);
      const clear=clearance(p);if(clear<.65)continue;
      const mesh=patch(a);
      if((i+2*row)%5===0){
        const h=Math.min(3.2+random()*2.15,6.1-.105*(r-34));
        palm(mesh,p,h,2.1+random()*.95,random,i%2===0);
      }else{
        const h=1.8+random()*2.9;
        broadClump(mesh,p,h,Math.min(clear+.32,1.5+random()*1.05),random);
      }
    }
  }
  for(let i=0;i<480;i++){
    const a=west+.017+random()*(east-west-.034),r=inner+.47+random()*(outer-inner-.94);
    const p=polar(a,r),mesh=patch(a),clear=clearance(p);
    if(a>=divide)p[1]=dryGround(p,paths);
    if(clear<.18)continue;
    if(a<divide){
      if(i%6===0){
        const h=.32+random()*.48;
        fronds(mesh,[p[0],h,p[2]],Math.min(clear+.24,.70+random()*.64),random,true);
      }else if(i%7===0)bromeliad(mesh,p,.73+random()*.50,random);
      else if(i%3===0)broadClump(mesh,p,.65+random()*1.1,Math.min(clear+.19,.62+random()*.55),random);
      else rosette(mesh,p,.85+random()*1.15,['#567748','#75904c','#3f704c'],random);
    }else if(i%9===0&&clear>.45)cactus(mesh,p,1.30+random()*1.45,random);
    else if(i%5===0&&clear>.26)paddleCactus(mesh,p,.72+random()*.94,random);
    else if(i%4===0)boulder(mesh,p,.17+random()*.39,Math.min(clear+.10,.32+random()*.61),['#b89a7d','#a28871','#b5a289'],random);
    else rosette(mesh,p,.52+random()*(clear>.48?1.03:.43),['#79917c','#98a997','#72978d','#8c9b74'],random);
  }
  // Taller, branched succulents give the dry beds an upper tier. The narrow
  // switchback divides several beds, so keep their crowns inside the islands.
  for(const [a,r,h] of [[.23,38.5,2.05],[.35,40.2,1.7],[.43,36.4,2.1],[.53,36.6,2.65],[.63,41.2,1.85]]){
    const p=polar(a,r),mesh=patch(a);p[1]=dryGround(p,paths);
    if(clearance(p)<.38)continue;
    rod(mesh,p,[p[0],p[1]+h*.63,p[2]],.115,.073,'#887e5b',6);
    for(let j=0;j<3;j++){
      const dir=j*2.4+a,reach=.28+random()*.30;
      const end=[p[0]+reach*Math.cos(dir),p[1]+h*(.62+random()*.27),p[2]+reach*Math.sin(dir)];
      rod(mesh,[p[0],p[1]+h*.48,p[2]],end,.077,.041,'#8e8566',5);
      rosette(mesh,end,.70+random()*.29,['#6e8970','#829561','#8b9c71'],random);
    }
  }
  // Mineral mulch, rocks and accession cards flank the dry collections.
  // Keep the cards legible as objects, without attaching invented plant names.
  for(let i=0;i<76;i++){
    const a=divide+.014+random()*(east-divide-.033),r=inner+.55+random()*(outer-inner-1.10);
    const p=polar(a,r),clear=clearance(p);p[1]=dryGround(p,paths);
    if(clear<.13)continue;
    const mesh=patch(a),size=Math.min(clear+.10,.22+random()*.7);
    boulder(mesh,p,size*(.41+random()*.45),size,['#bc9b80','#9f866d','#a78e78'],random);
    if(i%3===0){
      const plant=[p[0]+size*.50,p[1],p[2]+size*.30];
      rosette(mesh,plant,.48+random()*.51,['#849e89','#a7b4a1','#679287'],random);
    }
  }
  for(const [a,r] of [[-.47,33.74],[-.11,33.70],[.045,40.35],[.25,33.82],[.34,39.15],[.47,40.85],[.55,37.62]]){
    const mesh=patch(a),p=polar(a,r),h=.5;
    if(clearance(p)<.035)continue;
    rod(mesh,p,[p[0],h,p[2]],.022,.022,'#5f665a',4);
    const corner=(dx,dz)=>[p[0]+dx*Math.cos(a)-dz*Math.sin(a),h+.075+dz*.44,p[2]+dx*Math.sin(a)+dz*Math.cos(a)];
    mesh.quad(corner(-.17,-.12),corner(.17,-.12),corner(.17,.12),corner(-.17,.12),'#e8e2c9');
  }
  for(let i=0;i<106;i++){
    const a=west+(divide-west)*random(),p=polar(a,inner+.24,1.70+random()*3.46);
    rosette(patch(a),p,.40+random()*.62,['#75875a','#486f53','#597657'],random);
  }
  // Epiphytes occupy pockets in the thermal wall. Runners and trailing
  // blades break its silhouette at the height of the upper walk.
  for(let i=0;i<32;i++){
    const a=west+.022+(east-west-.04)*i/32,mesh=patch(a),wet=a<divide;
    const y=3.20+random()*1.55,r=inner+.20;
    const base=polar(a,r,y);
    if(!wet&&i%2===0){paddleCactus(mesh,base,.45+random()*.38,random);continue;}
    for(let j=0;j<6;j++){
      const width=.033+.029*random(),length=.33+.63*random();
      const theta=a+Math.PI*.5+(random()-.5)*1.85;
      broadLeaf(mesh,base,theta,.19+.31*random(),width,-length,.13,['#709367','#486d4f']);
    }
    if(wet&&i%3===0){
      const tail=polar(a+.005,r+.16,y-.62);rod(mesh,base,tail,.012,.006,'#837f59',3);
      for(let k=0;k<5;k++)broadLeaf(mesh,middle(base,tail,k*.19),a+Math.PI*.5+(k%2?1:-1),.22,.055,-.055,.06,['#4d7856','#6e915f']);
    }
  }
  for(const bed of patches)bed.finish();
}

// Coordinates in a display's own horizontal frame keep cases, bench slats and
// specimen labels aligned with the curved walls instead of the world axes.
function displayFrame(center,a){
  const c=Math.cos(a),s=Math.sin(a);
  return (u,y,v)=>[center[0]+u*c+v*s,center[1]+y,center[2]-u*s+v*c];
}
function slab(mesh,at,x,y,z,w,h,d,tint){
  const p=[at(x-w/2,y,z-d/2),at(x+w/2,y,z-d/2),at(x+w/2,y,z+d/2),at(x-w/2,y,z+d/2)];
  const q=p.map(([u,k,v])=>[u,k+h,v]);
  mesh.quad(...q,tint);
  for(let i=0;i<4;i++)mesh.quad(p[i],p[(i+1)%4],q[(i+1)%4],q[i],tint);
}
function woodBench(mesh,at,width,back=false){
  for(const x of [-width*.36,width*.36])slab(mesh,at,x,0,0,.105,.42,.45,'#69716b');
  for(let i=0;i<7;i++)slab(mesh,at,0,.42,-.21+i*.07,width,.068,.058,['#ad845c','#bc956d','#9f7855'][i%3]);
  if(back)for(let i=0;i<4;i++)slab(mesh,at,0,.55+i*.091,.21,width,.079,.052,'#ad845c');
}
function dryGround(p,paths){
  const nearest=paths.reduce((best,line)=>{
    if(line.kind!=='upper'&&line.kind!=='ramp')return best;
    const sample=nearSegment(p[0],p[2],line);
    return sample.distance<best.distance?{...sample,width:line.width}:best;
  },{distance:Infinity});
  return Math.max(-.05,nearest.height-.34+Math.min(.42,Math.max(0,nearest.distance-nearest.width/2)*.42));
}
function dryBeds(mesh,paths){
  const cols=34,rows=26;
  const v=(i,j)=>{
    const p=polar(divide+(east-divide)*i/cols,inner+(outer-inner)*j/rows);p[1]=dryGround(p,paths);return p;
  };
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)mesh.quad(v(i,j),v(i+1,j),v(i+1,j+1),v(i,j+1),['#927961','#988065','#a28a70'][(3*i+j)%3]);
}
function aquatics(mesh,glass,random){
  // The college documents a low brackish mangrove tank and a planted
  // freshwater paludarium. Their stands differ markedly in height and form.
  const at=displayFrame(polar(-.26,41.75),-.26),end=displayFrame(polar(-.539,35.72),-.52+Math.PI*.5);
  slab(mesh,at,0,0,0,3.25,.28,1.40,'#58645a');
  slab(mesh,at,0,.28,0,3.25,.45,1.40,'#586d59');
  slab(mesh,at,0,.73,0,3.24,.025,1.39,'#849e85');
  for(const x of [-1.49,-.92,.52,.99]){
    const root=at(x,.735,.08),top=at(x+.05,1.23+random()*.46,0);
    for(const side of [-1,1])rod(mesh,at(x+side*.16,.735,.18),at(x,.98,.08),.018,.044,'#675a40');
    rod(mesh,root,top,.054,.035,'#776e4e');
    for(let j=0;j<10;j++)broadLeaf(mesh,top,j*2.4,.24+.14*random(),.068,.035,.066,['#63804c','#7b9459']);
  }
  slab(mesh,end,0,0,0,2.78,.68,.89,'#555c57');
  slab(mesh,end,0,.68,0,2.72,.08,.83,'#8c8060');
  mesh.quad(end(-1.34,.76,-.40),end(1.34,.76,-.40),end(1.34,1.56,-.40),end(-1.34,1.56,-.40),'#587669');
  glass.quad(end(-1.34,1.24,-.40),end(1.34,1.24,-.40),end(1.34,1.24,.40),end(-1.34,1.24,.40),'#89b4a3');
  for(let i=0;i<20;i++){
    const x=(random()-.5)*2.38,z=(random()-.5)*.58,h=.18+.65*random();
    for(let j=0;j<3;j++)leaf(mesh,end(x,.77,z),j*2.4+x,.15,.06,h*(.7+random()*.3),['#70924c','#7f9d57','#53775a'][j]);
  }
  for(let i=0;i<7;i++){
    const x=-1.04+i*.27,y=.96+.18*random(),z=.14+random()*.21;
    mesh.quad(end(x-.06,y,z),end(x,y+.031,z),end(x+.069,y,z),end(x,y-.028,z),i%2?'#b3a67c':'#ac8b65');
    mesh.triangle(end(x-.057,y,z),end(x-.10,y+.028,z),end(x-.10,y-.025,z),'#998970');
  }
  for(const z of [-.46,.46])glass.quad(end(-1.39,.68,z),end(1.39,.68,z),end(1.39,1.58,z),end(-1.39,1.58,z),'#b2d5ce');
  for(const x of [-1.4,1.4]){
    rod(mesh,end(x,.68,.46),end(x,1.58,.46),.017,.017,'#53665f',4);
    glass.quad(end(x,.68,-.46),end(x,.68,.46),end(x,1.58,.46),end(x,1.58,-.46),'#b2d5ce');
    rod(mesh,end(x,.68,-.46),end(x,1.58,-.46),.016,.016,'#556760',4);
  }
  for(const z of [-.46,.46])rod(mesh,end(-1.4,1.58,z),end(1.4,1.58,z),.024,.024,'#526760',4);
}
function collectionCards(group,mesh,paths){
  const specimens=[
    ['Dragon tree','Dracaena draco',.438,36.53,.39,34.9,.70],
    ['Living stones','Lithops',.210,42.62,.22,41.38,1.02],
    ['Gilboa fossil tree stump','Middle Devonian',-.20,38.54,-.2,39.36,.56],
    ['Freshwater paludarium','Aquatic collection',-.522,34.82,-.47,34.70,.78],
    ['Slipper orchids','Orchid collection',-.345,40.26,-.34,39.17,.49]
  ];
  for(const [title,subtitle,a,r,visitorAngle,visitorRadius,stand] of specimens){
    const p=polar(a,r),target=polar(visitorAngle,visitorRadius),y=a>divide?dryGround(p,paths):0;
    const canvas=document.createElement('canvas');canvas.width=400;canvas.height=146;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#eeeada';ctx.fillRect(0,0,400,146);
    ctx.fillStyle='#304636';ctx.fillRect(17,17,4,111);ctx.font='bold 31px Georgia,serif';
    ctx.fillText(title,36,66,350);ctx.font='italic 24px Georgia,serif';ctx.fillText(subtitle,36,108,350);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const card=new T.Mesh(new T.PlaneGeometry(.49,.179),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    card.position.set(p[0],y+stand,p[2]);card.rotation.order='YXZ';
    card.rotation.y=Math.atan2(target[0]-p[0],target[2]-p[2]);card.rotation.x=-.20;group.add(card);
    rod(mesh,[p[0],y,p[2]],[p[0],y+stand-.06,p[2]],.013,.013,'#69776a',4);
  }
}
function collections(mesh,glass,paths,random){
  dryBeds(mesh,paths);aquatics(mesh,glass,random);
  const dragon=polar(.44,36.98);dragon[1]=dryGround(dragon,paths);
  const fork=[dragon[0]+.20,dragon[1]+1.47,dragon[2]],brown='#8e7f65';
  rod(mesh,dragon,fork,.19,.15,brown,8);
  for(let i=0;i<5;i++){
    const a=.4+i*2.4,crown=[fork[0]+.62*Math.cos(a),fork[1]+.56+.31*(i%2),fork[2]+.62*Math.sin(a)];
    rod(mesh,fork,crown,.11,.074,brown,6);
    for(let j=0;j<24;j++){
      const reach=.39+.31*(j%3)/2;
      leaf(mesh,crown,a+j*2.4,reach,.041,.22+(j%4)*.11,['#697e60','#8a9b72','#9da880'][j%3]);
    }
  }
  palm(mesh,polar(-.13,36.45),6.1,2.62,random,false);
  palm(mesh,polar(-.275,35.5),4.35,2.22,random,true);
  // The exterior edge of the low walk carries purpose-built planting benches.
  for(let i=0;i<9;i++){
    const a=.207+i*.049,at=displayFrame(polar(a,43.02),a);
    slab(mesh,at,0,.12,0,1.96,.65,.91,'#92968c');
    slab(mesh,at,0,.77,0,1.96,.12,.92,'#9d9280');
    slab(mesh,at,0,.89,0,1.89,.013,.855,'#a28e70');
    for(let k=0;k<16;k++){
      const x=(random()-.5)*1.76,z=(random()-.5)*.7,p=at(x,.91,z);
      if(i%3){rosette(mesh,p,.10+.23*random(),['#95aa89','#85a091','#b5b39a'],random);continue;}
      for(const sign of [-1,1])boulder(mesh,at(x+sign*.024,.91,z),.045,.036,['#ac997e','#b29c7e','#938774'],random);
    }
    for(const x of [-.65,.40]){
      rod(mesh,at(x,.9,.10),at(x,1.13,.12),.006,.006,'#bdbbb0',3);
      mesh.quad(at(x-.04,1.07,.12),at(x+.04,1.07,.12),at(x+.04,1.18,.14),at(x-.04,1.18,.14),'#e6dfc8');
    }
  }
  const fossil=polar(-.20,37.85);
  boulder(mesh,fossil,.98,.69,['#938673','#7a7767','#a0947c','#827968'],random);
  for(let i=0;i<11;i++){
    const at=displayFrame(fossil,i*.195-1.12);
    rod(mesh,at(0,.06,.51),at(0,.70,.33),.023,.013,'#8e856f',4);
  }
  // Small orchid flowers rise above fans of strap-shaped leaves in the wet bed.
  for(let i=0;i<17;i++){
    const a=-.365+.09*random(),r=40.5+random()*.53,p=polar(a,r,.18);
    rosette(mesh,p,.38,['#507853','#769659','#698351'],random);
    const top=[p[0]+.06,.65+random()*.35,p[2]];
    rod(mesh,p,top,.009,.006,'#7f8654',4);
    for(let j=0;j<4;j++)leaf(mesh,top,j*1.57,.078,.025,.022,['#b69370','#d3cca0','#cfb589','#b6ab72'][j]);
    boulder(mesh,[top[0],top[1]-.021,top[2]],.045,.039,['#ccaf74','#d1b786'],random);
  }
  // Western overlook with fixed slatted benches and one gathering table.
  const a=west+.067,at=displayFrame(polar(a,34.55,2.1),a);
  slab(mesh,at,0,-2.10,0,4.34,2.096,7.0,'#b1aca0');
  for(const v of [-2.42,2.45])woodBench(mesh,displayFrame(at(-1.72,.008,v),a+Math.PI/2),1.42);
  const table=displayFrame(at(.84,.008,1.42),a+Math.PI/2);
  slab(mesh,table,0,.70,0,1.29,.065,.66,'#d4cfc1');
  for(const x of [-.51,.51])for(const z of [-.21,.21])slab(mesh,table,x,0,z,.045,.70,.045,'#69716b');
  const key=displayFrame(at(-1.73,.008,.03),a+Math.PI/2);
  slab(mesh,key,0,.69,0,1.23,.13,.34,'#494945');
  for(let i=0;i<24;i++)slab(mesh,key,-.55+i*.048,.823,-.06,.044,.01,.15,'#e5dfcb');
  for(const x of [-.4,.4])slab(mesh,key,x,0,0,.055,.69,.055,'#585e5a');
}
// A small baked panorama keeps the horizon continuous through every roof bay.
// The skyline and leaf colours describe a garden setting, not a surveyed view.
function gardenHorizon(group){
  const width=1536,height=384,pixels=new Uint8Array(width*height*4);
  const tau=Math.PI*2;
  const hash=n=>{const v=Math.sin(n*74.658+2.41)*41369.7;return v-Math.floor(v);};
  function field(x,period,seed){
    const pos=x*period,i=Math.floor(pos),u=pos-i,t=u*u*(3-2*u);
    const a=hash(i%period+seed),b=hash((i+1)%period+seed);
    return a+(b-a)*t;
  }
  function noiseField(w,h,seed){
    const values=Float32Array.from({length:w*h},(_,i)=>hash(i+seed));
    return (u,v)=>{
      const x=u*w,y=v*h,ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy;
      const sample=(dx,dy)=>values[((iy+dy)%h+h)%h*w+((ix+dx)%w+w)%w];
      const a=sample(0,0)*(1-tx)+sample(1,0)*tx,b=sample(0,1)*(1-tx)+sample(1,1)*tx;
      return a*(1-ty)+b*ty;
    };
  }
  const foliage=noiseField(247,52,147),clusters=noiseField(84,21,16211);
  for(let col=0;col<width;col++){
    const x=col/width;
    const hill=5.0+5*field(x,5,1)+2*field(x,12,52);
    const forest=3.7+3.4*field(x,15,38)+4*field(x,70,12)+1.6*field(x,169,103);
    const grove=2.1+4.9*field(x,16,549)+3.3*field(x,48,77)+1.4*field(x,155,400)+.85*field(x,280,519);
    const lightPatch=field(x,48,9),leafPatch=field(x,124,322),nearPatch=field(x,30,49);
    const lawn=-.8+2*field(x,7,43),shrubs=1.6+field(x,19,201)+2.3*field(x,65,302);
    for(let row=0;row<height;row++){
      const y=-12+row*78/(height-1);
      const pixel=(row*width+col)*4;
      const sky=Math.min(1,Math.max(0,(y-4)/42)),sun=(Math.cos(x*tau-1.4)+1)*.5;
      const cloud=Math.max(0,field(x+y*.001,17,78)*.53+field(x-y*.0023,9,31)*.35+Math.sin(y*.47+x*66)*.09-.52)*(1-sky)*45;
      let red=197-102*sky+6*sun+cloud,green=221-56*sky+4*sun+cloud,blue=236-14*sky+7*sun+cloud;
      if(y<hill){red=152+7*lightPatch;green=178+7*lightPatch;blue=159+6*lightPatch;}
      if(y<forest){
        const lit=8*leafPatch+6*Math.sin(y*.51+x*118);
        red=98+22*lightPatch+lit;green=128+19*lightPatch+lit;blue=103+15*lightPatch+lit;
      }
      if(y<grove){
        const lit=7*leafPatch+24*(foliage(x,y/14)-.5)+21*(clusters(x,y/14)-.5);
        red=63+25*lightPatch+lit;green=98+29*lightPatch+lit;blue=68+16*lightPatch+lit;
      }
      if(y<shrubs){
        const d=Math.min(1,(shrubs-y)*.66),texture=Math.sin(11*y+col*.61)*1.8;
        red=80+33*nearPatch-9*d+texture;green=110+25*lightPatch-7*d+texture;blue=76+23*leafPatch-9*d+texture;
      }
      if(y<lawn){
        const shade=Math.cos(y*1.6+x*43)*4+Math.sin(y*.84+x*87)*3;
        red=119+15*leafPatch+shade;green=139+14*lightPatch+shade;blue=93+11*leafPatch+shade;
      }
      pixels[pixel]=red;pixels[pixel+1]=green;pixels[pixel+2]=blue;pixels[pixel+3]=255;
    }
  }
  const texture=new T.DataTexture(pixels,width,height);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
  const cylinder=new T.CylinderGeometry(56,56,78,40,1,true);
  const panorama=new T.Mesh(cylinder,new T.MeshBasicMaterial({map:texture,side:T.BackSide}));
  panorama.position.y=27;group.add(panorama);
}

function visitorLink(mesh,glass){
  const length=Math.hypot(entry[0]-outside[0],entry[2]-outside[2]);
  const at=displayFrame(entry,Math.atan2(outside[0]-entry[0],outside[2]-entry[2]));
  const half=1.40,h=2.85;
  slab(mesh,at,0,-.14,length/2,half*2,.13,length,'#aeafa7');
  slab(mesh,at,0,h,length/2,half*2,.15,length,'#d2d0c3');
  for(const [side,start,end] of [[-1,0,length],[1,0,length*.31],[1,length*.59,length]]){
    mesh.quad(at(side*half,0,start),at(side*half,0,end),at(side*half,h,end),at(side*half,h,start),side===1?'#d6d1c5':'#bac1b8');
  }
  // Glazed floral-model cases face a botanical mural in the east link.
  const cream=['#d9cc9e','#e3d7b4','#c7967b','#9ba976'];
  for(const v of [1.5,3.7,5.9]){
    slab(mesh,at,-1.20,.02,v,.37,.57,1.54,'#b9b9a9');
    slab(mesh,at,-1.32,.59,v,.035,1.57,1.53,'#5c6258');
    for(const y of [.58,2.15])slab(mesh,at,-1.21,y,v,.37,.065,1.57,'#c4c5b8');
    glass.quad(at(-1.015,.62,v-.76),at(-1.015,2.15,v-.76),at(-1.015,2.15,v+.76),at(-1.015,.62,v+.76),'#c4dadd');
    for(let j=0;j<5;j++){
      const stem=at(-1.23,.67,v-.48+j*.23),top=at(-1.20,1.18+.47*(j%3)/2,v-.46+j*.23);
      rod(mesh,stem,top,.013,.012,'#91a26f',4);
      for(let n=0;n<6;n++)leaf(mesh,top,j+n*1.05,.135,.064,.018,cream[j%4]);
    }
  }
  // Stylized botanical silhouettes evoke the documented mural's subject.
  for(const v of [.45,1.03,1.68,2.17,5.55,6.16,6.88,7.44,8.0]){
    const k=Math.floor(v*3),size=.78+(k%3)*.26,ink=['#71957c','#78aba0','#9f9370','#9aa179'][k%4];
    const tip=at(half-.008,1.34+size*.48,v);
    mesh.triangle(at(half-.008,.16,v-.028),at(half-.008,.16,v+.028),tip,ink);
    for(let j=0;j<6;j++){
      const y=.35+.19*j,side=j%2?1:-1,reach=.18+.12*(j%3);
      mesh.quad(at(half-.012,y,v),at(half-.012,y+.09,v+side*reach*.57),at(half-.012,y+.30,v+side*reach),at(half-.012,y+.21,v+side*.06),ink);
    }
  }
  const start=middle(entry,outside,.45),end=onCircle(pav,.60,pavilionWalk,2.1),reach=Math.hypot(start[0]-end[0],start[2]-end[2]);
  const side=displayFrame(start,Math.atan2(end[0]-start[0],end[2]-start[2]));
  slab(mesh,side,0,-.12,reach*.5,1.95,.11,reach,'#b2b1a6');
  slab(mesh,side,0,h-.03,reach*.5,1.95,.105,reach,'#c6c4b5');
  for(const x of [-.98,.98])mesh.quad(side(x,0,1.30),side(x,0,reach),side(x,h,reach),side(x,h,1.30),'#c0bdae');
}
function drawPavilion(mesh,glass){
  const spans=24;
  for(let i=0;i<spans;i++){
    const a=i*Math.PI*2/spans,b=(i+1)*Math.PI*2/spans;
    const ring=(v,r,y)=>onCircle(pav,v,r*pavilionRadius/3.35,y);
    mesh.triangle(pav,ring(a,1.54,2.115),ring(b,1.54,2.115),'#796751');
    mesh.quad(ring(a,1.54,2.104),ring(b,1.54,2.104),ring(b,3.35,2.104),ring(a,3.35,2.104),'#b0afa6');
    const opening=i>=1&&i<=3;
    if(!opening){
      const solid=i>=4&&i<=14,sill=solid?4.75:3.03;
      mesh.quad(ring(a,3.35,2.1),ring(b,3.35,2.1),ring(b,3.32,sill),ring(a,3.32,sill),'#bfc2c0');
      glass.quad(ring(a,3.32,sill),ring(b,3.32,sill),ring(b,2.72,6.55),ring(a,2.72,6.55),'#c1d9dc');
      if(i%2===0)rod(mesh,ring(a,3.32,sill),ring(a,2.72,6.55),.046,.046,'#959e99',4);
    }
    // The two leaf-like operable hatches open towards the central seam.
    const hatch=(v,r,y)=>ring(v,r,y+Math.sin(v)*.42*(i<spans/2?1:-1));
    const rimA=hatch(a,2.72,6.55),rimB=hatch(b,2.72,6.55);
    glass.triangle(rimA,rimB,[pav[0],6.72,pav[2]],'#c4dcde');
    rod(mesh,rimA,rimB,.052,.052,'#aab5b4',5);
    if(i===0||i===spans/2)rod(mesh,rimA,[pav[0],6.72,pav[2]],.080,.080,'#a2adaa',5);
    if(i>=7&&i<14){
      const N=6;
      for(let j=0;j<N;j++){
        const u=a+(b-a)*j/N,v=u+(b-a)*.78/N;
        mesh.quad(ring(u,2.72,2.56),ring(v,2.72,2.56),ring(v,3.25,2.56),ring(u,3.25,2.56),'#af8965');
        mesh.quad(ring(u,3.25,2.56),ring(v,3.25,2.56),ring(v,3.30,3.03),ring(u,3.30,3.03),'#b38f68');
      }
    }
  }
}

// The same walkable strips drive the mesh and collisions. The high route ends
// at its canopy overlook; the dry-biome switchback connects both elevations.
export function buildConservatory(group,rooms){
  group.userData.conservatoryTexture=conservatoryTexture();
  const mesh=makeMesh(group),glass=makeMesh(group,.13),paths=makePaths();
  let seed=1875;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  structure(mesh,glass);collections(mesh,glass,paths,random);visitorLink(mesh,glass);
  drawPavilion(mesh,glass);drawPaths(mesh,paths);camellia(mesh,random);collectionCards(group,mesh,paths);
  mesh.finish();vegetation(group,paths,random);gardenHorizon(group);glass.finish();
  const labels=[['Wet Biome',-.29,32.0],['Dry Biome',.45,32.0]];
  for(const [title,a,r] of labels){
    const [x,,z]=polar(a,r);plaque(group,title,x,3.3,z,1.12,a);
  }
  return conservatoryWalk(rooms,paths);
}

export function conservatoryWalk(rooms,paths=makePaths()){
  const wet=rooms.find(r=>r.id==='global-flora-wet'),dry=rooms.find(r=>r.id==='global-flora-dry'),tree=rooms.find(r=>r.id==='global-flora-camellia');
  const closest=(x,z)=>paths.reduce((best,line)=>{
    const sample=nearSegment(x,z,line);
    return sample.distance<best.distance?{...sample,width:line.width}:best;
  },{distance:Infinity,width:0,height:0});
  const mezzAngle=west+.067,mezzCenter=polar(mezzAngle,34.55);
  function mezzanine(x,z){
    const dx=x-mezzCenter[0],dz=z-mezzCenter[2];
    const u=dx*Math.cos(mezzAngle)-dz*Math.sin(mezzAngle),v=dx*Math.sin(mezzAngle)+dz*Math.cos(mezzAngle);
    if(Math.abs(u)>2.00||Math.abs(v)>3.32)return null;
    const bench=u< -1.28&&(Math.abs(v-2.45)<.87||Math.abs(v+2.42)<.87||Math.abs(v)<.78);
    const table=Math.abs(u-.84)<.47&&Math.abs(v-1.42)<.8;
    return {blocked:bench||table};
  }
  function spawn(id){
    let p,look;
    if(id===tree.id){p=onCircle(pav,.67,2.97,2.1);look=pav;}
    else if(id===dry.id){p=polar(.57,32.5,2.1);look=polar(.33,37.4);}
    else {p=polar(.035,32.5,2.1);look=polar(-.24,35.95);}
    return {x:p[0],z:p[2],yaw:Math.atan2(p[0]-look[0],p[2]-look[2]),pitch:id===tree.id?.105:-.055};
  }
  return {
    contains(x,z){
      const platform=mezzanine(x,z);if(platform)return !platform.blocked;
      const n=closest(x,z);return n.distance<=Math.max(.45,n.width/2-.15);
    },
    heightAt(x,z){return mezzanine(x,z)?2.1:closest(x,z).height;},
    roomAt(x,z){if(Math.hypot(x-pav[0],z-pav[2])<3.65)return tree;return Math.atan2(x,z+35)>divide?dry:wet;},
    isExit(x,z){return Math.hypot(x-outside[0],z-outside[2])<.40;},
    spawn
  };
}
