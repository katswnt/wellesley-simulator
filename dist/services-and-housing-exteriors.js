// Exterior elevations use the College's campus-map photographs of the service
// building, modular classrooms and President's House. The rings stay in the
// shared map coordinate system, including the narrow modular connections.
import {sillClears,triangles} from './landscape-kit.js';
import {modularBands,modularEntryPlan} from './modulars-entry-site.js';
import {presidentFloor,presidentPortico,presidentPorticoSteps} from './presidents-portico-site.js';

function facade(a,b,ground,batch) {
  const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
  const tx=dx/length, tz=dz/length;
  const point=(s,y,n=0)=>[a[0]+s*tx+n*tz,y,a[1]+s*tz-n*tx];
  function rect(l,r,lo,hi,color,n=0) {
    batch.quad(point(l,lo,n),point(r,lo,n),point(r,hi,n),point(l,hi,n),color);
  }
  function slab(l,r,n1,n2,y,color) {
    batch.quad(point(l,y,n1),point(r,y,n1),point(r,y,n2),point(l,y,n2),color);
  }
  function sill(s,n=0) {const p=point(s,0,n);return ground(p[0],p[2]);}
  return {length,point,rect,slab,sill,ground};
}

function windowBay(w,x,y,width,height,frame,grid=false) {
  const l=x-width/2,r=x+width/2;
  if(!sillClears(w.ground,w.point(l,y),w.point(r,y)))return false;
  w.rect(l-.075,r+.075,y-.075,y+height+.075,frame,.035);
  w.rect(l,r,y,y+height,'#60757a',.055);
  w.rect(x-.025,x+.025,y,y+height,frame,.07);
  w.rect(l,r,y+height*.52-.022,y+height*.52+.022,frame,.071);
  if(grid) for(const fraction of [.25,.75]) {
    w.rect(l+width*fraction-.016,l+width*fraction+.016,y,y+height,frame,.071);
    w.rect(l,r,y+height*fraction-.016,y+height*fraction+.016,frame,.071);
  }
  return true;
}

// A six-over-six double-hung sash: three panes across, two up, in each sash.
function sixOverSix(w,x,y,width,height,frame) {
  const l=x-width/2,r=x+width/2;
  if(!sillClears(w.ground,w.point(l,y),w.point(r,y)))return false;
  w.rect(l-.075,r+.075,y-.075,y+height+.075,frame,.035);
  w.rect(l,r,y,y+height,'#56696f',.055);
  w.rect(l,r,y+height*.5-.03,y+height*.5+.03,frame,.071);
  for(const k of [1,2])w.rect(l+width*k/3-.017,l+width*k/3+.017,y,y+height,frame,.071);
  for(const k of [.25,.75])w.rect(l,r,y+height*k-.015,y+height*k+.015,frame,.071);
  return true;
}

function lawnShrub(w,batch,s,n,radius,height) {
  const y=w.sill(s,n), palette=['#52683e','#728448','#5d783e'];
  const at=(i,r,h)=>w.point(s+r*radius*Math.cos(i*Math.PI/4),y+h*height,n+r*radius*.75*Math.sin(i*Math.PI/4));
  for(let i=0;i<8;i++) {
    batch.quad(at(i,.8,.1),at(i+1,.8,.1),at(i+1,1,.6),at(i,1,.6),palette[i%3]);
    batch.quad(at(i,1,.6),at(i+1,1,.6),at(i+1,.56,.94),at(i,.56,.94),palette[(i+1)%3]);
    batch.tri(at(i,.56,.94),at(i+1,.56,.94),w.point(s,y+height,n),palette[(i+2)%3]);
  }
}

function flatRoof(poly,y,batch,color) {
  for(const t of triangles(poly)) {
    const [a,b,c]=t.map(([x,z])=>[x,y,z]);batch.tri(a,b,c,color);
  }
}

// A window of two side-by-side lights with a centre mullion and no meeting rail.
function twoLight(w,x,y,width,height,frame,glass='#51626a') {
  const l=x-width/2,r=x+width/2;
  if(!sillClears(w.ground,w.point(l,y),w.point(r,y)))return false;
  w.rect(l-.06,r+.06,y-.06,y+height+.06,frame,.035);
  w.rect(l,r,y,y+height,glass,.055);
  w.rect(x-.03,x+.03,y,y+height,frame,.07);
  return true;
}

