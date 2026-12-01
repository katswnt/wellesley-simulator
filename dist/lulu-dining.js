// Original seating study from the supplied winter view. The College identifies
// the dining room at https://www.wellesley.edu/life-at-wellesley/campus-dining.
import * as T from './vendor/three.module.min.js';
import {doorHalf} from './indoor-architecture.js';
import {seeded} from './landscape-kit.js';

function painted(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}

// A continuous original winter drawing. A single low bough crosses several
// panes, with narrower limbs and snow picked out on their upper edges.
function winterView(){
  return painted(1280,480,(c,w,h)=>{
    const rand=seeded(12487),sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#dddfe4');sky.addColorStop(.54,'#e6e4de');sky.addColorStop(1,'#bdbdb4');
    c.fillStyle=sky;c.fillRect(0,0,w,h);c.lineCap='round';c.lineJoin='round';
    // Uneven belts of wooded hillside sit behind the bare near branches.
    // The pale sky breaks through high in the centre of the glazing.
    for(let i=0;i<8500;i++){
      const x=rand()*w,edge=.15+.25*Math.sin(Math.PI*x/w)+.09*Math.sin(13*x/w);
      const y=(edge+rand()*(1.12-edge))*h,depth=y/h;
      const swatch=['#a5aaa5','#bfc2bc','#878d85','#cfd2ce','#b5b9b0'];
      c.globalAlpha=.15+depth*.25;c.fillStyle=swatch[i%5];c.beginPath();
      c.ellipse(x,y,2+rand()*8,1+rand()*5,rand()*2,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1;
    const limb=(x,y,angle,length,radius,levels,ink,snow)=>{
      const a=angle+(rand()-.5)*.30,dx=Math.cos(a)*length,dy=Math.sin(a)*length;
      const out=[x+dx,y+dy],bend=(rand()-.5)*.28;
      const mid=[x+dx*.49-dy*bend,y+dy*.49+dx*bend];
      const at=t=>[(1-t)**2*x+2*t*(1-t)*mid[0]+t*t*out[0],(1-t)**2*y+2*t*(1-t)*mid[1]+t*t*out[1]];
      c.strokeStyle=ink;c.lineWidth=Math.max(.62,radius);c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(...mid,...out);c.stroke();
      if(radius>5){
        for(let k=0;k<length*.40;k++){
          const center=at(rand()),offset=(rand()-.5)*radius*.79;
          c.globalAlpha=.35;c.fillStyle=k%3?'#888479':'#403e38';
          c.fillRect(center[0]-offset*Math.sin(a),center[1]+offset*Math.cos(a),.6+rand()*2,.6+rand()*1.4);
        }
        c.globalAlpha=1;
      }
      if(radius>2.2&&Math.abs(Math.cos(a))>.20){
        const lo=.06+rand()*.22,hi=.76+.20*rand(),u=at(lo),v=at((lo+hi)/2),w=at(hi);
        c.lineWidth=radius*(.25+.24*rand());c.strokeStyle=snow;c.beginPath();c.moveTo(u[0],u[1]-radius*.29);
        c.quadraticCurveTo(v[0],v[1]-radius*.32,w[0],w[1]-radius*.29);c.stroke();
      }
      if(levels>0){
        limb(...out,a+(rand()-.46)*.74,length*(.68+rand()*.15),radius*.58,levels-1,ink,snow);
        const start=at(.45+.45*rand()),side=rand()>.48?1:-1;
        limb(...start,a+side*(.38+rand()*.73),length*(.55+rand()*.26),radius*.48,levels-1,ink,snow);
      }
    };
    // Fine wood fills the snow-covered crowns at a distance. Leave gaps
    // between these crowns instead of covering all the sky with white noise.
    for(let i=0;i<122;i++){
      limb(rand()*w,h*(.3+rand()*.9),-1.58+(rand()-.50)*2.8,31+rand()*52,1.3+rand()*1.8,6,
        i%3?'#b4b8b7':'#969c98','#e5e7e5');
    }
    for(let i=0;i<95;i++){
      const far=i<54,x=rand()*w,base=h*(.90+rand()*.25);
      limb(x,base,-1.57+(rand()-.50)*.66,65+rand()*80,3+rand()*6,5,
        far?'#a6aaa7':'#7e8380',far?'#e5e7e6':'#d1d3d1');
    }
    // Visible woods behind the low crossing limb. The winter sky stays open
    // among the branches and behind the tops of the tall glazed bays.
    for(const [x,angle,len] of [[40,-1.79,142],[210,-1.71,170],[861,-1.27,166],[1170,-1.67,159]]){
      limb(x,h+19,angle,len,17,8,'#61615c','#e4e5e3');
    }
    // Draw each mature limb as a tapered, irregular silhouette. Its upper
    // edge carries patches of snow while its lower edge remains dark bark.
    function stem(knots,width){
      const curve=new T.SplineCurve(knots.map(([x,y])=>new T.Vector2(x,y)));
      const samples=curve.getPoints(knots.length*9),sides=[[],[]];
      for(let i=0;i<samples.length;i++){
        const p=samples[i],t=i/(samples.length-1),dir=curve.getTangent(t),r=width*(1-.83*t)*(.92+.12*rand());
        const n=new T.Vector2(-dir.y,dir.x);
        for(let side=0;side<2;side++){
          const v=p.clone().addScaledVector(n,(side?1:-1)*r);sides[side].push(v);
        }
      }
      const fill=(pts,color)=>{
        c.fillStyle=color;c.beginPath();c.moveTo(pts[0].x,pts[0].y);
        for(const q of pts.slice(1))c.lineTo(q.x,q.y);
        c.closePath();c.fill();
      };
      fill([...sides[0],...sides[1].slice().reverse()],'#494944');
      for(let i=0;i<samples.length-1;i++){
        const a=sides[0][i],b=sides[1][i],t=i/(samples.length-1),r=width*(1-.83*t);
        for(let j=0;j<9;j++){
          const u=rand(),x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u;
          c.fillStyle=j%3?'#595751':'#747067';c.fillRect(x,y,.8+rand()*.9,1.1+rand()*1.1);
        }
        if(i===0 || Math.abs(a.y-b.y)<r*.64 || rand()<.10)continue;
        const edge=a.y<b.y?0:1,top=sides[edge],lo=top[i],hi=top[i+1];
        const f1=.28+rand()*.40,f2=.35+rand()*.33;
        fill([lo,hi,hi.clone().lerp(samples[i+1],f2),lo.clone().lerp(samples[i],f1)],i%5?'#e7e5dd':'#cfcec6');
      }
      const last=knots.at(-1),prior=knots.at(-2),angle=Math.atan2(last[1]-prior[1],last[0]-prior[0]);
      limb(...last,angle,36+width*1.55,width*.31,7,'#5f5c55','#e5e3dc');
    }
    const branches=[
      [[[544,355],[505,328],[449,308],[398,316],[344,319],[293,297],[247,286],[202,292],[145,270],[96,256]],13],
      [[[593,260],[622,235],[685,220],[732,203],[772,173],[810,171],[866,151],[917,111],[973,75]],14],
      [[[577,311],[550,268],[531,241],[504,225],[466,207],[434,173],[418,142],[389,125]],9],
      [[[629,184],[607,146],[585,112],[584,77],[554,42],[550,10]],9],
      [[[671,128],[706,110],[743,94],[778,75],[809,60],[830,31]],6],
      [[[309,302],[295,270],[282,248],[250,224],[248,198]],5],
      [[[793,171],[811,143],[815,109],[834,79]],5],
      [[[455,308],[425,276],[396,254],[351,237]],6],
      [[[559,506],[549,442],[543,383],[553,337],[578,306],[584,269],[603,238],[623,198],[630,165],[660,141],[671,114],[696,85],[729,70],[754,26],[777,0]],21]
    ];
    for(const [points,width] of branches)stem(points,width);
  });
}

function furnitureMesh(group){
  const pos=[],col=[],uv=[];
  const face=(a,b,c,d,tint,tex=[[0,0],[.004,0],[.004,.004],[0,.004]])=>{
    const tone=new T.Color(tint);
    for(const k of [0,1,2,0,2,3]){pos.push(...[a,b,c,d][k]);col.push(tone.r,tone.g,tone.b);uv.push(...tex[k]);}
  };
  const finish=(name,map)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    const mesh=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,map,side:T.DoubleSide,shininess:32,specular:'#342b24'}));
    mesh.name=name;group.add(mesh);
  };
  return {face,finish};
}

