import * as T from './vendor/three.module.min.js';
import {doorHalf} from './indoor-architecture.js';

// Tishman Commons (105), after the architects' published ground plan, section
// and Timothy Hursley’s photograph in Architectural Record, July 2006, pp. 112–15.
// Larry Speck's additional views show the soffit, doors and tall slot from
// the opposite side. All textures and architecture here are original.
// https://msmearch.com/wp-content/uploads/2006/07/2006-July-Architectural-Record.pdf#page=3
// https://larryspeck.com/photography/wellesley-college-wang-campus-center/

function generator(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
function texture(w,h,paint){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;paint(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}

function timberFloor(group,w,d){
  const grain=texture(512,256,(ctx,width,height)=>{
    const colors=['#b08b60','#b99a70','#b9976d','#b59870','#c2a276','#b59368','#bd9e75'];
    const random=generator(52342);ctx.fillStyle='#a78b68';ctx.fillRect(0,0,width,height);
    for(let row=0;row<30;row++){
      const y=row*height/30,dy=height/30,x0=-136*random();
      for(let x=x0;x<width;){
        const length=105+random()*55;ctx.fillStyle=colors[Math.floor(random()*colors.length)];ctx.fillRect(x+.7,y+.65,length-.8,dy-.7);
        ctx.lineWidth=.37;ctx.strokeStyle='rgba(107,78,48,.18)';
        for(let i=0;i<3;i++){const yy=y+1+random()*(dy-2);ctx.beginPath();ctx.moveTo(x+1,yy);ctx.bezierCurveTo(x+40,yy-.65,x+75,yy+1.2,x+length-2,yy);ctx.stroke();}x+=length;
      }
    }
  });
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(w/5.5,d/2.2);grain.anisotropy=4;
  const geometry=new T.PlaneGeometry(w,d,24,32),colors=[],pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)/w+.5,z=.5-pos.getY(i)/d;
    const shadow=Math.exp(-((x-.90)**2/.075+(z-.37)**2/.105));
    const windowLight=Math.exp(-((x-.09)**2/.035+(z-.48)**2/.20));
    colors.push(.92-.27*shadow,.92-.30*shadow+.024*windowLight,.89-.30*shadow+.10*windowLight);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const floor=new T.Mesh(geometry,new T.MeshLambertMaterial({map:grain,vertexColors:true}));
  floor.name='Tishman Commons · continuous wood event floor';floor.rotation.x=-Math.PI/2;group.add(floor);
}

function woodland(){
  // A continuous landscape across all the glass bays. The foreground gravel
  // and slope rising into deciduous woods appear in the published room views.
  return texture(1024,448,(g,w,h)=>{
    const random=generator(925),sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#ccdbe4');sky.addColorStop(.54,'#f0eee0');sky.addColorStop(1,'#d9d8c1');g.fillStyle=sky;g.fillRect(0,0,w,h);
    const ground=x=>h*(.60+.045*Math.sin(x*.006));
    for(let x=0;x<w;x+=2){
      const k=Math.round(9*Math.sin(x*.013)+8*Math.cos(x*.037));g.fillStyle=`rgb(${111+k},${121+k},${90+k})`;g.fillRect(x,ground(x),2,h-ground(x));
    }
    for(let i=0;i<190;i++){
      const x=random()*w,y=ground(x)-42+random()*59;g.fillStyle=['#849572','#9da181','#8c9771','#a7ac89'][i%4];
      g.beginPath();g.ellipse(x,y,12+random()*21,4+random()*13,0,0,2*Math.PI);g.fill();
    }
    for(let i=0;i<3;i++){
      const colors=[['#bdc7a8','#aeb99f','#c3c6a6'],['#9eaa86','#abb58b','#a4ae8a'],['#7d906c','#95a67a','#80966b']][i];
      for(let j=0;j<15;j++){
        const x=(j-.3+random()*.8)*w/14,y=62+random()*106+i*8,rad=34+random()*37;
        g.lineWidth=1.25+i*.87;g.strokeStyle=i===2?'#6f7366':'#919485';g.beginPath();g.moveTo(x+11,ground(x)+10+i*5);g.quadraticCurveTo(x-4,y+63,x,y-18);g.stroke();
        for(let k=0;k<8;k++){
          const ax=x+random()*49-24,ay=y+random()*68-34;g.lineWidth=.7+i*.3;g.beginPath();g.moveTo(x,y+75);g.quadraticCurveTo(x+(ax-x)*.68,y+45,ax,ay);g.stroke();
        }
        g.globalAlpha=.52;for(let k=0;k<12;k++){
          const a=random()*Math.PI*2,r=Math.sqrt(random())*rad*.76;g.fillStyle=colors[k%3];g.beginPath();g.ellipse(x+Math.cos(a)*r,y+Math.sin(a)*r*.8,5+random()*16,3+random()*11,0,0,Math.PI*2);g.fill();
        }g.globalAlpha=1;
        for(let k=0;k<130;k++){
          const a=random()*2*Math.PI,r=Math.sqrt(random())*rad;g.fillStyle=colors[k%3];g.beginPath();g.ellipse(x+Math.cos(a)*r,y+Math.sin(a)*r*.83,1.3+random()*6,.8+random()*3.1,0,0,Math.PI*2);g.fill();
        }
      }
    }
    for(let i=0;i<9;i++){
      const x=random()*w,base=ground(x)+random()*60,topX=x-18+random()*36;
      g.strokeStyle='#686f60';g.lineWidth=1.6+random()*3.2;g.beginPath();g.moveTo(x,base);g.bezierCurveTo(x+2,base*.7,topX-5,65,topX,15+random()*43);g.stroke();
      for(let k=0;k<4;k++){const y=77+k*33;g.lineWidth=.8+random();g.beginPath();g.moveTo(x,y+33);g.quadraticCurveTo(x+(k%2?13:-13),y,x+(k%2?35:-42),y-14);g.stroke();}
    }
    for(let i=0;i<33000;i++){
      const x=random()*w,y=random()*h;if(y<ground(x)-9)continue;
      const gravel=y>h*.86+6*Math.cos(x*.015),k=gravel?(1+(y-h*.8)/28):2.3;
      g.fillStyle=(gravel?['#a4a198','#b8b5a9','#8f9089','#c8c5b9']:['#738b61','#5e754f','#acaa7d','#938565','#9aaf78'])[i%(gravel?4:5)];g.fillRect(x,y,k*(1+random()),k*(.5+random()));
    }
  });
}

// A few irregular planes replace the orthogonal classroom shell. Double-sided
// faces allow the same cut section to be seen from underneath the overhang.
function foldedSurfaces(group){
  const pos=[],color=[];
  function quad(a,b,c,d,hex){const tint=new T.Color(hex);for(const point of [a,b,c,a,c,d]){pos.push(...point);color.push(tint.r,tint.g,tint.b);}}
  function finish(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));m.name='Tishman Commons · folded light scoop and suspended upper rooms';group.add(m);}
  return {quad,finish};
}

