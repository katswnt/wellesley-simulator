// Exterior elevations use the College's campus-map photographs of the service
// building, modular classrooms and President's House. The rings stay in the
// shared map coordinate system, including the narrow modular connections.
import {sillClears,triangles} from './landscape-kit.js';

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

function services(building,ground,{trim,roofs}) {
  const ring=building.poly, eave=53.13;
  flatRoof(ring,eave,roofs,'#c2bfb5');
  for(let i=0;i<ring.length;i++) {
    const w=facade(ring[i],ring[(i+1)%ring.length],ground,trim);
    const l=w.length, bottom=Math.min(w.sill(0),w.sill(l))-.25;
    w.rect(0,l,bottom,eave,'#765647');
    for(let y=bottom+.22;y<eave;y+=.23) w.rect(0,l,y,y+.019,'#533e34',.015);
    w.rect(-.07,l+.07,eave-.14,eave+.05,'#5c483e',.055);
    if(i===1 || i===2) {
      // The loading wing has a deep fascia and a shaded open apron.
      w.slab(-.05,l+.05,.01,1.45,eave-.45,'#665345');
      w.rect(-.05,l+.05,eave-.83,eave+.09,'#755343',1.45);
      for(let row=0;row<4;row++)w.rect(-.05,l+.05,eave-.77+row*.22,eave-.74+row*.22,'#49382f',1.47);
      if(i===1){
        // College yard view: the long loading wing's parapet rises toward
        // its near (north) end. Height is estimated; keep the surveyed roof
        // plane and garage/portal collision unchanged behind this fascia.
        const rise=1.5,at=(s,y,n)=>w.point(s,y,n),low=eave+.09;
        trim.tri(at(0,low,1.45),at(l,low,1.45),at(l,low+rise,1.45),'#755343');
        trim.tri(at(0,low,.01),at(l,low+rise,.01),at(l,low,.01),'#674a3c');
        trim.quad(at(0,low,.01),at(l,low+rise,.01),at(l,low+rise,1.45),at(0,low,1.45),'#5c483e');
        trim.quad(at(l,low,.01),at(l,low,1.45),at(l,low+rise,1.45),at(l,low+rise,.01),'#654b3d');
        for(let h=.23;h<rise;h+=.23){
          const from=l*h/rise;
          w.rect(from,l,low+h,low+h+.018,'#49382f',1.47);
        }
      }
      const bays=i===1?[.23,.50,.75]:[.34,.63];
      for(const x of bays.map(f=>f*l)) {
        const y=w.sill(x)+.06, hw=1.78;
        w.rect(x-hw-.12,x+hw+.12,y-.08,y+3.75,'#574b42',.035);
        w.rect(x-hw,x+hw,y,y+3.62,'#99938a',.05);
        for(let j=1;j<8;j++)w.rect(x-hw,x+hw,y+j*.45-.022,y+j*.45+.022,'#7d766c',.065);
        for(let j=0;j<4;j++)w.rect(x-hw+.13+j*.86,x-hw+.82+j*.86,y+2.15,y+2.49,'#51646a',.08);
      }
    }
    if(i===4) {
      const y=w.sill(l*.25);w.rect(l*.25-.56,l*.25+.56,y,y+2.25,'#47565b',.055);
      for(const x of [.50,.71,.89])windowBay(w,l*x,y+.95,1.66,1.15,'#9d9482');
    }
    // Paved yard visible in the official photo and on both long sides in the orthophoto.
    if(i===0 || i===1 || i===2 || i===5) {
      for(let t=0;t<l;t+=5) {
        const r=Math.min(l,t+5),points=[[t,0],[r,0],[r,4.0],[t,4.0]].map(([s,n])=>w.point(s,w.sill(s,n)+.055,n));
        trim.quad(...points,'#a8a399');
      }
    }
  }
}

function modulars(building,ground,{trim,roofs}) {
  const ring=building.poly, a=ring[0],b=ring[1],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
  const coord=p=>(p[0]-a[0])*ux+(p[1]-a[1])*uz;
  const bands=[[-1,23,46.2],[23,49,46.65],[49,72,47.15],[72,97,47.80]];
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
  for(let i=0;i<ring.length;i++) {
    const p=ring[i],q=ring[(i+1)%ring.length],mid=p.map((n,j)=>(n+q[j])/2);
    const band=bands.findIndex(([lo,hi])=>coord(mid)>=lo&&coord(mid)<=hi), y=bands[band][2];
    const w=facade(p,q,ground,trim),l=w.length,grade=(w.sill(0)+w.sill(l))/2;
    const panel=['#dbe2c5','#ead49b','#c1d5ca','#afcbdc'][band],floor=grade+.36;
    w.rect(0,l,Math.min(w.sill(0),w.sill(l))-.15,floor,'#726d62');
    w.rect(0,l,floor,y,panel);w.rect(0,l,y-.09,y+.04,'#b8b7a7',.045);
    for(let s=.40;s<l;s+=.43)w.rect(s,s+.014,floor,y-.11,'#91998a',.014);
    const hasDeck=[30,26,22,18].includes(i);
    if(l>7) {
      const count=Math.max(1,Math.floor(l/4));
      for(let j=0;j<count;j++){const x=l*(j+.5)/count;if(!hasDeck || Math.abs(x-l*.46)>2)windowBay(w,x,floor+.9,1.32,1.25,'#e9e3cd');}
    }
    if(hasDeck) {
      const door=l*.46;
      w.rect(door-.87,door+.87,floor,floor+2.36,'#58626b',.04);
      for(const s of [door-.42,door+.42])w.rect(s-.29,s+.29,floor+.98,floor+2.08,'#76868a',.06);
      const left=door-3.5,right=door+3.4,n=1.65;
      const gravel=[[left-.8,.04],[right+1.4,.04],[right+1.4,3.6],[left-.8,3.6]].map(([s,n])=>w.point(s,w.sill(s,n)+.048,n));
      trim.quad(...gravel,'#b9b6a8');
      w.slab(left,right,0,n,floor-.01,'#9a7f66');
      const rampStart=left-4.5,rampBase=w.sill(rampStart,.9)+.035;
      trim.quad(w.point(rampStart,rampBase,.14),w.point(left,floor,.14),w.point(left,floor,n),w.point(rampStart,rampBase,n),'#9a7f66');
      for(const offset of [.14,n]) {
        trim.quad(w.point(rampStart,rampBase+.80,offset),w.point(left,floor+.80,offset),w.point(left,floor+.92,offset),w.point(rampStart,rampBase+.92,offset),'#735b48');
        for(let j=0;j<6;j++) {
          const t=j/5,x=rampStart+4.5*t,y=rampBase+(floor-rampBase)*t;
          w.rect(x-.048,x+.048,y,y+.87,'#806954',offset);
        }
      }
      for (const [from,to] of [[left,door-.90],[door+1.0,right]]) {
        w.rect(from,to,floor+.82,floor+.93,'#735b48',n);
        w.rect(from,to,floor+.12,floor+.17,'#796451',n);
        for(let x=from;x<=to+.01;x+=.24)w.rect(x-.027,x+.027,floor+.14,floor+.89,'#806954',n);
      }
      for(let j=0;j<3;j++) {
        w.slab(door-.92,door+.98,n+j*.27,n+(j+1)*.27,floor-j*.12,'#baa993');
        w.rect(door-.92,door+.98,floor-(j+1)*.12,floor-j*.12,'#85796c',n+(j+1)*.27);
      }
    }
  }
}