function surfaces(){
  // Table grain includes a broad, cool window reflection visible on both
  // renderers. A white margin keeps the chair and metal vertex colors intact.
  return painted(256,256,(c,w,h)=>{
    c.fillStyle='#fff';c.fillRect(0,0,w,h);
    const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#321f1c');g.addColorStop(.18,'#523529');
    g.addColorStop(.34,'#634637');g.addColorStop(.49,'#a78b83');g.addColorStop(.55,'#d8c8c2');
    g.addColorStop(.62,'#957e77');g.addColorStop(.74,'#5c3e35');g.addColorStop(1,'#38221d');
    c.fillStyle=g;c.fillRect(6,6,w-6,h-6);const rand=seeded(469);
    for(let i=0;i<325;i++){const y=7+rand()*h;c.lineWidth=.3+rand()*.8;c.strokeStyle=i%3?'rgba(61,33,26,.13)':'rgba(224,191,163,.12)';
      c.beginPath();c.moveTo(6,y);c.bezierCurveTo(84,y+5,174,y-6,w,y+1);c.stroke();}
    c.fillStyle='#fff';c.fillRect(0,h-4,4,4);
  });
}

function floorSurface(group,w,d){
  const wood=painted(768,512,(c,width,height)=>{
    const random=seeded(578);c.fillStyle='#93704f';c.fillRect(0,0,width,height);
    for(let y=0;y<height;y+=6){
      for(let x=-71*random();x<width;){
        const l=49+random()*67,s=Math.floor(random()*17);
        c.fillStyle='rgb('+(184+s)+','+(148+s)+','+(108+s)+')';c.fillRect(x+.35,y+.30,l-.34,5.70);
        c.strokeStyle='rgba(102,74,50,.15)';c.lineWidth=.42;
        for(let i=0;i<2;i++){const v=y+1+random()*4;c.beginPath();c.moveTo(x,v);c.bezierCurveTo(x+25,v+1,x+45,v-.6,x+l,v);c.stroke();}
        x+=l;
      }
    }
    const shade=c.createLinearGradient(width*.7,0,width*.3,height);
    shade.addColorStop(0,'rgba(64,59,53,.02)');shade.addColorStop(.46,'rgba(48,37,34,.29)');shade.addColorStop(1,'rgba(30,24,23,.77)');
    c.fillStyle=shade;c.fillRect(0,0,width,height);
    for(const x of [.22,.47,.73,.91]){
      c.save();c.translate(width*x,height*.43);c.rotate(.21);c.scale(.20,1);
      const glow=c.createRadialGradient(0,0,0,0,0,170);glow.addColorStop(0,'rgba(245,237,219,.40)');glow.addColorStop(1,'rgba(220,218,204,0)');
      c.fillStyle=glow;c.fillRect(-170,-170,340,340);c.restore();
    }
    for(const [x,z,r] of tables){
      c.save();c.translate(width*(.5+x/w),height*(.5+z/d));c.scale(width/w*r*1.4,height/d*r*.98);
      const shade=c.createRadialGradient(0,0,0,0,0,1);shade.addColorStop(0,'rgba(49,40,34,.40)');shade.addColorStop(1,'rgba(49,40,34,0)');
      c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
    }
  });
  wood.anisotropy=4;
  const floor=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:wood}));
  floor.rotation.x=-Math.PI/2;floor.name='Lulu dining · maple-toned plank floor';group.add(floor);
}