export function buildTishmanCommons(group,b,p,room){
  if(room.id!=='campus-center-tishman-commons')return null;
  const W=p.width/2,D=p.depth/2,H=p.height,white='#eeefed',chalk='#f7f8f5',cool='#dee4e5',steel='#42514f';
  const {quad,finish}=foldedSurfaces(group),glass=[],uv=[],solids=[];
  const timber='#a76444',near=6.95,far=-D;
  timberFloor(group,2*W,2*D);
  const scenery=woodland();
  function glassFace(a,b,c,d,u0=0,u1=1,v0=0,v1=1){
    for(const [pt,s,t] of [[a,u0,v0],[b,u1,v0],[c,u1,v1],[a,u0,v0],[c,u1,v1],[d,u0,v1]]){glass.push(...pt);uv.push(s,t);}
  }
  // The north curtain wall changes its direction. The deep crossbeam stays at
  // one elevation; the smaller transoms change height independently by bay.
  const line=[[ -W+.95,D],[-W+.16,D*.48],[-W+.36,-.15*D],[-W+1.45,-.82*D],[-W+2.03,far]];
  const wallXs=z=>{for(let i=1;i<line.length;i++){
    const [x1,z1]=line[i-1],[x2,z2]=line[i];if(z>=z2)return x1+(x2-x1)*(z-z1)/(z2-z1);
  }return line.at(-1)[0];};
  for(let i=1;i<line.length;i++){
    const [x1,z1]=line[i-1],[x2,z2]=line[i];const len=Math.hypot(x2-x1,z2-z1),yaw=-Math.atan2(z2-z1,x2-x1),cx=(x1+x2)/2,cz=(z1+z2)/2;
    const h0=i===1?near:7.8,h1=i===1?7.8:i===4?6.15:7.8;
    quad([x1,h0,z1],[x2,h1,z2],[x2-.04,H+.4,z2],[x1-.04,H+.4,z1],cool);
    glassFace([x1,0,z1],[x2,0,z2],[x2,h1,z2],[x1,h0,z1],(D-z1)/p.depth,(D-z2)/p.depth);
    const posts=Math.max(2,Math.round(len/1.58));
    for(let k=0;k<=posts;k++){
      const t=k/posts,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t,hh=h0+(h1-h0)*t;
      b.box(x+.044,hh/2,z,.077,hh,.10,steel,yaw);
      if(k<posts){
        const at=(k+.5)/posts,yy=4.58+(i%2)*.54+(k%2)*.47;
        b.box(x1+(x2-x1)*at+.048,yy,z1+(z2-z1)*at,len/posts,.046,.093,steel,yaw);
        if((k+i)%3!==0)b.box(x1+(x2-x1)*at+.048,2.06,z1+(z2-z1)*at,len/posts,.045,.086,steel,yaw);
      }
    }
    b.box(cx+.076,3.65,cz,len+.03,.26,.16,'#5a6561',yaw);b.box(cx,.055,cz,len,.10,.12,steel,yaw);
    if(i===2||i===4){b.box(x1+.02,3.95,z1,.45,7.9,.38,white,yaw);}
  }
  // White lower walls meet the floor only at the piers beneath the scoop.
  const rearGlassY=3.06;
  glassFace([line.at(-1)[0],0,far],[W,0,far],[W,rearGlassY,far],[line.at(-1)[0],rearGlassY,far],.14,.85,.05,.55);
  for(const [cx,ww] of [[-W+2.68,1.3],[-2.5,1.27],[1.68,1.3],[5.12,.58]])b.box(cx,rearGlassY/2,far+.08,ww,rearGlassY,.23,white);
  for(const x of [-W+2.02,-4.26,-.77,3.35,W-.17])b.box(x,1.54,far+.075,.051,3.08,.087,steel);
  // A deep faceted drywall face descends beside a narrow strip of glazing.
  // Through the slot one sees the higher exterior roof and the open sky.
  const l=-W+1.72,lo=[l,2.86,far+1.32],ro=[.88,2.86,far+1.14],lt=[l+.45,H,far-.12],rt=[-.50,H-.48,far+.06];
  quad(lo,ro,rt,lt,'#e2e6e6');quad([l,2.86,far-.03],[.88,2.86,far-.03],ro,lo,'#d6dbd7');
  quad(lo,lt,[l+.04,H,far-1.30],[l-.32,2.86,far-.06],cool);
  const upperLeft=[2.18,H,far+.32],lowerLeft=[2.07,3.0,far+.63];
  glassFace([.70,2.84,far],[2.23,2.84,far],[2.62,H,far],[-.66,H,far],.60,.77,.12,2.35);
  quad([-.39,11.35,far+.025],[2.34,11.98,far+.025],[2.34,13.85,far+.025],[-.39,13.25,far+.025],'#a99b91');
  for(const y of [4.5,7.6,10.7,13.8])b.box(1.05,y,far+.04,2.43,.09,.12,steel);
  quad(lowerLeft,[W,3.0,far+.24],[W,H,far-.18],upperLeft,white);
  // The meeting-room volume overhangs the open floor on the opposite side.
  const a=[2.58,3.12,far+1.56],c=[3.53,3.12,D*.25],r=[W,3.12,D*.05],s=[W,3.12,far+1.14];
  const A=[2.33,8.48,far+1.46],C=[3.38,7.64,D*.25],R=[W,8.22,D*.04];
  quad(a,c,C,A,'#ecebe6');quad(c,r,R,C,white);quad(s,r,c,a,'#d1c7af');
  quad(A,C,R,[W,8.82,far+1.12],chalk);
  for(let j=0;j<3;j++)b.box(4.6+j*1.35,3.10,far*.39,.043,.029,2.45,'#645f51');
  for(const x of [4.45,5.5,6.52])b.box(x,3.095,.32,.10,.018,.10,'#ebe6cb');
  // The visible upper blades and the sloping cover make a four-story shaft
  // above the double-height room. Daylight enters the slit at its crown.
  quad(lt,rt,[1.20,H+.12,far+6.85],[l+.9,H+.34,far+6.70],white);
  // A continuous low ceiling steps around the high well. Its notched edge
  // appears above the camera in the opposite-angle view taken by Larry Speck.
  const lip=[[ -W,1.85],[-3.1,1.52],[-2.92,2.11],[-1.64,1.89],[-1.48,1.34],[3.22,.24],[3.45,1.09],[W,-.12]];
  for(let i=1;i<lip.length;i++){
    const [x0,z0]=lip[i-1],[x1,z1]=lip[i],y0=near-.03*x0,y1=near-.03*x1;
    quad([x0,y0,z0],[x1,y1,z1],[x1,near,D],[x0,near,D],'#e6e7e6');
    quad([x0,y0,z0],[x1,y1,z1],[x1,y1+.15,z1],[x0,y0+.15,z0],cool);
  }
  quad([W,near,1.2],[W,near,far],[W,H+.4,far],[W,H+.4,D],white);
  quad([l-.21,near,far+2.4],[l-.21,near,1.85],[l+.90,H+.34,1.9],[l+.90,H+.34,far+6.7],cool);
  const skyMat=new T.MeshBasicMaterial({color:'#e6edf4',side:T.DoubleSide}),sky=new T.Mesh(new T.PlaneGeometry(p.width,p.depth),skyMat);
  sky.rotation.x=Math.PI/2;sky.position.y=H+.68;sky.name='Tishman Commons · daylight at the crown';group.add(sky);
  // Warm recessed doors and slender air slots are visible under the overhang.
  b.box(W,near/2,0,.13,near,p.depth,white);
  b.box(W-.10,1.52,far*.44,.09,3.04,D*1.03,'#967c65');
  for(let j=0;j<3;j++){
    const z=far+2.37+1.62*j;
    b.box(W-.16,1.23,z,.07,2.46,1.53,'#886a54');b.box(W-.201,1.21,z,.025,2.4,1.45,timber);
    b.box(W-.228,1.05,z+.47,.04,.18,.028,'#b2b3a8');b.box(W-.18,2.74,z,.055,.11,.96,'#545b58');
  }
  for(const side of [-1,1]){
    const ww=W-doorHalf;b.box(side*(doorHalf+ww/2),near/2,D,ww,near,.12,white);
    b.box(side*(doorHalf+.035),1.24,D-.05,.068,2.48,.12,'#858b88');
  }
  b.box(0,(near+2.45)/2,D,doorHalf*2,near-2.45,.12,white);b.box(0,2.47,D-.05,1.54,.065,.12,'#858b88');
  finish();
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(glass,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const outlook=new T.Mesh(g,new T.MeshBasicMaterial({map:scenery,side:T.DoubleSide}));outlook.name='Tishman Commons · north glazing';group.add(outlook);
  const daylight=new T.PointLight('#e2eeff',1.45,p.depth,0);daylight.position.set(-3,7.5,-3);group.add(daylight);
  return {solids,contains:(x,z)=>x>wallXs(z)+.22};
}