// Street View (2012 and 2017) and the College's 2024 yard photograph: one
// storey of dark brown lapped metal panels in uneven courses, a flat roof at
// the surveyed 53.13 m, and parapets that rise into prows at the corners.
// Ring edges: 0 north, 1 east loading front, 2 south of the east part,
// 3 the short east-facing return, 4 south of the west block, 5 west.
function services(building,ground,{trim,roofs}) {
  const ring=building.poly, eave=53.13, panel='#5e4535', line='#3b2b22', cap='#4a372c';
  const courses=[.34,.52,.41,.58,.37,.47];
  flatRoof(ring,eave,roofs,'#c2bfb5');
  // A parapet raised above the flat roof, its top running from rise h0 at s0 to h1 at s1.
  function parapet(w,s0,h0,s1,h1) {
    const at=(s,y,n)=>w.point(s,y,n),t0=eave+h0,t1=eave+h1;
    trim.quad(at(s0,eave,0),at(s1,eave,0),at(s1,t1,0),at(s0,t0,0),panel);
    trim.quad(at(s1,eave,-.3),at(s0,eave,-.3),at(s0,t0,-.3),at(s1,t1,-.3),'#6a5040');
    trim.quad(at(s0,t0,.05),at(s1,t1,.05),at(s1,t1,-.33),at(s0,t0,-.33),cap);
    for(const [s,t] of [[s0,t0],[s1,t1]])if(t>eave+.01)trim.quad(at(s,eave,0),at(s,t,0),at(s,t,-.3),at(s,eave,-.3),'#533d31');
    for(let y=eave+.4;y<Math.max(t0,t1)-.05;y+=.45) {
      // Course lines on the raised part, clipped to the sloping top.
      const top=s=>t0+(t1-t0)*(s-s0)/(s1-s0),from=t1===t0?s0:t1>t0?s0+(s1-s0)*Math.max(0,(y-t0)/(t1-t0)):s0,to=t1===t0?s1:t1>t0?s1:s0+(s1-s0)*Math.min(1,(t0-y)/(t0-t1));
      if(to-from>.1&&top((from+to)/2)>y+.04)w.rect(from,to,y,y+.03,line,.015);
    }
  }
  for(let i=0;i<ring.length;i++) {
    const w=facade(ring[i],ring[(i+1)%ring.length],ground,trim);
    const l=w.length, bottom=Math.min(w.sill(0),w.sill(l))-.25, floor=Math.max(w.sill(0),w.sill(l));
    // Openings cut from the wall plane: [from, to, top]; the wall is drawn round them.
    const open=i===1?[[l-24.5,l-8.6,floor+3.2]]:i===0?[[4,13,floor+2.5]]:[];
    let s0=0;
    for(const [a,b,top] of open){w.rect(s0,a,bottom,eave,panel);w.rect(a,b,top,eave,panel);s0=b;}
    w.rect(s0,l,bottom,eave,panel);
    for(let y=bottom+.3,k=0;y<eave-.15;y+=courses[k++%courses.length]){
      let from=0;
      for(const [a,b,top] of open)if(y<top+.05){if(a>from)w.rect(from,a,y,y+.035,line,.015);from=b;}
      w.rect(from,l,y,y+.035,line,.015);
    }
    w.rect(-.06,l+.06,eave-.12,eave+.05,cap,.05);
    for(const [a,b,top] of open) {
      // A shallow, shaded bay behind the wall line, with the soffit over it.
      const back=-.42,lo=Math.min(w.sill(a),w.sill(b))-.1;
      w.rect(a,b,lo,top,'#2c2622',back);
      w.slab(a,b,back,0,top,'#3a312b');
      for(const s of [a,b])trim.quad(w.point(s,lo,0),w.point(s,top,0),w.point(s,top,back),w.point(s,lo,back),'#4a3a30');
      w.rect(a-.05,b+.05,top-.02,top+.32,'#6a4f3f',.04);
      const posts=Math.max(2,Math.round((b-a)/3.2));
      for(let k=1;k<posts;k++){const x=a+(b-a)*k/posts;w.rect(x-.09,x+.09,w.sill(x)-.05,top,'#7a6b5e',.02);}
    }
    if(i===1) {
      // The parapet slopes up over the southern part to the prow at the south-east corner.
      parapet(w,l*.43,0,l,1.8);
      // One sectional overhead door just north of the prow.
      const x=l-6.8,y=w.sill(x)+.04,hw=1.5;
      w.rect(x-hw-.1,x+hw+.1,y-.06,y+2.95,'#463a32',.035);
      w.rect(x-hw,x+hw,y,y+2.85,'#a29d94',.05);
      for(let j=1;j<6;j++)w.rect(x-hw,x+hw,y+j*.475-.02,y+j*.475+.02,'#7f796f',.065);
      for(let j=0;j<4;j++)w.rect(x-hw+.12+j*.75,x-hw+.63+j*.75,y+1.55,y+1.88,'#4f6066',.07);
    }
    if(i===2) {
      // The prow's south face over the east 5 m; a glazed door with a sidelight
      // beside a railed walk, a brown steel door, a bell and a standpipe.
      parapet(w,0,1.8,5,1.8);
      const g=l-3.1,gy=w.sill(g)+.04;
      w.rect(g-.62,g+.92,gy-.05,gy+2.3,'#2f2a27',.03);
      w.rect(g-.52,g+.42,gy,gy+2.2,'#3f4c51',.05);w.rect(g+.5,g+.84,gy,gy+2.2,'#46555a',.05);
      w.rect(g+.34,g+.38,gy+.9,gy+1.05,'#b8b8b0',.07);
      // The handrail of the walk along the wall to the door. The gentle ramp
      // itself is the ground here: a drawn slab would have no footing.
      const n=1.15,rail=[g-5.2,g-3.9,g-2.6,g-1.3,g,g+.95];
      for(let k=0;k<rail.length;k++){
        const x=rail[k],y=w.sill(x,n);w.rect(x-.025,x+.025,y,y+.93,'#9aa0a2',n);
        if(k)trim.quad(w.point(rail[k-1],w.sill(rail[k-1],n)+.88,n+.01),w.point(x,y+.88,n+.01),w.point(x,y+.94,n+.01),w.point(rail[k-1],w.sill(rail[k-1],n)+.94,n+.01),'#9aa0a2');
      }
      const d=l-7.2,dy=w.sill(d)+.04;
      w.rect(d-.52,d+.52,dy,dy+2.18,'#6b4f42',.05);w.rect(d+.3,d+.38,dy+.98,dy+1.05,'#c4c0b6',.07);
      const bell=l-13;w.rect(bell-.15,bell+.15,w.sill(bell)+2.55,w.sill(bell)+2.85,'#b7322c',.06);
      const pipe=l-14.2;w.rect(pipe-.22,pipe+.22,w.sill(pipe)+.6,w.sill(pipe)+.78,'#a9302a',.08);
    }
    if(i===3) {
      // An aluminium storefront entrance of five lights, the door in the
      // middle under a transom row.
      const a=.55,b=l-.55,y=w.sill((a+b)/2)+.05,lights=5,width=(b-a)/lights;
      w.rect(a-.08,b+.08,y-.06,y+2.98,'#3a3330',.03);
      for(let k=0;k<lights;k++){
        const l0=a+k*width+.05,r0=a+(k+1)*width-.05;
        w.rect(l0,r0,y+.05,y+2.22,k===2?'#3b484d':'#4b5b60',.05);
        w.rect(l0,r0,y+2.32,y+2.9,'#4b5b60',.05);
      }
      w.rect(a,b,y+2.22,y+2.32,'#3a3330',.06);
      const mid=a+width*2.5;w.rect(mid-.04,mid+.04,y+.95,y+1.1,'#b9b8b2',.07);
    }
    if(i===4) {
      // One ribbon of six lights in a group of two and a group of four; the
      // parapet climbs east to the prow over the return, with a pier at the
      // south-west corner.
      parapet(w,0,1.5,l,0);
      trim.quad(w.point(l-.62,eave,.12),w.point(l,eave,.12),w.point(l,eave+.95,.12),w.point(l-.62,eave+.95,.12),panel);
      w.slab(l-.62,l,.12,-.3,eave+.95,cap);
      w.rect(l-.62,l-.62,eave,eave+.95,'#533d31',.12);
      const y=floor+.85,light=.78,frame='#3a3330';
      for(const [from,count] of [[9.2,2],[5.55,4]]){
        let drawn=0;
        for(let k=0;k<count;k++)if(twoLight(w,from+light*(k+.5),y,light-.06,1.25,frame,'#52646b'))drawn++;
        if(drawn)w.rect(from-.08,from+count*light+.08,y-.12,y-.04,'#4a3d35',.08);
      }
    }
    if(i===5) {
      // Nine two-light windows in one row: six in the southern part, three
      // further north; the north block's parapet stands a little higher.
      for(const x of [3.4,7.6,11.7,17.2,21.6,26.1,33.2,38.6,44.1])twoLight(w,x,floor+1.0,1.2,1.0,'#3a3330');
      parapet(w,l*.6,.7,l-3,.7);parapet(w,l-3,.7,l,.25);
    }
    if(i===0)parapet(w,0,.25,3,.7),parapet(w,3,.7,15,.7);
    // Paved yard visible in the official photo and on both long sides in the orthophoto.
    if(i===0 || i===1 || i===2 || i===5) {
      for(let t=0;t<l;t+=5) {
        const r=Math.min(l,t+5),points=[[t,0],[r,0],[r,4.0],[t,4.0]].map(([s,n])=>w.point(s,w.sill(s,n)+.055,n));
        trim.part('pavement').quad(...points,'#a8a399');
      }
    }
  }
}