const tables=[[.89,-.10,.86,.16],[-3.20,.80,.89,.50],[-2.38,-1.67,.81,.27],[2.73,-1.52,.76,.40],[5.33,.77,.82,.24]];

export function buildLuluDining(group,b,p,room){
  if(room.id!=='campus-center-dining-seating')return null;
  const W=p.width/2,D=p.depth/2,H=p.height,solids=[];
  floorSurface(group,p.width,p.depth);
  const wall='#c8ad88',frame='#302e2a';
  for(const side of [-1,1]){
    b.box(side*W,H/2,0,.10,H,2*D,wall);
    const span=W-doorHalf;b.box(side*(doorHalf+span/2),H/2,D,span,H,.1,'#d6c6b1');
    b.box(side*doorHalf,1.10,D,.08,2.20,.12,'#78614a');
  }
  b.box(0,(2.2+H)/2,D,doorHalf*2,H-2.2,.1,'#d6c6b1');
  b.box(0,H+.055,0,p.width,.11,p.depth,'#d8cfc1');
  for(const x of [-2.7,.1,3.2])for(const z of [-3.60,1.30]){
    b.round(x,H-.025,z,.19,.040,.19,'#a28b6c');b.round(x,H-.05,z,.142,.018,.142,'#fff0c9');
  }
  const view=new T.Mesh(new T.PlaneGeometry(p.width,H),new T.MeshBasicMaterial({map:winterView()}));
  view.position.set(0,H/2,-D+.004);view.name='Lulu dining · snow-lined canopy through the window wall';group.add(view);
  for(const h of [.060,H-.05,H*.704])b.box(0,h,-D+.081,p.width,h===H*.704?.081:.095,.14,frame);
  for(const x of [-6.32,-4.95,-3.88,-2.65,-1.55,.90,1.66,3.22,4.42,5.79]){
    b.box(x,H/2,-D+.070,.051,H,.115,frame);
  }
  for(const x of [-5.60,-4.54,-3.23,-2.11,1.32,2.48,3.85,5.09,6.04]){
    b.box(x,H*.35,-D+.067,.035,H*.70,.080,frame);
  }
  for(const x of [-W+.12,.10,W-.11])b.box(x,H/2,-D+.205,.27,H,.35,'#ae8c66');

  const {face,finish}=furnitureMesh(group);
  const metal=['#888882','#c1c0b9','#717572','#aaa9a2'];
  const solid=(x,z,w,d)=>solids.push([x-w/2,z-d/2,x+w/2,z+d/2]);
  function chair(x,z,angle){
    // One bent plywood shell, rolled over the seat front and scooped across
    // the back. The frame has two continuous runners resting on the floor.
    const s=Math.sin(angle),c=Math.cos(angle);
    const at=(u,h,v)=>[x+u*c+v*s,h,z-u*s+v*c];
    const profile=[[-.242,.435,.214],[-.194,.468,.232],[.075,.458,.217],
      [.174,.495,.193],[.206,.575,.187],[.230,.756,.215],[.242,.830,.199]];
    for(let j=0;j<profile.length-1;j++)for(let i=0;i<4;i++){
      const point=(k,n)=>{
        const [v,h,w]=profile[k],u=(n-2)/2;
        return at(u*w,h+(k<4?.031*u*u:.011*(1-u*u)),v-(k>=3?.058:0)*u*u);
      };
      face(point(j,i),point(j,i+1),point(j+1,i+1),point(j+1,i),j<3?'#30221f':'#4c3228');
    }
    function rail(u,y1,v1,y2,v2){
      const r=.0105;
      const len=Math.hypot(y2-y1,v2-v1),ay=(v2-v1)*r/len,av=-(y2-y1)*r/len;
      for(let j=0;j<4;j++){
        const ends=k=>{const t=k*Math.PI/2,du=r*Math.cos(t),q=Math.sin(t);
          return [at(u+du,y1+q*ay,v1+q*av),at(u+du,y2+q*ay,v2+q*av)];};
        const [q,f]=ends(j),[n,g]=ends(j+1);face(q,n,g,f,metal[j]);
      }
    }
    for(const u of [-.199,.199]){
      rail(u,.451,-.131,.021,-.258);rail(u,.021,-.258,.021,.255);rail(u,.021,.255,.465,.115);
    }
    const width=.49*Math.abs(c)+.51*Math.abs(s),depth=.49*Math.abs(s)+.51*Math.abs(c);
    solid(x,z,width,depth);
  }
  function table(x,z,r,square,chairs,turn){
    const border=square?4:36,offset=square?Math.PI/4:0,rad=square?r*Math.SQRT2:r;
    const pt=(i,y,rr)=>[x+rr*Math.cos(offset+i*2*Math.PI/border),y,z+rr*Math.sin(offset+i*2*Math.PI/border)];
    const grain=q=>[.05+.9*(.5+(q[0]-x)/(r*2.05)),.045+.9*(.5+(q[2]-z)/(r*2.05))];
    for(let i=0;i<border;i++){
      const a=pt(i,.765,rad),v=pt(i+1,.765,rad),center=[x,.765,z];
      face(center,v,a,center,'#fff',[grain(center),grain(v),grain(a),grain(center)]);
      face(a,v,pt(i+1,.725,rad),pt(i,.725,rad),'#33221c');
    }
    for(const [y,h,w,col] of [[.032,.051,.46,'#796f67'],[.388,.66,.137,'#79776f'],[.708,.055,.31,'#65655f']]){
      b.round(x,y,z,w,h,w,col);
    }
    b.box(x,.851,z,.175,.171,.145,'#423b31');
    for(const sign of [-1,1]){
      b.box(x,.850,z+sign*.074,.140,.130,.009,'#999185');
      b.box(x,.862,z+sign*.081,.100,.097,.007,'#49463d');
      b.box(x,.842,z+sign*.085,.092,.045,.006,'#c7c1ac');
    }
    b.box(x,.945,z,.168,.018,.138,'#80776c');
    b.box(x,.957,z,.124,.034,.065,'#d5c6ac',.09,-.17);
    solid(x,z,2*r,2*r);
    for(let k=0;k<chairs;k++){
      const a=turn+k*2*Math.PI/chairs,rr=r+(square?.32:.245);
      chair(x+Math.sin(a)*rr,z+Math.cos(a)*rr,a);
    }
  }
  for(const [x,z,r,angle] of tables){
    table(x,z,r,false,5,angle);
  }
  for(const x of [-5.20,-2.74,-.39,2.02,4.78])table(x,-3.64,.45,true,2,Math.PI/2);
  finish('Lulu dining · walnut tables, curved shells and sled runners',surfaces());
  return {solids};
}