function president(building,ground,{trim,roofs}) {
  const ring=building.poly,front=facade(ring[8],ring[9],ground,trim);
  // The College lawn photographs show pale blue-gray clapboard under white
  // trim, a deep white cornice and black shutters.
  const point=front.point,white='#f3f5f6',edge='#f8f8f3',frame='#fcf9eb';
  const siding='#c2ccd4',lap='#aab6bf',shutter='#1e2224';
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
  hip(4.74,23.73,.17,-8.70,47.70,1.57);
  hip(4.74,17.89,-6.9,-12.34,47.70,1.18);
  hip(23.53,34.64,2.25,-6.53,44.20,1.20);
  front.slab(-.09,4.88,.10,-7.36,43.72,'#c7c9c3');
  // The College lawn photo shows the sunroom door five risers above the
  // lawn and full ground-floor windows on the uphill end, so the ground
  // floor stands 0.8 m above the 39.62 m it once had: every sill clears
  // the 40.25 m high ground there by the 0.15 m rule. The upper row,
  // shuttered, sits behind the terrace rail and under the surveyed eave.
  const floor=40.42,upper=44.58,base='#a7a59c';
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
        if(door&&n===(count-1)/2)entrance(w,x);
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
  function localWall(l,n,r,m) {
    const a=point(l,0,n),b=point(r,0,m);
    return facade([a[0],a[2]],[b[0],b[2]],ground,trim);
  }
  for(let i=0;i<ring.length;i++) {
    const w=facade(ring[i],ring[(i+1)%ring.length],ground,trim);
    if(i===8) {
      elevation(localWall(0,0,4.85,0),true,false);
      elevation(localWall(4.85,0,23.61,0),false,false,5,true);
    } else if(i===7) {
      elevation(w,true,false,0);sunroomEnd(w);
    } else elevation(w,i===6,[0,1,9,10,11].includes(i));
    if([7,8].includes(i))for(let t=.1;t<w.length;t+=.88)lawnShrub(w,trim,t,1.05,.85,1.1+.13*Math.sin(t));
  }
  // Three windows look over the terrace from the main block's lake end.
  elevation(localWall(4.85,-7.23,4.85,0),false,false,3);
  // Three dormers on the lake slope and one on the sunroom end of the roof.
  const lo=47.84,top=48.98,hw=.71;
  for(const x of [7.6,12.35,17.1]) {
    const face=-.86,back=-2.41;
    rectangle(x-hw,x+hw,face,back,lo,top,white);
    front.rect(x-.40,x+.40,lo+.10,top-.16,'#56696f',face+.022);
    for(const k of [-1,1])front.rect(x+k*.133-.015,x+k*.133+.015,lo+.10,top-.16,edge,face+.035);
    for(const k of [.33,.5,.67])front.rect(x-.40,x+.40,lo+.10+(top-.26-lo)*k-.014,lo+.10+(top-.26-lo)*k+.014,edge,face+.035);
    rectangle(x-hw-.08,x+hw+.08,face+.10,back,top-.06,top+.07,edge);
    front.slab(x-hw-.10,x+hw+.10,face+.10,back-.07,top+.07,'#b6c7c3');
  }
  {
    const n=-4.27,face=5.6,back=7.15,side=localWall(face,n-hw,face,n+hw);
    rectangle(face,back,n+hw,n-hw,lo,top,white);
    side.rect(.19,1.23,lo+.14,top-.11,'#71858a',.022);
    side.rect(hw-.024,hw+.024,lo+.14,top-.11,edge,.035);
    front.slab(face-.10,back+.07,n+hw+.10,n-hw-.10,top+.07,'#b6c7c3');
  }
  for(const [x,n,top] of [[9.4,-6.0,51.1],[18.5,-5.6,50.7]]) {
    rectangle(x-.50,x+.50,n+.46,n-.46,48.38,top,white);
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