function modulars(building,ground,{trim,roofs}) {
  const ring=building.poly, a=ring[0],b=ring[1],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
  const coord=p=>(p[0]-a[0])*ux+(p[1]-a[1])*uz;
  // Roof bands by distance north. The College photograph fixes the south block: its east door stands four
  // risers (about 0.75 m) over the path and its wall about 3.2 m from floor to coping, so the coping lies near
  // 47.2 m. No view separates the next two blocks from it, and the survey's level for the whole complex,
  // 4.2 m over the ground at its 35th percentile, is met with them at the same height and the north block,
  // on the highest ground, at 47.8 m.
  // dist/modulars-entry-site.js holds the bands, so the walker stands on the same entrance floors.
  const bands=modularBands;
  function clip(poly,limit,keepAbove) {
    const result=[];let previous=poly.at(-1);
    for(const p of poly) {
      const t0=coord(previous),t1=coord(p),before=keepAbove?t0>=limit:t0<=limit,after=keepAbove?t1>=limit:t1<=limit;
      if(before!==after){const t=(limit-t0)/(t1-t0);result.push(previous.map((c,i)=>c+(p[i]-c)*t));}
      if(after)result.push(p);
      previous=p;
    }
    return result;
  }
  for(const [lo,hi,y] of bands) {
    const roof=clip(clip(ring,lo,true),hi,false);
    if(roof.length>=3)flatRoof(roof,y,roofs,'#62666a');
  }
  // The College's campus-map photograph from the east path: each block one
  // solid colour over a dark skirt, the floor four risers over the grade,
  // two-light sliding windows, and one entrance deck, on the south block's
  // east face, with its ramp running north along the wall. The other east
  // faces (DRA's 2017 elevation) carry a group of three windows at the north
  // end; the photograph shows none on the south part of the second block.
  const colours=['#a2a88c','#f3df8c','#8fb6d3','#afcbdc'],trims=['#8d918a','#f1efe6','#f1efe6','#f1efe6'];
  const eastFaces=new Map([[30,'entry'],[26,'door'],[22,'group'],[18,'group']]);
  for(let i=0;i<ring.length;i++) {
    const p=ring[i],q=ring[(i+1)%ring.length],mid=p.map((n,j)=>(n+q[j])/2);
    const band=bands.findIndex(([lo,hi])=>coord(mid)>=lo&&coord(mid)<=hi), y=bands[band][2];
    const w=facade(p,q,ground,trim),l=w.length,grade=(w.sill(0)+w.sill(l))/2;
    // Four risers lift the floor about 0.75 m, but never so far that a door
    // would not fit under the surveyed roof band.
    const panel=colours[band],frame=trims[band],floor=Math.min(grade+.75,y-2.75),east=eastFaces.get(i);
    w.rect(0,l,Math.min(w.sill(0),w.sill(l))-.15,floor,'#4d4f50');
    w.rect(0,l,floor,y,panel);w.rect(0,l,y-.09,y+.04,'#b8b7a7',.045);
    for(let s=.36;s<l;s+=.36)w.rect(s,s+.014,floor,y-.11,'#91998a',.014);
    const sill=floor+.95,slider=x=>twoLight(w,x,sill,1.2,.95,frame,'#56686e');
    if(east) {
      // A group of three at the north end (beside the walk-in door on the
      // second block); s runs from the north corner.
      const group=east==='entry'?[1.9,3.9]:east==='door'?[6.6,8.3,10.0]:[1.9,3.6,5.3];
      for(const x of group)slider(x);
      if(east==='entry')slider(l-2.2);
    } else if(l>7) {
      const count=Math.max(1,Math.round(l/7));
      for(let j=0;j<count;j++)slider(l*(j+.5)/count);
    }
    if(east==='door') {
      // The walk-in door, with a landing and four steps out to the path.
      const door=4.6,d=floor+.02;
      w.rect(door-.55,door+.55,d,d+2.15,'#58626b',.04);w.rect(door-.36,door+.36,d+1.05,d+1.95,'#76868a',.06);
      w.slab(door-1.1,door+1.1,0,1.3,floor-.01,'#9a7f66');
      // The walker's plan sets the steps and their rise, so the drawn treads are the ones stood on.
      const {steps,riser}=modularEntryPlan(ground).landing;
      for(let j=0;j<steps-1;j++){
        w.slab(door-.8,door+.8,1.3+j*.28,1.3+(j+1)*.28,floor-(j+1)*riser,'#8e8a82');
        w.rect(door-.8,door+.8,floor-(j+2)*riser,floor-(j+1)*riser,'#77736c',1.3+(j+1)*.28);
      }
      // Skirts close the landing and the stair's sides down to the path, now that a walker stands on them.
      const skirt=(s0,n0,y0,s1,n1,y1)=>trim.quad(w.point(s0,Math.min(y0,w.sill(s0,n0))-.05,n0),w.point(s1,Math.min(y1,w.sill(s1,n1))-.05,n1),w.point(s1,y1,n1),w.point(s0,y0,n0),'#6e6a63');
      const run=1.3+(steps-1)*.28,foot=floor-(steps-1)*riser;
      skirt(door-1.1,.04,floor,door-1.1,1.3,floor);skirt(door+1.1,1.3,floor,door+1.1,.04,floor);
      skirt(door-1.1,1.3,floor,door-.8,1.3,floor);skirt(door+.8,1.3,floor,door+1.1,1.3,floor);
      if(steps>1){skirt(door-.8,1.3,floor,door-.8,run,foot);skirt(door+.8,run,foot,door+.8,1.3,floor);}
    }
    if(east==='entry') {
      const door=l*.62;
      w.rect(door-.87,door+.87,floor,floor+2.36,'#58626b',.04);
      for(const s of [door-.42,door+.42])w.rect(s-.29,s+.29,floor+.98,floor+2.08,'#76868a',.06);
      const left=door-2.6,right=door+2.6,n=1.9;
      const gravel=[[-1.2,.04],[right+1.2,.04],[right+1.2,4.4],[-1.2,4.4]].map(([s,n])=>w.point(s,w.sill(s,n)+.048,n));
      trim.quad(...gravel,'#b9b6a8');
      w.slab(left,right,0,n,floor-.01,'#9a7f66');
      w.rect(left,right,Math.min(w.sill(left,n),w.sill(right,n))-.05,floor-.01,'#6e6a63',n);
      // The ramp runs north along the wall, past the block's corner.
      const rampStart=left-9.6,rw=1.5,rampBase=Math.min(w.sill(rampStart,.1),w.sill(rampStart,rw))+.035;
      // The gravel bed runs on under the ramp, as in the photograph.
      trim.quad(...[[rampStart,.1],[left,.1],[left,rw],[rampStart,rw]].map(([s,n])=>w.point(s,w.sill(s,n)+.03,n)),'#b9b6a8');
      trim.quad(w.point(rampStart,rampBase,.1),w.point(left,floor,.1),w.point(left,floor,rw),w.point(rampStart,rampBase,rw),'#9a7f66');
      trim.quad(w.point(rampStart,rampBase-.05,rw),w.point(left,Math.min(floor,w.sill(left,rw))-.05,rw),w.point(left,floor,rw),w.point(rampStart,rampBase,rw),'#6e6a63');
      for(const offset of [.12,rw]) {
        trim.quad(w.point(rampStart,rampBase+.86,offset),w.point(left,floor+.86,offset),w.point(left,floor+.94,offset),w.point(rampStart,rampBase+.94,offset),'#e8e8e2');
        for(let j=0;j<=8;j++) {
          const t=j/8,x=rampStart+9.6*t,yy=rampBase+(floor-rampBase)*t;
          w.rect(x-.04,x+.04,yy,yy+.9,'#806954',offset);
        }
      }
      for (const [from,to] of [[left+rw,door-.95],[door+.95,right]]) {
        if(to<=from)continue;
        w.rect(from,to,floor+.82,floor+.93,'#735b48',n);
        w.rect(from,to,floor+.12,floor+.17,'#796451',n);
        for(let x=from;x<=to+.01;x+=.24)w.rect(x-.027,x+.027,floor+.14,floor+.89,'#806954',n);
      }
      // The risers (four in the photograph) run straight out toward the path.
      const {steps,riser}=modularEntryPlan(ground);
      for(let j=0;j<steps-1;j++) {
        w.slab(door-.95,door+.95,n+j*.28,n+(j+1)*.28,floor-(j+1)*riser,'#8e8a82');
        w.rect(door-.95,door+.95,floor-(j+2)*riser,floor-(j+1)*riser,'#77736c',n+(j+1)*.28);
      }
      // Stringers close the stair's sides down to the path, and skirts the deck's south end and the strip of
      // its north end beyond the ramp.
      {const run=n+(steps-1)*.28,foot=floor-(steps-1)*riser;
        const skirt=(s0,n0,y0,s1,n1,y1)=>trim.quad(w.point(s0,Math.min(y0,w.sill(s0,n0))-.05,n0),w.point(s1,Math.min(y1,w.sill(s1,n1))-.05,n1),w.point(s1,y1,n1),w.point(s0,y0,n0),'#6e6a63');
        if(steps>1){skirt(door-.95,n,floor,door-.95,run,foot);skirt(door+.95,run,foot,door+.95,n,floor);}
        skirt(right,n,floor,right,.04,floor);skirt(left,rw,floor,left,n,floor);}
      if(steps>1)for(const x of [door-1.0,door+1.0])trim.quad(w.point(x,floor+.9,n),w.point(x,floor+.9-(steps-1)*riser,n+(steps-1)*.28),w.point(x,floor+.96-(steps-1)*riser,n+(steps-1)*.28),w.point(x,floor+.96,n),'#e8e8e2');
    }
  }
  // A rooftop unit on the second block, over its south face near the east end.
  {
    const w=facade(ring[27],ring[28],ground,trim),top=bands[1][2],lo=top+.04,hi=top+1.25;
    const box=[[3.4,-1.0],[5.8,-1.0],[5.8,-2.6],[3.4,-2.6]];
    for(let k=0;k<4;k++){const [a,b]=[box[k],box[(k+1)%4]];trim.quad(w.point(a[0],lo,a[1]),w.point(b[0],lo,b[1]),w.point(b[0],hi,b[1]),w.point(a[0],hi,a[1]),k%2?'#a9aba7':'#bcbeb9');}
    trim.quad(...box.map(([a,b])=>w.point(a,hi,b)),'#c9cbc6');
  }
}

