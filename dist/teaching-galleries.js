import * as T from './vendor/three.module.min.js';
import {doorHalf} from './indoor-architecture.js';

// Room proportions and display arrangements are illustrative. The architectural
// details follow Wellesley's visitor description and Art Department photographs.
// https://www.wellesley.edu/davismuseum/about/building
// https://rafaelmoneo.com/en/projects/davis-museum-wellesley-college-2/
// https://sites.google.com/wellesley.edu/art-dept-exhibitions/exhibitions/a-question-of-imagination-and-taste/a-question-of-imagination-and-taste-exhibition-photography

const jewettId='jewett-arts-center-art-gallery', davisId='davis-museum-upper-gallery';

function paintedMap(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

function floorFinish(wood){
  const map=paintedMap(512,256,(g,w,h)=>{
    let seed=391;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    g.fillStyle=wood?'#a98259':'#b4aea2';g.fillRect(0,0,w,h);
    if(wood){
      const shades=['#b89266','#c29c70','#bc956a','#c8a67e','#bd966a','#c49c6b'];
      for(let j=0;j<16;j++)for(let k=-1;k<4;k++){
        const height=h/16,x=k*w/4+((j*47)%128),y=j*height;
        g.fillStyle=shades[Math.floor(random()*shades.length)];g.fillRect(x+.55,y+.6,w/4-.6,height-.55);
        for(let line=0;line<3;line++){
          const v=y+random()*height;
          g.strokeStyle='rgba(103,65,31,.10)';g.lineWidth=.5;g.beginPath();g.moveTo(x+4,v);
          g.bezierCurveTo(x+36,v+2.2,x+71,v-2,x+124,v+.6);g.stroke();
        }
      }
    }else{
      for(let i=0;i<4500;i++){
        g.fillStyle=i%2?'rgba(255,252,237,.13)':'rgba(59,59,57,.11)';
        g.fillRect(random()*w,random()*h,.8+random()*1.6,.7+random()*1.1);
      }
      g.strokeStyle='#9e9b92';g.lineWidth=1.1;g.strokeRect(.5,.5,w-1,h-1);
    }
  });
  map.wrapS=T.RepeatWrapping;map.wrapT=T.RepeatWrapping;return map;
}

// UVs stay in one room coordinate system across the pieces around the stair
// opening, so the concrete joints continue around the balcony.
function floors(group,rects,wood){
  const map=floorFinish(wood),pos=[],uv=[],size=wood?4.6:3.8;
  for(const [l,t,r,b] of rects)for(const [x,z] of [[l,t],[l,b],[r,b],[l,t],[r,b],[r,t]]){
    pos.push(x,.006,z);uv.push(x/size,z/(size*.5));
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
  const mesh=new T.Mesh(geom,new T.MeshLambertMaterial({map}));mesh.name=wood?'Jewett · hardwood floor':'Davis · concrete gallery floor';group.add(mesh);
}

// Original architectural studies and abstract prints. They describe the scale
// of an installation without placing reproductions of collection objects in it.
function displaySheets(group,works,architectural){
  const cols=4,rows=2,tw=256,th=200,pad=9;
  const map=paintedMap(cols*tw,rows*th,(ctx)=>{
    const palettes=[['#b66d4a','#dfbd89','#466977'],['#6b8897','#c5a15b','#314b58'],
      ['#6e705a','#c47951','#e3cc94'],['#3d5d65','#b5776c','#ab985d']];
    for(let n=0;n<cols*rows;n++){
      ctx.save();ctx.translate((n%cols)*tw,Math.floor(n/cols)*th);
      const blueprint=n===1||n===5;
      ctx.fillStyle=architectural?(blueprint?'#4c7182':'#e9dfc9'):'#e4dac5';ctx.fillRect(0,0,tw,th);
      if(architectural){
        const dark=blueprint?'#e4e9d9':'#515247',pale=blueprint?'#adbfba':'#a89d89';
        ctx.lineWidth=1;ctx.strokeStyle=pale;
        for(let k=0;k<4;k++){
          const v=24+k*(37+n%2*3);ctx.beginPath();ctx.moveTo(12,v);ctx.lineTo(241,v);ctx.stroke();
        }
        ctx.strokeStyle=dark;ctx.lineWidth=1.7;
        const start=23+(n*5)%19,base=139-(n%3)*6,bays=5+n%3,step=177/bays,top=59+(n%2)*15;
        if(n%3===0){
          // A measured elevation study with mullions and a low colonnade.
          ctx.strokeRect(start,top,step*bays,base-top);
          for(let k=0;k<bays;k++){
            const x=start+k*step;ctx.strokeRect(x+2,top+5,step-4,(base-top)*.48);
            for(let r=0;r<3;r++){const x2=x+step*r/3;ctx.beginPath();ctx.moveTo(x2,base-2);ctx.lineTo(x2,base-16);ctx.stroke();}
          }
          ctx.lineWidth=1;ctx.strokeRect(start-7,base+1,step*bays+15,3);
        }else if(n%3===1){
          // Nested volumes in axonometric projection.
          const line=(pts)=>{ctx.beginPath();pts.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();};
          for(let k=0;k<4;k++){
            const x=28+k*27,y=115-k*12;
            line([[x,y],[x+51,y+20],[x+106,y-7],[x+56,y-28],[x,y],[x,y-22],[x+56,y-50],[x+106,y-29],[x+106,y-7]]);
            line([[x,y-22],[x+51,y-2],[x+106,y-29]]);line([[x+51,y-2],[x+51,y+20]]);
          }
        }else{
          // A study of the building in section with an open court.
          ctx.fillStyle=dark;
          for(let k=0;k<5;k++){
            const x=27+k*37,y=70+Math.abs(2-k)*12;
            ctx.fillRect(x,y,32,4);ctx.fillRect(x+3,y+4,3,133-y);ctx.fillRect(x+28,y+4,3,133-y);
            for(let j=0;j<4;j++)ctx.fillRect(x+4+j*5,y-9-j*2,5,2);
          }
          ctx.fillRect(18,135,219,2);ctx.lineWidth=.65;
          for(let k=0;k<27;k++){ctx.beginPath();ctx.moveTo(28+k*7,139);ctx.lineTo(21+k*7,147);ctx.stroke();}
        }
        ctx.strokeStyle=pale;ctx.strokeRect(15,17,tw-30,th-43);
        ctx.fillStyle=dark;ctx.fillRect(20,th-17,26,2);ctx.fillRect(20,th-12,51,1);
      }else{
        const [ink,mid,accent]=palettes[n%palettes.length];
        ctx.fillStyle=ink;ctx.fillRect(9,9,tw-18,th-18);
        ctx.fillStyle=mid;
        if(n%4===0){
          ctx.beginPath();ctx.moveTo(0,th);ctx.lineTo(51,77);ctx.lineTo(215,27);ctx.lineTo(tw,116);ctx.lineTo(tw,th);ctx.fill();
          ctx.fillStyle=accent;ctx.fillRect(94,38,31,126);
        }else if(n%4===1){
          for(let j=0;j<7;j++){ctx.beginPath();ctx.ellipse(34+32*j,110-8*j,27,64,-.45+j*.12,0,Math.PI*2);ctx.fill();ctx.fillStyle=j%2?mid:accent;}
        }else if(n%4===2){
          for(let j=0;j<5;j++){ctx.fillStyle=j%2?accent:mid;ctx.fillRect(17+j*47,24+(j%3)*16,39,147-(j%3)*17);}
          ctx.fillStyle='#c7b994';ctx.fillRect(9,101,tw-18,9);
        }else{
          for(let j=0;j<10;j++){
            ctx.fillStyle=j%2?accent:mid;ctx.beginPath();ctx.moveTo(14,185-j*10);ctx.bezierCurveTo(101,157-j*16,180,72+j*7,244,74-j*6);
            ctx.lineTo(244,86-j*6);ctx.bezierCurveTo(151,109+j*5,88,142-j*16,14,192-j*10);ctx.fill();
          }
        }
      }
      ctx.restore();
    }
  });
  const positions=[],uv=[];
  for(const {x,y,z,w,h,yaw,i} of works){
    const c=Math.cos(yaw),s=Math.sin(yaw),col=i%cols,row=Math.floor(i/cols)%rows;
    for(const [a,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      positions.push(x+(a-.5)*w*c,y+(v-.5)*h,z-(a-.5)*w*s);
      uv.push((col+(pad+a*(tw-2*pad))/tw)/cols,1-(row+(pad+(1-v)*(th-2*pad))/th)/rows);
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map}));mesh.name='Original interpretive gallery displays';group.add(mesh);
}

// Backlit glazing has its own luminance, including in the Canvas renderer.
function daylight(group,panes){
  const map=paintedMap(256,128,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#bee0ed');grad.addColorStop(.5,'#e4f0ef');grad.addColorStop(1,'#f3f4ea');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
  });
  const positions=[],uv=[];
  for(const [x,y,z,w,h,yaw] of panes)for(const [a,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    positions.push(x+(a-.5)*w*Math.cos(yaw),y+(v-.5)*h,z-(a-.5)*w*Math.sin(yaw));uv.push(a,v);
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({map,side:T.DoubleSide}));mesh.name='Gallery daylight glazing';group.add(mesh);
}
function daylightFill(group,x,y,z,intensity,radius){
  const light=new T.PointLight('#e8f1fa',intensity,radius,0);
  light.position.set(x,y,z);group.add(light);
}

function galleryWalls(b,p,wall,skirting){
  const W=p.width/2,D=p.depth/2,h=p.height,entry=2.28;
  b.box(0,h/2,-D,p.width,h,.10,wall);
  b.box(0,.054,-D+.066,p.width,.108,.043,skirting);
  for(const side of [-1,1]){
    b.box(side*W,h/2,0,.10,h,p.depth,wall);
    b.box(side*(W-.064),.054,0,.039,.108,p.depth,skirting);
    const w=W-doorHalf;
    b.box(side*(doorHalf+w/2),h/2,D,w,h,.10,wall);
    b.box(side*(doorHalf+w/2),.054,D-.066,w,.108,.043,skirting);
    b.box(side*(doorHalf+.044),entry/2,D,.08,entry,.16,'#9a9286');
  }
  b.box(0,(h+entry)/2,D,doorHalf*2,h-entry,.10,wall);
  b.box(0,entry,.002+D,doorHalf*2+.15,.09,.16,'#9a9286');
}

function framed(b,works,x,z,yaw,w,h,design,withMat){
  const dx=Math.sin(yaw),dz=Math.cos(yaw),y=1.61;
  b.box(x,y,z,w,h,.050,withMat?'#655e52':'#79664e',yaw);
  const margin=withMat?.075:.021;
  if(withMat)b.box(x+dx*.03,y,z+dz*.03,w-.021,h-.021,.012,'#f4f0e6',yaw);
  works.push({x:x+dx*.041,y,z:z+dz*.041,w:w-margin*2,h:h-margin*2,yaw,i:design});
  const along=w/2+.095;
  b.box(x+Math.cos(yaw)*along+dx*.008,y-h*.43,z-Math.sin(yaw)*along+dz*.008,.115,.071,.014,'#d1cbba',yaw);
}

function galleryLights(b,p,x,offset,angle){
  const D=p.depth/2,h=p.height;
  b.box(x,h-.15,0,.055,.072,p.depth-.92,'#918b7c');
  for(let k=0;k<5;k++){
    const z=-D+.95+(p.depth-1.9)*k/4;
    b.box(x,h-.235,z,.027,.13,.037,'#b4b1a3');
    b.round(x+offset*.05,h-.33,z,.14,.20,.14,'#d4d1c4',0,0,angle);
    b.round(x+offset*.08,h-.41,z,.112,.032,.112,'#fff5cf',0,0,angle);
  }
}

function jewett(group,b,p){
  const W=p.width/2,D=p.depth/2,h=p.height,works=[],solids=[];
  galleryWalls(b,p,'#fafafa','#49463e');floors(group,[[-W,-D,W,D]],true);
  b.box(0,h+.041,0,p.width,.082,p.depth,'#f3f3ed');
  // Frosted transoms, dark skirting, picture groups and the natural boards
  // can all be seen together in the Art Department's installation photographs.
  const transoms=[];
  for(let i=0;i<5;i++){
    const span=(p.depth-1.0)/5,z=-D+.5+(i+.5)*span;
    b.box(-W+.07,h-.47,z,.025,.69,span-.06,'#c8dce0');
    b.box(-W+.095,h-.82,z,.052,.048,span,'#dcded6');
    transoms.push([-W+.09,h-.47,z,span-.10,.65,Math.PI/2]);
  }
  daylight(group,transoms);daylightFill(group,-W*.44,h*.67,-D*.22,2.05,11);
  galleryLights(b,p,-W+.76,-1,-.38);galleryLights(b,p,W-.76,1,.38);
  for(let i=0;i<7;i++){
    const z=-D+1.04+i*(p.depth-2.1)/6;
    framed(b,works,-W+.082,z,Math.PI/2,i%3===1?.80:1.06,i%2?.70:.83,i,true);
    framed(b,works,W-.084,z+.12,-Math.PI/2,i%2?.60:.94,i%2?.83:.65,(i+3)%8,true);
  }
  for(let i=0;i<4;i++){
    const x=-W+1.36+(p.width-2.72)*i/3;
    framed(b,works,x,-D+.083,0,i%2?1.41:1.08,.99,(i+1)%8,true);
  }
  displaySheets(group,works,true);

  function plinth(x,z,w,d,y){
    b.box(x,y/2,z,w,y,d,'#efede5');b.box(x,.031,z,w-.08,.06,d-.08,'#6e6a60');
    solids.push([x-w/2,z-d/2,x+w/2,z+d/2]);
  }
  // Study chairs, the photo-card rack and the slide projector are examples of
  // object types from the historical architecture exhibition.
  const cx=-W*.46,cz=D*.17,platform=.22;
  plinth(cx,cz,2.05,1.20,platform);
  for(let i=0;i<2;i++){
    const x=cx+(i-.5)*.83,finish=i?'#96694c':'#706b62';
    b.box(x,platform+.48,cz,.49,.055,.44,finish);
    b.box(x,platform+.67,cz-.18,.46,.38,.052,finish,0,-.18);
    for(const s of [-1,1])for(const t of [-1,1])b.round(x+s*.17,platform+.24,cz+t*.15,.022,.47,.022,'#85847a',0,t*.11,s*-.13);
  }
  const rx=W*.45,rz=-D*.36,stage=.76;
  plinth(rx,rz,1.38,.94,stage);
  b.box(rx,stage+.067,rz,1.03,.13,.56,'#866145');
  for(const sign of [-1,1])b.box(rx+sign*.51,stage+.22,rz,.043,.34,.55,'#9a7150');
  for(let i=0;i<12;i++){
    const z=rz+.22-i*.041;
    b.box(rx,stage+.25,z,.86,.36,.015,i%3?'#e2d8bd':'#adb8b4',0,-.12);
    if(i%4===0)b.box(rx,stage+.28,z+.012,.65,.18,.009,'#6a756e',0,-.12);
  }
  const px=-W*.54,pz=-D*.58,top=.81;
  plinth(px,pz,1.32,.89,top);
  b.box(px,top+.18,pz,.42,.31,.43,'#4e514a');
  b.box(px+.02,top+.38,pz-.035,.21,.10,.30,'#77796c');
  b.round(px,top+.19,pz+.235,.14,.16,.14,'#383d3a',0,Math.PI/2);
  b.round(px,top+.19,pz+.32,.095,.012,.095,'#9bafa8',0,Math.PI/2);
  return solids;
}

function davis(group,b,p){
  const W=p.width/2,D=p.depth/2,h=p.height,works=[],solids=[];
  const wall='#f7f8f7',edge='#a59f94',maple='#bc945e';
  galleryWalls(b,p,wall,edge);
  // The museum describes the central stair and the adjacent tall opening.
  // Its exposed-concrete landing and two upper gallery levels are visible from
  // the protected balcony, which stays on the same walkable level as the door.
  const l=-W*.60,r=-W*.15,t=-D*.39,s=D*.33,below=-4.18;
  floors(group,[[-W,-D,W,t],[-W,s,W,D],[-W,t,l,s],[r,t,W,s]],false);
  const midX=(l+r)/2,midZ=(t+s)/2;
  b.box(midX,below-.16,midZ,r-l,.30,s-t,'#b7a993');
  for(const x of [l,r]){
    b.box(x-.005,-2.05,midZ,.12,4.1,s-t,wall);
    for(const y of [-.20,below+1.09])b.box(x,y,midZ,.22,.15,s-t,'#a29c89');
  }
  for(const z of [s,t])b.box(midX,-2.02,z,r-l,4.04,.14,'#c9c3af');
  const split=l+(r-l)*.53,run=(s-t)*.66,landing=s-run,steps=12;
  for(let k=0;k<steps;k++){
    const z=s-(k+.5)*run/steps,height=-(k+1)*.163;
    b.box((l+split)/2,height-.09,z,split-l-.13,.18,run/steps+.012,'#b7b2a4');
    b.box((split+r)/2,-3.94+k*.163-.09,z,r-split-.13,.18,run/steps+.012,'#ada89b');
  }
  b.box(midX,-2.08,(landing+t)/2,r-l-.12,.24,landing-t,'#b8b1a1');
  b.box(split,-2.17,(s+landing)/2,.12,3.62,s-landing,maple);
  for(const x of [l,r]){
    b.box(x,.49,midZ,.15,.98,s-t+.15,'#e8e5d7');
    b.box(x,1.0,midZ,.165,.05,s-t+.16,'#a49476');
  }
  for(const z of [s,t]){
    b.box(midX,.49,z,r-l,.98,.15,'#e8e5d7');
    b.box(midX,1.0,z,r-l,.05,.165,'#a49476');
  }
  solids.push([l-.08,t-.08,r+.08,s+.08]);

  // Five north lights are visible above the actual measured exterior. Here
  // the inclined soffits and glazed faces of those teeth open into the room.
  const span=.84*p.width,lanternZ=p.depth*.79,runZ=lanternZ/5,low=h-.89,high=h+.34;
  b.box(-(p.width+span)/4,h-.94,0,(p.width-span)/2,.10,p.depth,'#d4d2c8');
  b.box((p.width+span)/4,h-.94,0,(p.width-span)/2,.10,p.depth,'#d4d2c8');
  for(const sign of [-1,1])b.box(0,h-.94,sign*(p.depth+lanternZ)/4,span,.10,(p.depth-lanternZ)/2,'#d4d2c8');
  const northLights=[];
  for(let i=0;i<5;i++){
    const z=-lanternZ/2+i*runZ,tilt=Math.atan2(high-low,runZ);
    b.box(0,(high+low)/2,z+runZ/2,span,.085,Math.hypot(high-low,runZ),'#f1efe5',0,tilt);
    b.box(0,(high+low)/2,z-.022,span,high-low,.072,'#cfdee0');
    northLights.push([0,(high+low)/2,z+.044,span-.08,high-low-.085,0]);
    b.box(0,high-.04,z,span,.085,.14,'#b4b9b6');
    b.box(0,low+.02,z,span,.07,.14,'#b9c0ba');
    for(let k=1;k<6;k++)b.box((k/6-.5)*span,(high+low)/2,z+.072,.052,high-low,.053,'#aeb7b3');
    // Close the ends where the sloping ceiling meets the lower perimeter.
    for(const sign of [-1,1])b.box(sign*span/2,(high+low)/2,z+runZ/2,.10,high-low,runZ,'#e4e1d6');
  }
  daylightFill(group,midX,h*.67,midZ,2.28,15);
  daylightFill(group,W*.56,h*.58,-D*.36,1.20,12);
  galleryLights(b,{...p,height:low},W-.68,1,.4);
  // A deep reveal faces north over the smaller end gallery. Recess and
  // slim mullions are drawn in relief so they also read in the Canvas renderer.
  const wx=W*.45,ww=Math.min(2.5,p.width*.18),wy=h*.59,wh=h*.37;
  b.box(wx,wy,-D+.075,ww+.68,wh+.5,.24,'#c9c3b2');
  b.box(wx,wy,-D+.219,ww,wh,.035,'#c3d6d7');
  northLights.push([wx,wy,-D+.244,ww-.04,wh-.04,0]);daylight(group,northLights);
  b.box(wx,wy,-D+.27,.055,wh,.045,'#b4b3a7');
  b.box(wx,wy-wh/2,-D+.29,ww+.42,.12,.5,'#dedbcc');

  for(let i=0;i<5;i++){
    const z=-D+1.53+(p.depth-3.07)*i/4;
    framed(b,works,W-.105,z,-Math.PI/2,1.5+(i%2)*.48,1.52,i,false);
    if(i!==2)framed(b,works,-W+.105,z,Math.PI/2,1.46,i%2?1.14:1.66,(i+3)%8,false);
  }
  framed(b,works,-W*.48,-D+.11,0,2.63,1.66,5,false);
  framed(b,works,W*.15,-D+.11,0,1.42,1.24,1,false);
  displaySheets(group,works,false);
  const benchX=W*.44,benchZ=D*.31;
  b.box(benchX,.45,benchZ,2.26,.115,.63,'#b4956a');
  for(const n of [-1,1])b.box(benchX+n*.81,.20,benchZ,.115,.40,.51,'#7a7970');
  solids.push([benchX-1.13,benchZ-.315,benchX+1.13,benchZ+.315]);
  // The sculptural studies were made for this scene.
  for(const [x,z,turn] of [[W*.43,-D*.43,.42],[-W*.76,D*.46,-.43]]){
    b.box(x,.44,z,1.0,.88,.89,'#e2ddd0');
    b.box(x,.95,z,.54,.14,.46,'#746c5d');
    b.box(x-.09,1.50,z,.19,1.12,.31,'#6f715f',turn,-.05,-.18);
    b.box(x+.08,1.77,z-.02,.31,.82,.20,'#8a876c',turn+.47,.2,.42);
    b.box(x-.04,2.04,z-.06,.57,.17,.32,'#5f6b61',turn-.32,.17,-.27);
    solids.push([x-.50,z-.445,x+.50,z+.445]);
  }
  return solids;
}

export function buildTeachingGallery(group,b,profile,room){
  if(room.id===jewettId)return jewett(group,b,profile);
  if(room.id===davisId)return davis(group,b,profile);
  return null;
}