function president(building,ground,{trim,roofs}) {
  const ring=building.poly,front=facade(ring[8],ring[9],ground,trim);
  // The College lawn photographs show pale blue-gray clapboard under white
  // trim, a deep white cornice and black shutters.
  const point=front.point,white='#f3f5f6',edge='#f8f8f3',frame='#fcf9eb';
  const siding='#c2ccd4',lap='#aab6bf',shutter='#1e2224',linkEave=47.0;
  function rectangle(l,r,near,far,lo,hi,color) {
    for(const [s,n,t,m] of [[l,near,r,near],[r,near,r,far],[r,far,l,far],[l,far,l,near]]) {
      trim.quad(point(s,lo,n),point(t,lo,m),point(t,hi,m),point(s,hi,n),color);
    }
    front.slab(l,r,near,far,hi,color);
  }
  // The survey places the low north wing eaves at 44.2 m and the main
  // front eaves near 47.8 m. The College photo resolves the shallow
  // hipped roof and two chimney stacks beyond the resolution of the scan.
  function hip(l,r,frontN,backN,eave,rise) {
    const mid=(frontN+backN)/2, inset=Math.min((frontN-backN)*.48,(r-l)*.4);
    const a=point(l,eave,frontN),b=point(r,eave,frontN),c=point(r,eave,backN),d=point(l,eave,backN);
    const left=point(l+inset,eave+rise,mid),right=point(r-inset,eave+rise,mid);
    roofs.quad(a,b,right,left,'#c9d4cc');roofs.quad(c,d,left,right,'#b5c5bf');
    roofs.tri(d,a,left,'#c0cfc6');roofs.tri(b,c,right,'#becbc4');
  }
  // The plan is three blocks north of the sunroom: the square main block
  // (local 4.85 to 17.8 along the lake front, back to the drive front), a
  // two-storey link to 23.6 with its own lower cornice, and the north wing.
  // The survey's returns inside the link read 47.6 to 48.1 m, under the
  // main hip and over the wing's flat 44.2 m roof, which Google Earth's 2022
  // mesh shows with a white rail and two skylights.
  hip(4.74,17.89,.17,-12.34,47.70,1.57);
  hip(17.8,23.7,.17,-8.75,linkEave,.85);
  roofs.quad(point(23.58,44.2,2.2),point(34.55,44.2,2.2),point(34.55,44.2,-6.47),point(23.58,44.2,-6.47),'#7d8380');
  for(const x of [27.2,31.0])rectangle(x-.45,x+.45,-1.6,-2.5,44.2,44.42,'#a9bcc2');
  front.slab(-.09,4.88,.10,-7.36,43.72,'#c7c9c3');
  // The College lawn photo shows the sunroom door five risers above the
  // lawn and full ground-floor windows on the uphill end, so the ground
  // floor stands 0.8 m above the 39.62 m it once had: every sill clears
  // the 40.25 m high ground there by the 0.15 m rule. The upper row,
  // shuttered, sits behind the terrace rail and under the surveyed eave.
  const floor=presidentFloor,upper=44.58,base='#a7a59c';
  // Sunroom, two-storey main house, and the low north wing step apart at
  // the survey returns. Split the lake elevation at the sunroom corner.
  // The centre of the lake front is a glazed door under a cap, with a black
  // lantern either side, up a short flight from the lawn.
  function entrance(w,x) {
    const half=.6,top=floor+2.55;
    w.rect(x-half-.1,x+half+.1,floor,top+.1,edge,.035);
    w.rect(x-half,x+half,floor,top,'#eef0ec',.05);
    w.rect(x-half+.12,x+half-.12,floor+1.0,top-.12,'#56696f',.06);
    for(const k of [1,2])w.rect(x-half+.12+(2*half-.24)*k/3-.016,x-half+.12+(2*half-.24)*k/3+.016,floor+1.0,top-.12,edge,.07);
    for(const k of [1,2])w.rect(x-half+.12,x+half-.12,floor+1.0+(top-.12-floor-1.0)*k/3-.015,floor+1.0+(top-.12-floor-1.0)*k/3+.015,edge,.07);
    w.rect(x-.016,x+.016,floor,top,'#d9ddda',.072);
    w.rect(x-half-.22,x+half+.22,top+.1,top+.3,edge,.08);
    w.rect(x-half-.28,x+half+.28,top+.3,top+.38,edge,.11);
    for(const sign of [-1,1]){
      const c=x+sign*1.05,lo=floor+1.62;
      w.rect(c-.03,c+.03,lo-.12,lo+.5,'#1b1d1e',.06);
      w.rect(c-.13,c+.13,lo,lo+.40,'#1b1d1e',.16);
      w.rect(c-.09,c+.09,lo+.05,lo+.33,'#d9c9a0',.165);
      w.rect(c-.16,c+.16,lo+.40,lo+.46,'#1b1d1e',.17);
    }
    // Stone steps from the lawn: each riser below eye height a step out.
    const grade=Math.min(w.sill(x-.75,1.6),w.sill(x+.75,1.6));
    const count=Math.max(1,Math.round((floor-grade)/.19)),rise=(floor-grade)/count;
    for(let k=0;k<count;k++){
      const y=floor-k*rise,near=k*.3,far=(k+1)*.3;
      w.slab(x-.8,x+.8,near,far,y,'#b9b6ad');
      w.rect(x-.8,x+.8,y-rise,y,'#a19e95',far);
      for(const e of [x-.8,x+.8])trim.quad(w.point(e,y,near),w.point(e,y,far),w.point(e,grade-.1,far),w.point(e,grade-.1,near),'#a19e95');
    }
  }
  function elevation(w,terrace,low,bays,door=false) {
    const l=w.length,hi=terrace?43.72:low?44.2:47.70;
    const bottom=Math.min(w.sill(0),w.sill(l))-.28,plinth=floor-.12;
    if(bottom<plinth)w.rect(0,l,bottom,plinth,base);
    w.rect(0,l,Math.max(bottom,plinth),hi,siding);
    for(let y=plinth+.21;y<hi-.25;y+=.21)w.rect(0,l,y,y+.016,lap,.014);
    w.rect(-.04,l+.04,terrace||low?hi-.45:hi-.78,hi-.18,edge,.05);
    w.rect(-.09,l+.09,hi-.41,hi-.18,'#dce0df',.08);
    w.rect(-.15,l+.15,hi-.19,hi+.04,edge,.16);
    w.slab(-.15,l+.15,0,.16,hi+.04,edge);
    // Modillions under the main cornice.
    if(!terrace&&!low)for(let s=.2;s<l-.1;s+=.46)w.rect(s-.06,s+.06,hi-.36,hi-.21,'#e6e8e5',.13);
    if(l>2.7) {
      const count=bays??Math.max(1,Math.round(l/(terrace?2.45:3.5)));
      for(let n=0;n<count;n++) {
        const x=l*(n+.5)/count, wide=Math.min(l/count*.82,terrace?1.97:1.02);
        const tall=terrace?2.45:low?2.1:2.35;
        if(door&&n===(count-1)/2)(door==='portico'?portico:entrance)(w,x);
        else if(terrace?windowBay(w,x,floor,wide,tall,frame,true):sixOverSix(w,x,floor,wide,tall,frame)){
          w.rect(x-wide/2-.16,x+wide/2+.16,floor+tall+.08,floor+tall+.26,edge,.08);
          w.rect(x-wide/2-.21,x+wide/2+.21,floor+tall+.26,floor+tall+.33,edge,.11);
        }
        if(!terrace&&!low&&sixOverSix(w,x,upper,.92,1.85,frame))for(const sign of [-1,1]){
          const near=x+sign*.535,far=x+sign*1.0;
          w.rect(Math.min(near,far),Math.max(near,far),upper-.06,upper+1.91,shutter,.075);
          w.rect(Math.min(near,far),Math.max(near,far),upper+.90,upper+.95,'#33393b',.082);
        }
      }
    }
    if(terrace) {
      w.rect(-.05,l+.05,44.48,44.61,edge,.08);
      for(let s=.08;s<l;s+=.23)w.rect(s-.032,s+.032,hi,44.54,edge,.055);
      for(let x=.08;x<l+.1;x+=2.15)w.rect(x-.12,x+.12,hi,44.72,edge,.07);
    } else if(!low) {
      // The roof balustrade runs round the main block above the cornice.
      const top=hi+.66;
      w.rect(-.12,l+.12,top-.08,top,edge,.1);
      w.rect(-.12,l+.12,hi+.04,hi+.12,edge,.1);
      for(let s=.12;s<l;s+=.24)w.rect(s-.035,s+.035,hi+.12,top-.08,edge,.08);
      for(let s=0;s<l+.1;s+=Math.max(1.5,l/Math.max(1,Math.round(l/2.4))))w.rect(s-.11,s+.11,hi+.04,top+.04,edge,.11);
    }
  }
  // The College photograph of the terrace end shows, from the main front:
  // one window, a glazed door with steps running down along the wall, a
  // lantern, and a wide window of two sashes.
  function sunroomEnd(w) {
    sixOverSix(w,6.30,floor+.35,.74,1.95,frame);
    w.rect(6.30-.53,6.30+.53,floor+2.38,floor+2.54,edge,.08);
    const d=5.14,half=.44,top=floor+2.3;
    w.rect(d-half-.09,d+half+.09,floor,top+.09,edge,.035);
    w.rect(d-half,d+half,floor,top,'#eef0ec',.05);
    w.rect(d-half+.1,d+half-.1,floor+.85,top-.1,'#56696f',.06);
    w.rect(d-.016,d+.016,floor+.85,top-.1,edge,.07);
    for(const k of [1,2])w.rect(d-half+.1,d+half-.1,floor+.85+(top-.1-floor-.85)*k/3-.015,floor+.85+(top-.1-floor-.85)*k/3+.015,edge,.07);
    w.rect(d-half-.2,d+half+.2,top+.09,top+.25,edge,.08);
    for(const x of [1.66,2.66])sixOverSix(w,x,floor+.45,.92,1.75,frame);
    w.rect(1.66-.62,2.66+.62,floor+2.28,floor+2.46,edge,.08);
    w.rect(3.30-.03,3.30+.03,floor+1.5,floor+2.1,'#1b1d1e',.06);
    w.rect(3.30-.12,3.30+.12,floor+1.6,floor+1.98,'#1b1d1e',.15);
    w.rect(3.30-.08,3.30+.08,floor+1.65,floor+1.92,'#d9c9a0',.155);
    // Landing and steps stay within half a metre of the wall, with the
    // white rail on their open side, as in the photograph.
    const depth=.46,stepRise=.17;
    w.slab(d-half-.1,d+half+.1,0,depth,floor,'#b9b6ad');
    w.rect(d-half-.1,d+half+.1,w.sill(d,depth)-.1,floor,'#a19e95',depth);
    let s=d-half-.1,y=floor;
    while(y-stepRise>w.sill(s-.3,depth)+.04){
      y-=stepRise;w.slab(s-.3,s,0,depth,y,'#b9b6ad');
      w.rect(s-.3,s,Math.min(w.sill(s-.3,depth),w.sill(s,depth))-.1,y,'#a19e95',depth);
      trim.quad(w.point(s,y,0),w.point(s,y,depth),w.point(s,y+stepRise,depth),w.point(s,y+stepRise,0),'#a19e95');
      s-=.3;
    }
    const railN=depth-.05;
    trim.quad(w.point(d+half+.1,floor+.88,railN),w.point(s,y+.88,railN),w.point(s,y+.80,railN),w.point(d+half+.1,floor+.80,railN),edge);
    for(let t=d+half+.05;t>s;t-=.14){
      const k=(d+half+.1-t)/(d+half+.1-s),yy=floor+(y-floor)*k;
      w.rect(t-.022,t+.022,yy,yy+.82,edge,railN);
    }
  }
  // Google Earth's 2022 mesh from the gravel court: the wing's north end
  // stands two storeys over the lower grade, two panelled garage doors under
  // three shuttered windows at the main floor, all below the 44.2 m eave.
  function wingNorthEnd(w) {
    const l=w.length,bottom=Math.min(w.sill(0),w.sill(l))-.28;
    // The garage storey is clapboard like the floor above, not a stone plinth.
    w.rect(0,l,bottom,floor-.12,siding,.02);
    for(let y=bottom+.21;y<floor-.12;y+=.21)w.rect(0,l,y,y+.016,lap,.034);
    for(const x of [l/6,l/2,l*5/6])for(const sign of [-1,1]){
      const near=x+sign*.535,far=x+sign*1.0;
      w.rect(Math.min(near,far),Math.max(near,far),floor-.06,floor+2.16,shutter,.075);
      w.rect(Math.min(near,far),Math.max(near,far),floor+1.03,floor+1.08,'#33393b',.082);
    }
    for(const x of [l*.3,l*.7]) {
      const y=Math.max(w.sill(x-1.3),w.sill(x+1.3))+.02,half=1.3,top=Math.min(y+2.4,floor-.35);
      if(top-y<2)continue;
      w.rect(x-half-.1,x+half+.1,y-.02,top+.1,edge,.04);
      w.rect(x-half,x+half,y,top,'#e2e4df',.05);
      for(let k=1;k<4;k++)w.rect(x-half,x+half,y+(top-y)*k/4-.02,y+(top-y)*k/4+.02,'#c4c8c4',.06);
      for(let k=1;k<4;k++)w.rect(x-half+2*half*k/4-.015,x-half+2*half*k/4+.015,y,top,'#cdd0cc',.06);
    }
    for(const x of [l*.3-1.65,l*.7+1.65]){const y=w.sill(x)+1.6;w.rect(x-.1,x+.1,y,y+.32,'#1b1d1e',.08);}
  }
  // The white rail on the wing's flat roof edge.
  function wingRail(w) {
    const l=w.length,hi=44.2,top=hi+.62;
    if(l<1)return;
    w.rect(-.1,l+.1,top-.07,top,edge,.1);
    for(let s=.1;s<l;s+=.3)w.rect(s-.03,s+.03,hi+.04,top-.07,edge,.08);
    for(const s of [0,l])w.rect(s-.09,s+.09,hi+.04,top+.03,edge,.1);
  }
  // The link's walls: siding to its own cornice at linkEave with a roof
  // balustrade, six-over-six sash on the ground floor, and shuttered sash
  // above. A double window is two sashes in one frame between shutters.
  function linkFace(w,{from,ground:low=[],upper:high=[],double=false}={}) {
    const l=w.length,hi=linkEave,bottom=from??Math.min(w.sill(0),w.sill(l))-.28,plinth=floor-.12;
    if(from===undefined&&bottom<plinth)w.rect(0,l,bottom,plinth,base);
    const start=from??Math.max(bottom,plinth);
    w.rect(0,l,start,hi,siding);
    for(let y=start+.21;y<hi-.25;y+=.21)w.rect(0,l,y,y+.016,lap,.014);
    w.rect(-.04,l+.04,hi-.52,hi-.18,edge,.05);
    w.rect(-.09,l+.09,hi-.38,hi-.18,'#dce0df',.08);
    w.rect(-.15,l+.15,hi-.19,hi+.04,edge,.16);
    w.slab(-.15,l+.15,0,.16,hi+.04,edge);
    const top=hi+.6;
    w.rect(-.12,l+.12,top-.08,top,edge,.1);
    w.rect(-.12,l+.12,hi+.04,hi+.12,edge,.1);
    for(let s=.12;s<l;s+=.24)w.rect(s-.035,s+.035,hi+.12,top-.08,edge,.08);
    for(const s of [0,l])w.rect(s-.11,s+.11,hi+.04,top+.04,edge,.11);
    for(const x of low)if(sixOverSix(w,x,floor,.98,1.85,frame)){
      w.rect(x-.65,x+.65,floor+1.93,floor+2.11,edge,.08);
    }
    for(const x of high){
      const half=double?.98:.46;
      if(double){if(!sixOverSix(w,x-.49,upper,.9,1.75,frame)||!sixOverSix(w,x+.49,upper,.9,1.75,frame))continue;w.rect(x-.03,x+.03,upper,upper+1.75,edge,.075);}
      else if(!sixOverSix(w,x,upper,.92,1.75,frame))continue;
      for(const sign of [-1,1]){
        const near=x+sign*(half+.075),far=x+sign*(half+.075+.46);
        w.rect(Math.min(near,far),Math.max(near,far),upper-.06,upper+1.81,shutter,.075);
      }
    }
  }
  // Google Earth from the east-south-east: the drive front's centre door
  // stands under a small portico, a pale green metal roof on two front
  // columns, with steps down to the drive.
  function portico(w,x) {
    const {depth,wide,radius,stepHalf,tread}=presidentPortico;
    const half=.55,top=floor+2.45,roof=floor+2.95;
    w.rect(x-half-.12,x+half+.12,floor,top+.12,edge,.035);
    w.rect(x-half,x+half,floor,top,'#eef0ec',.05);
    for(const k of [-1,1])for(const [lo,hi] of [[.15,1.05],[1.2,2.3]])w.rect(x+k*.27-.2,x+k*.27+.2,floor+lo,floor+hi,'#dfe3e0',.06);
    w.rect(x+.36,x+.42,floor+1.05,floor+1.12,'#b39a5c',.07);
    for(const k of [-1,1])w.rect(x+k*wide-.13,x+k*wide+.13,floor,roof-.12,edge,.06);
    // Entablature on the two columns, and the shallow metal roof over it.
    for(const n of [.04,depth+.12])w.rect(x-wide-.2,x+wide+.2,roof-.34,roof,edge,n);
    for(const k of [-1,1])trim.quad(w.point(x+k*(wide+.2),roof-.34,.04),w.point(x+k*(wide+.2),roof-.34,depth+.12),w.point(x+k*(wide+.2),roof,depth+.12),w.point(x+k*(wide+.2),roof,.04),edge);
    w.slab(x-wide-.2,x+wide+.2,.04,depth+.12,roof-.34,'#e8ebe8');
    roofs.quad(w.point(x-wide-.3,roof+.02,depth+.25),w.point(x+wide+.3,roof+.02,depth+.25),w.point(x+wide+.3,roof+.32,.04),w.point(x-wide-.3,roof+.32,.04),'#b9d3c8');
    for(const k of [-1,1]){
      const c=x+k*wide,r=radius,y0=w.sill(c,depth)-.05;
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4,b=(j+1)*Math.PI/4;
        trim.quad(w.point(c+Math.cos(a)*r,y0,depth+Math.sin(a)*r),w.point(c+Math.cos(b)*r,y0,depth+Math.sin(b)*r),
          w.point(c+Math.cos(b)*r,roof-.34,depth+Math.sin(b)*r),w.point(c+Math.cos(a)*r,roof-.34,depth+Math.sin(a)*r),j%2?edge:'#eceeea');
      }
    }
    // Steps from the drive: a landing at the door, then risers out under the roof.
    const {count,rise}=presidentPorticoSteps(w.ground);
    for(let k=0;k<count;k++){
      const y=floor-k*rise,near=k*tread,far=(k+1)*tread;
      w.slab(x-stepHalf,x+stepHalf,near,far,y,'#b9b6ad');
      w.rect(x-stepHalf,x+stepHalf,y-rise,y,'#a19e95',far);
    }
  }
  function localWall(l,n,r,m) {
    const a=point(l,0,n),b=point(r,0,m);
    return facade([a[0],a[2]],[b[0],b[2]],ground,trim);
  }
  for(let i=0;i<ring.length;i++) {
    const w=facade(ring[i],ring[(i+1)%ring.length],ground,trim);
    if(i===8) {
      // The College lawn photograph: five bays round the central door on
      // the main block; the link beyond its corner has two ground windows
      // and one shuttered double window above, under its lower cornice.
      elevation(localWall(0,0,4.85,0),true,false);
      elevation(localWall(4.85,0,17.8,0),false,false,5,true);
      linkFace(localWall(17.8,0,23.61,0),{ground:[1.5,4.2],upper:[4.2],double:true});
    } else if(i===7) {
      elevation(w,true,false,0);sunroomEnd(w);
    } else if(i===2) {
      // Google Earth from the south-east: two shuttered windows above.
      linkFace(w,{ground:[w.length*.27,w.length*.73],upper:[w.length*.27,w.length*.73]});
    } else if(i===1)linkFace(w);
    else if(i===4)elevation(w,false,false,5,'portico');
    else elevation(w,i===6,[0,9,10,11].includes(i),i===11?3:undefined);
    if(i===11)wingNorthEnd(w);
    if([0,9,10,11].includes(i))wingRail(w);
    // The hedge breaks for the steps up to the lake door (local 11.33).
    if([7,8].includes(i))for(let t=.1;t<w.length;t+=.88)if(i!==8||Math.abs(t-11.33)>1.25)lawnShrub(w,trim,t,1.05,.85,1.1+.13*Math.sin(t));
  }
  // Three windows look over the terrace from the main block's lake end.
  elevation(localWall(4.85,-7.23,4.85,0),false,false,3);
  // Over the wing's flat roof the link's north wall rises a storey with two
  // windows (Google Earth from the north); above the link's cornice the main
  // block's north wall shows a band of siding up to its own cornice.
  linkFace(localWall(23.61,0,23.6,-6.38),{from:44.12,upper:[1.9,4.5]});
  {
    const w=localWall(17.8,0,17.8,-8.61),hi=47.70,l=w.length;
    w.rect(0,l,linkEave-.1,hi,siding);
    w.rect(-.04,l+.04,hi-.78,hi-.18,edge,.05);w.rect(-.09,l+.09,hi-.41,hi-.18,'#dce0df',.08);
    w.rect(-.15,l+.15,hi-.19,hi+.04,edge,.16);w.slab(-.15,l+.15,0,.16,hi+.04,edge);
    const top=hi+.66;
    w.rect(-.12,l+.12,top-.08,top,edge,.1);w.rect(-.12,l+.12,hi+.04,hi+.12,edge,.1);
    for(let s=.12;s<l;s+=.24)w.rect(s-.035,s+.035,hi+.12,top-.08,edge,.08);
  }
  // Three dormers on the lake slope and one on the sunroom end of the roof.
  const lo=47.84,top=48.98,hw=.71;
  for(const x of [8.74,11.33,13.92]) {
    const face=-.86,back=-2.41;
    rectangle(x-hw,x+hw,face,back,lo,top,white);
    front.rect(x-.40,x+.40,lo+.10,top-.16,'#56696f',face+.022);
    for(const k of [-1,1])front.rect(x+k*.133-.015,x+k*.133+.015,lo+.10,top-.16,edge,face+.035);
    for(const k of [.33,.5,.67])front.rect(x-.40,x+.40,lo+.10+(top-.26-lo)*k-.014,lo+.10+(top-.26-lo)*k+.014,edge,face+.035);
    rectangle(x-hw-.08,x+hw+.08,face+.10,back,top-.06,top+.07,edge);
    front.slab(x-hw-.10,x+hw+.10,face+.10,back-.07,top+.07,'#b6c7c3');
  }
  // Three dormers on the drive slope too, over the same bays.
  for(const x of [8.74,11.33,13.92]) {
    const face=-11.48,back=-9.93,side=localWall(x+hw,face,x-hw,face);
    rectangle(x-hw,x+hw,back,face,lo,top,white);
    side.rect(hw-.40,hw+.40,lo+.10,top-.16,'#56696f',.022);
    for(const k of [-1,1])side.rect(hw+k*.133-.015,hw+k*.133+.015,lo+.10,top-.16,edge,.035);
    rectangle(x-hw-.08,x+hw+.08,back,face-.10,top-.06,top+.07,edge);
    front.slab(x-hw-.10,x+hw+.10,back+.07,face-.10,top+.07,'#b6c7c3');
  }
  {
    const n=-4.27,face=5.6,back=7.15,side=localWall(face,n-hw,face,n+hw);
    rectangle(face,back,n+hw,n-hw,lo,top,white);
    side.rect(.19,1.23,lo+.14,top-.11,'#71858a',.022);
    side.rect(hw-.024,hw+.024,lo+.14,top-.11,edge,.035);
    front.slab(face-.10,back+.07,n+hw+.10,n-hw-.10,top+.07,'#b6c7c3');
  }
  // Two white stacks, near the main block's south and north ends.
  for(const [x,n,top] of [[7.7,-5.2,51.1],[15.0,-5.2,50.7]]) {
    rectangle(x-.50,x+.50,n+.46,n-.46,47.9,top,white);
    rectangle(x-.63,x+.63,n+.58,n-.58,top,top+.14,'#c5cecd');
    front.slab(x-.37,x+.37,n+.35,n-.35,top+.15,'#4c5555');
  }
}

export function addServicesAndHousing(building,ground,batches) {
  if(building.name==='Services Building')services(building,ground,batches);
  else if(building.name==='Modular buildings')modulars(building,ground,batches);
  else if(building.name==="President's House")president(building,ground,batches);
  else return false;
  return true;
}
