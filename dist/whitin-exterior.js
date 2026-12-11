// Wellesley College, Whitin Observatory, and designLAB's restoration photographs.
// The white marble and etched mirrored glass are rendered with original artwork.
// https://www.wellesley.edu/whitin-observatory
// https://www.designlabarch.com/whitin-observatory
import * as T from './vendor/three.module.min.js';
import {Batch,seeded,lowestGround,seatedSill} from './landscape-kit.js';
import {whitinObservatoryFootprint} from './whitin-observatory-site.js';
import {createWhitinWestEntry,whitinWestApron,whitinWestBands,whitinWestFace,whitinWestFoot,
  whitinWestStation,whitinWestSteps} from './whitin-west-entry.js';

// White Georgia marble. The daylight is warm, so the stone is drawn slightly blue to read as white, not cream.
const cream='#e0e8fa',lip='#eaf0fd',shade='#b4bcc9',baseStone='#b9c0cb';
const turn=Math.PI*2;
function mirrorTexture(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const g=canvas.getContext('2d'),colors=g.createLinearGradient(0,0,0,128);
  colors.addColorStop(0,'#91a6b2');colors.addColorStop(.35,'#c1d1cc');colors.addColorStop(.7,'#8d9b89');colors.addColorStop(1,'#7b897c');
  g.fillStyle=colors;g.fillRect(0,0,512,128);
  const r=seeded(8306);
  for(let row=0;row<3;row++){
    g.fillStyle=['#7d968d','#657c73','#546762'][row];
    for(let i=0;i<41;i++){
      const x=r()*512,z=29+r()*38+row*10,rad=5+r()*10;
      for(const dx of [-512,0,512]){
        g.fillRect(x+dx-1,z,2,122-z);
        g.beginPath();g.ellipse(x+dx,z,rad,rad*(1.45+r()*.42),0,0,turn);g.fill();
      }
    }
  }
  // Toned, low-contrast tree reflections under the etched mirrored finish.
  g.fillStyle='rgba(198,211,211,.66)';g.fillRect(0,0,512,128);
  for(let i=0;i<350;i++){
    const x=Math.floor(r()*512),y=Math.floor(r()*112);
    g.fillStyle=i%2?'rgba(222,235,237,.15)':'rgba(112,138,136,.09)';
    g.fillRect(x,y,1,5+r()*19);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;return tex;
}

function wall(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz),ux=dx/n,uz=dz/n;
  // The source outline runs clockwise as seen on an east/south campus map.
  const point=(t,y,o=0)=>[a[0]+t*ux+uz*o,y,a[1]+t*uz-ux*o];
  const rect=(batch,l,r,y0,y1,col,o=.02,uv)=>batch.quad(point(l,y0,o),point(r,y0,o),point(r,y1,o),point(l,y1,o),col,uv);
  return {n,point,rect};
}

function surround(batch,face,t,y,width,height,door=false){
  const l=t-width/2,r=t+width/2,mid=y+height*.49;
  face.rect(batch,l-.11,r+.11,y-.08,y+height+.09,lip,.055);
  face.rect(batch,l-.025,r+.025,y,y+height,'#7d7c74',.077);
  face.rect(batch,l+.045,r-.045,y+.045,y+height-.045,door?'#56645d':'#405159',.088);
  const frames=door?'#87938c':'#6b706c',panes=width>1.44?4:3;
  for(let i=1;i<panes;i++){
    const x=l+i*width/panes;face.rect(batch,x-.016,x+.016,y+.045,y+height-.04,frames,.100);
  }
  for(let i=1;i<5;i++){
    const yy=y+height*i/5;face.rect(batch,l+.04,r-.04,yy-.018,yy+.018,frames,.100);
  }
  face.rect(batch,l,r,mid-.035,mid+.035,'#666963',.106);
  face.rect(batch,l-.11,r+.11,y-.11,y-.045,'#b2ac98',.122);
  if(door)face.rect(batch,r-.22,r-.194,y+.87,y+1.13,'#c4b898',.126);
}

function glassWall(skin,glass,f,y0,y1,index){
  const l=f.n,low=Math.max(y0+.30,46.35),top=y1-.11;
  f.rect(skin,0,l,y0,low,'#96968b');
  const count=Math.max(1,Math.round(l/1.19)),w=l/count;
  for(let j=0;j<count;j++){
    const a=j*w,b=a+w,u=index*.197+a/10.5,v=u+w/10.5;
    const etched=(index===77||index===79||index===0)&&j%5!==1;
    const lower=low+(top-low)*.28,upper=low+(top-low)*.77;
    for(const [y,z,tint] of [[low,lower,etched?'#c3c9c2':'#c6d1cf'],[lower,upper,etched?'#b1baba':'#d4e2d8'],[upper,top,'#c3cfd1']]){
      glass.quad(f.point(a,y,.036),f.point(b,y,.036),f.point(b,z,.036),f.point(a,z,.036),tint,
        [[u,(y-low)/(top-low)],[v,(y-low)/(top-low)],[v,(z-low)/(top-low)],[u,(z-low)/(top-low)]]);
    }
    if(!etched)for(const y of [lower,upper])f.rect(skin,a,b,y-.029,y+.029,'#838d8f',.085);
    f.rect(skin,a,a+.052,low,top,'#737e80',.082);
    f.rect(skin,a+.052,a+.072,low,top,'#bfc6c3',.088);
  }
  f.rect(skin,0,l,top,y1+.025,'#a4adae',.105);
}

// The College's daylight south-approach photograph shows the shutter leaves
// parked clear of the optical openings. This is one possible observing state.
// The long Fitz and Clark rails also stand clear of the 2021 shell returns.
function dome(batch,{x,z,radius:r,equator,opening,bearing},baseY,modern){
  const sn=Math.sin(bearing),cs=Math.cos(bearing);
  const local=(side,up,out)=>[x+side*cs+out*sn,equator+up,z-side*sn+out*cs];
  const skin=(a,t,lift=0)=>{
    const rr=r+lift;
    return local(rr*Math.sin(a)*Math.cos(t),rr*Math.sin(t),rr*Math.cos(a)*Math.cos(t));
  };
  const skirt=(a,y,rr)=>local(Math.sin(a)*rr,y-equator,Math.cos(a)*rr);
  const divisions=14,levels=[0,.10,.28,.46,.64,.82,1,1.18,1.35,1.49,Math.PI/2];
  const gap=t=>Math.asin(Math.min(.86,opening/(r*Math.cos(Math.min(t,1.35)))));
  const bearingAt=(i,t,side)=>side*(gap(t)+(Math.PI-gap(t))*i/divisions);
  // Silver-white painted metal in ribbed vertical segments.
  const finish=['#dbe5f5','#e6eefb','#d5dff0','#e8f0fc'];
  for(let i=0;i<divisions*2;i++){
    const a=turn*i/(2*divisions),b=turn*(i+1)/(2*divisions);
    const courses=[[baseY,r*(modern?.92:.98)],[equator-.20,r*.98],[equator-.14,r*1.045],
      [equator-.055,r*1.045],[equator+.015,r*1.009]];
    const colors=['#ccd0cf','#a5b0b7','#bac3c8','#e3e8e8'];
    for(let k=1;k<courses.length;k++){
      const [y0,r0]=courses[k-1],[y1,r1]=courses[k];
      batch.quad(skirt(a,y0,r0),skirt(b,y0,r0),skirt(b,y1,r1),skirt(a,y1,r1),colors[k-1]);
    }
  }
  for(let j=1;j<levels.length;j++){
    const lo=levels[j-1],hi=levels[j];
    for(const side of [-1,1])for(let k=0;k<divisions;k++){
      const a=bearingAt(k,lo,side),b=bearingAt(k+1,lo,side),c=bearingAt(k+1,hi,side),d=bearingAt(k,hi,side);
      if(j===levels.length-1)batch.tri(skin(a,lo),skin(b,lo),skin(c,hi),finish[k%4]);
      else batch.quad(skin(a,lo),skin(b,lo),skin(c,hi),skin(d,hi),finish[k%4]);
      if(k>0&&j<levels.length-1)
        batch.quad(skin(a,lo,.03),skin(a+.022*side,lo,.03),skin(d+.022*side,hi,.03),skin(d,hi,.03),'#8f9db2');
    }
    const near=(side,t,lift=0)=>skin(side*gap(t),t,lift);
    const left=near(-1,lo),right=near(1,lo),leftTop=near(-1,hi),rightTop=near(1,hi);
    if(j===1||lo>=1.35){
      // Continue the metal surface below the opening and behind its head.
      for(const side of [-1,1])batch.quad(near(side,lo),skin(0,lo),skin(0,hi),near(side,hi),'#e1e7e8');
      continue;
    }
    const inset=modern?r*.46:.30,pull=p=>[p[0]-sn*inset,p[1]-.035,p[2]-cs*inset];
    // The dark back plane sits behind the opening. Both projecting jambs have
    // real depth, so the pale running tracks change silhouette as one walks.
    batch.quad(pull(left),pull(right),pull(rightTop),pull(leftTop),j>5?'#495357':'#313a3c');
    for(const side of [-1,1]){
      const rail=(t,ox,rad)=>skin(side*(gap(t)+ox/Math.max(.28,r*Math.cos(t))),t,rad);
      batch.quad(pull(near(side,lo)),rail(lo,0,.09),rail(hi,0,.09),pull(near(side,hi)),'#526065');
      batch.quad(rail(lo,0,.09),rail(lo,.065,.09),rail(hi,.065,.09),rail(hi,0,.09),'#ccd7dd');
      if(!modern&&side===-1){
        // The parked curved leaf stands proud of the fixed shell on the
        // two historic refractor domes, alongside the running track.
        const width=opening*.92;
        batch.quad(rail(lo,.07,.12),rail(lo,width,.12),rail(hi,width,.12),rail(hi,.07,.12),'#f0f3ef');
        batch.quad(rail(lo,width,.12),rail(lo,width,.005),rail(hi,width,.005),rail(hi,width,.12),'#b5c1c5');
      }
    }
  }
  if(modern){
    // The front flap hinges outward below the southern instrument's opening.
    const rr=r*.995,hinge=(side)=>local(side*opening,.10*r,rr);
    const tip=side=>local(side*opening,.035*r,rr+r*.19);
    batch.quad(hinge(-1),hinge(1),tip(1),tip(-1),'#cad4d7');
    for(const side of [-1,1]){
      const p=tip(side),q=hinge(side);
      batch.quad(q,p,[p[0],p[1]-.07,p[2]],[q[0],q[1]-.07,q[2]],'#8e9ca3');
    }
    // The photograph sees the upper optical ring and angled supports inside
    // the larger opening, behind the flap. Only this visible end is modeled.
    const ring=(a,rad)=>local(rad*Math.cos(a),.64*r+.45*rad*Math.sin(a),
      .64*r-.89*rad*Math.sin(a));
    for(let j=0;j<20;j++){
      const a=j*turn/20,b=(j+1)*turn/20;
      batch.quad(ring(a,.39),ring(b,.39),ring(b,.328),ring(a,.328),'#cfdbde');
      batch.tri(ring(a,.328),ring(b,.328),local(0,.64*r,.64*r),'#253033');
    }
    for(const side of [-1,1]){
      const foot=side*.19,top=side*.33;
      batch.quad(local(foot-.025,.23*r,.57*r),local(foot+.025,.23*r,.57*r),
        local(top+.025,.64*r,.64*r),local(top-.025,.64*r,.64*r),'#9aa5a7');
    }
  }
}

function southDrumRibs(batch,hAt){
  const x=245.32,z=-179.38,r=2.66;
  // Narrow folded vertical flanges cast tall shadows on the light metal drum.
  for(let i=0;i<18;i++){
    const a=i*turn/18,cs=Math.cos(a),sn=Math.sin(a);
    const at=(side,rad,y)=>[x+cs*rad-sn*side,y,z+sn*rad+cs*side];
    const base=hAt(x+r*cs,z+r*sn)-.03,top=52.42;
    const profile=[[-.10,r-.04],[-.065,r+.15],[.055,r+.15],[.11,r-.04]];
    for(let j=1;j<profile.length;j++){
      const p=profile[j-1],q=profile[j];
      batch.quad(at(...p,base),at(...q,base),at(...q,top),at(...p,top),['#a5b2bc','#e0e6e6','#b9c7cf'][j-1]);
    }
  }
}

function westDoor(batch,f,{base,sill,apronHeight}){
  const {half,rail,recess,rise,head}=whitinWestSteps;
  const left=-half,right=half,back=-recess,top=sill+head;
  const point=(s,y,d=0)=>f.point(s+whitinWestStation,y,d);
  const rectangle=(a,b,y,z,col,d)=>f.rect(batch,a+whitinWestStation,b+whitinWestStation,y,z,col,d);
  const floor=(start,end,y,color)=>batch.quad(point(left,y,start),point(right,y,start),
    point(right,y,end),point(left,y,end),color);

  // Pale treads on short, cheeked steps. The upper landing continues into the bay.
  for(const {start,end,rises} of whitinWestBands){
    const y=base+rise*rises;
    floor(start,end,y,'#cfc9ba');
    rectangle(left,right,y-rise,y,'#aaa598',end);
    for(const sign of [-1,1]){
      const edge=sign*half,inside=edge-sign*.115,cap=y+.10;
      batch.quad(point(edge,y-rise,start),point(edge,y-rise,end),
        point(edge,cap,end),point(edge,cap,start),'#b9b8a8');
      batch.quad(point(edge,cap,start),point(edge,cap,end),
        point(inside,cap,end),point(inside,cap,start),'#d0cabe');
      batch.quad(point(inside,y,start),point(inside,y,end),
        point(inside,cap,end),point(inside,cap,start),'#a9a899');
      batch.quad(point(edge,y-rise,end),point(inside,y-rise,end),
        point(inside,cap,end),point(edge,cap,end),'#b8b5a6');
    }
  }
  const apron=whitinWestApron.map(([x,z],i)=>[x,i<2?base:apronHeight((i===2?1:-1)*half),z]);
  batch.quad(...apron,'#868b98');
  for(const side of [-1,1]){
    const x=side*rail,edge=side*half;
    batch.quad(point(edge,sill,0),point(edge,sill,back),point(edge,top,back),point(edge,top,0),'#abb0ab');
    for(const [d,y] of [[.065,sill],[.52,sill],[whitinWestFoot+.035,base]]){
      batch.quad(point(x-.021,y,d),point(x+.021,y,d),point(x+.021,y+.79,d),point(x-.021,y+.79,d),'#404845');
      batch.quad(point(x,y,d-.021),point(x,y,d+.021),point(x,y+.79,d+.021),point(x,y+.79,d-.021),'#444b47');
    }
    for(const [d,y,end,z] of [[.045,sill,.52,sill],[.52,sill,whitinWestFoot+.06,base]]){
      batch.quad(point(x-.024,y+.79,d),point(x+.024,y+.79,d),point(x+.024,z+.79,end),point(x-.024,z+.79,end),'#3b4542');
      batch.quad(point(x,y+.752,d),point(x,y+.79,d),point(x,z+.79,end),point(x,z+.752,end),'#353c39');
    }
  }
  floor(back,0,top,'#abb0ab');
  rectangle(left-.065,right+.065,top,top+.18,lip,.037);

  // A dark painted leaf with a glazed upper panel, narrow side grilles and
  // diamond tracery across the transom. It remains a closed exterior leaf.
  rectangle(left,right,sill,top,'#222b28',back);
  rectangle(-.58,.58,sill+.017,top-.28,'#52625d',back+.015);
  rectangle(-.48,.48,sill+.14,sill+.88,'#455650',back+.025);
  rectangle(-.46,.46,sill+1.04,top-.47,'#2b3935',back+.027);
  rectangle(.44,.53,sill+.94,sill+.979,'#b3babe',back+.041);
  const brace=(s,y,end,z,wide=.026)=>batch.quad(point(s-wide,y,back+.039),
    point(s+wide,y,back+.039),point(end+wide,z,back+.039),point(end-wide,z,back+.039),'#61706a');
  for(const [l,r,bottom,upper] of [[-.44,.44,sill+1.09,top-.51],[-1.04,-.63,sill+.19,top-.31],[.63,1.04,sill+.19,top-.31]]){
    const cells=r-l>.5?1:3;
    for(let i=0;i<cells;i++){
      const y=bottom+(upper-bottom)*i/cells,z=bottom+(upper-bottom)*(i+1)/cells;
      brace(l,y,r,z);brace(r,y,l,z);
    }
    for(const s of [l,r])rectangle(s-.027,s+.027,bottom-.02,upper+.027,'#566660',back+.033);
    for(const y of [bottom,upper])rectangle(l,r,y-.025,y+.025,'#566660',back+.033);
  }
  for(let s=-1.01;s<.9;s+=.34){
    brace(s,top-.25,s+.17,top-.08,.017);
    brace(s+.17,top-.08,s+.34,top-.25,.017);
  }
}

// The July 2017 west view counts five windows north of the recessed door and
// one south of it: [station from the south corner, width, sill]. The middle
// three are taller and share one sill band. Every head sits just under the
// cornice, whose height the surveyed ground and the photograph agree on.
export const whitinWestWindows=[[2.25,.98,48.31],[9.0,.86,48.61],[10.5,.84,48.19],
  [11.75,.84,48.19],[12.95,.84,48.19],[14.65,.90,48.61]];
export const whitinWestHead=49.98;
// A plain opening: dark frame, an upper sash of four by two small lights and
// one tall pane below, over a stone sill. Null when the sill rule drops it.
function prairieSash(batch,f,t,sill,head,width,hAt){
  const l=t-width/2,r=t+width/2;
  const seated=seatedSill(hAt,sill,head,f.point(l,sill),f.point(r,sill));
  if(seated===null)return null;
  const upper=head-.56,mid=(upper+head-.05)/2;
  f.rect(batch,l,r,seated,head,'#575a55',.06);
  f.rect(batch,l+.05,r-.05,seated+.05,head-.05,'#2d3638',.075);
  f.rect(batch,l+.04,r-.04,upper-.03,upper+.03,'#575a55',.085);
  f.rect(batch,l+.05,r-.05,mid-.012,mid+.012,'#6d716b',.085);
  for(let i=1;i<4;i++){const x=l+.05+(width-.1)*i/4;f.rect(batch,x-.012,x+.012,upper,head-.05,'#6d716b',.085);}
  return seated;
}

function stoneWall(batch,f,top,bottom,index,ground,west,hAt){
  const len=f.n;
  const left=whitinWestStation-whitinWestSteps.half,right=whitinWestStation+whitinWestSteps.half;
  const rect=(l,r,lo,hi,color,offset)=>{
    if(!west||r<=left||l>=right||hi<=west.sill||lo>=west.sill+whitinWestSteps.head){
      f.rect(batch,l,r,lo,hi,color,offset);return;
    }
    const lower=Math.max(lo,west.sill),upper=Math.min(hi,west.sill+whitinWestSteps.head);
    if(lo<lower)f.rect(batch,l,r,lo,lower,color,offset);
    if(upper<hi)f.rect(batch,l,r,upper,hi,color,offset);
    if(l<left)f.rect(batch,l,left,lower,upper,color,offset);
    if(r>right)f.rect(batch,right,r,lower,upper,color,offset);
  };
  rect(0,len,bottom,top,cream,0);
  rect(0,len,bottom,Math.min(ground+.36,top-.20),baseStone,.045);
  // Broken ashlar courses; fine half-joints avoid the dense grid of brickwork.
  let row=0;
  for(let y=46.16;y<top-.31;y+=.49,row++){
    if(y<bottom)continue;
    rect(0,len,y,y+.015,'#c9c5bc',.018);
    for(let t=(row%2===0?.45:1.20);t<len-.13;t+=1.76)rect(t,t+.015,y+.016,Math.min(y+.49,top-.3),'#cfcbc1',.019);
  }
  for(const [off,h,c,o] of [[-.32,.12,shade,.07],[-.21,.12,cream,.13],[-.08,.12,lip,.18]])f.rect(batch,-.03,len+.03,top+off,top+off+h,c,o);
  // The September 2012 south panorama shows three lights in the short link
  // between the west wing and the centre block, under its lower metal roof.
  // The July 2017 west view puts all three, narrow, wide, narrow, on the link's
  // south wall west of the glass entrance, close together; none east of it.
  for(const [t,w] of {67:[[.42,.62],[1.3,1.0],[2.18,.62]]}[index]||[])surround(batch,f,t,top-2.42,w,1.30);
  if(len<2.45&&index!==74)return;
  if(len>=2.45)for(const t of [.04,len-.35])f.rect(batch,t,t+.28,Math.min(ground+.34,top-.5),top-.2,lip,.062);
  if(index===72){
    const y=top-.01,m=len/2;
    batch.tri(f.point(-.12,y,.085),f.point(len+.12,y,.085),f.point(m,y+.43,.085),cream);
    for(const [l,r,yl,yr] of [[-.16,m,y,y+.43],[m,len+.16,y+.43,y]]){
      batch.quad(f.point(l,yl,.11),f.point(r,yr,.11),f.point(r,yr+.1,.11),f.point(l,yl+.1,.11),lip);
    }
    // Corner finials are intentionally small, based on the photographed antefixes.
    for(const t of [.08,len-.08])batch.tri(f.point(t-.09,top+.035,.13),f.point(t+.09,top+.035,.13),f.point(t,top+.24,.13),shade);
    surround(batch,f,m,top-2.77,1.13,1.70);return;
  }
  if(index===69){
    // Wellesley's current south-approach photograph shows a plain timber
    // door and a broad divided sash beneath the original Fitz/Clark dome.
    // The 2021 returns pick out the step group in front of this opening.
    const t=6.80,sill=ground+.39,doorW=1.25,half=doorW/2,head=sill+2.14;
    f.rect(batch,t-half-.105,t+half+.105,sill-.015,head+.105,lip,.048);
    f.rect(batch,t-half,t+half,sill,head,'#554b3e',.054);
    f.rect(batch,t-half+.047,t+half-.047,sill+.035,head-.045,'#775d49',.063);
    for(const side of [-1,1])f.rect(batch,t+side*.26-.13,t+side*.26+.13,sill+.26,head-.18,'#705641',.068);
    f.rect(batch,t+.41,t+.44,sill+.9,sill+1.03,'#d5c6a3',.076);
    surround(batch,f,3.61,top-2.42,1.74,1.38);
    for(let i=0;i<3;i++){
      const y=ground+.13*(i+1),out=1.02-i*.32;
      f.rect(batch,t-.86,t+.86,y-.13,y,'#bcbcb4',out);
      batch.quad(f.point(t-.86,y,out),f.point(t+.86,y,out),
        f.point(t+.86,y,out-.33),f.point(t-.86,y,out-.33),'#d1d1c7');
    }
    for(const side of [-1,1]){
      const u=t+side*.83;
      const rail=(y,out)=>batch.quad(f.point(u-.017,y+.06,out),f.point(u+.017,y+.06,out),
        f.point(u+.017,y+.82,out),f.point(u-.017,y+.82,out),'#5c6360');
      rail(ground+.13,.96);rail(sill,.12);
      batch.quad(f.point(u-.02,ground+.95,.96),f.point(u+.02,ground+.95,.96),
        f.point(u+.02,sill+.82,.12),f.point(u-.02,sill+.82,.12),'#58605c');
    }
  }else if(west){
    const sills=whitinWestWindows.map(([t,w,sill])=>[t,w,prairieSash(batch,f,t,sill,whitinWestHead,w,hAt)]);
    const band=sills.filter(([,,s])=>s!==null&&s<48.3);
    for(const [t,w,s] of sills)if(s!==null&&!band.some(b=>b[0]===t))f.rect(batch,t-w/2-.07,t+w/2+.07,s-.24,s-.18,lip,.05);
    if(band.length)f.rect(batch,band[0][0]-band[0][1]/2-.1,band.at(-1)[0]+band.at(-1)[1]/2+.1,band[0][2]-.22,band[0][2]-.16,lip,.05);
    westDoor(batch,f,west);
  }else if(index===66){
    // The July 2017 view has an aluminium storefront here, in the notch
    // beside the big dome's wing: a glazed leaf between two fixed lights,
    // under a thin flat canopy.
    const at=t=>{const p=f.point(t,0);return hAt(p[0],p[2]);},foot=Math.max(at(.4),at(len-.4))+.02;
    const head=foot+2.35,l=.36,r=len-.36,w=(r-l)/3;
    f.rect(batch,l,r,foot,head,'#4a5052',.05);
    for(let i=0;i<3;i++){
      const a=l+i*w+.05,b=l+(i+1)*w-.05;
      f.rect(batch,a,b,foot+(i===1?.03:.25),head-.05,i===1?'#3a4649':'#46565b',.065);
      if(i===1)f.rect(batch,a+.06,b-.06,foot+1.0,foot+1.05,'#a7adab',.075);
    }
    const lo=head+.22,out=.95;
    batch.quad(f.point(l-.2,lo,.03),f.point(r+.2,lo,.03),f.point(r+.2,lo,out),f.point(l-.2,lo,out),'#d6d9d7');
    f.rect(batch,l-.2,r+.2,lo-.12,lo,'#9aa1a3',out);
  }else if(index===74){
    // The architect's 2021 north view shows one narrow barred light high on
    // this short return between the big dome's wing and its north wall.
    const t=len/2,sill=seatedSill(hAt,49.0,50.1,f.point(t-.28,49.0),f.point(t+.28,49.0));
    if(sill!==null)surround(batch,f,t,sill,.56,50.1-sill);
  }else if([71,73,75].includes(index)){
    surround(batch,f,len*.5,top-2.63,len>7?1.55:1.07,len>7?1.55:1.69);
  }else if(len>4)surround(batch,f,len*.51,top-2.58,1.05,1.49);
}

export function addWhitinObservatory(scene,b,hAt){
  if(b.name!=='Whitin Observatory')return false;
  b=whitinObservatoryFootprint(b);
  const poly=b.poly,stone=new Batch(),glass=new Batch(),roof=new Batch(),metal=new Batch();
  const bottom=lowestGround(poly,hAt)-.30;
  const d=b.domes,west=createWhitinWestEntry(hAt);
  const surveyed=b.roofSurvey,vertices=[];
  for(let i=0;i<surveyed.v.length;i+=3){
    const x=surveyed.v[i]/10,z=surveyed.v[i+2]/10,y=surveyed.v[i+1]/10;
    const cap=d.find(s=>Math.hypot(s.x-x,s.z-z)<s.radius+1.48);
    vertices.push([x,cap?Math.min(y,cap===d[0]?50.83:cap===d[1]?51.16:51.74):y,z]);
  }
  for(let i=0;i<surveyed.t.length;i+=3)roof.tri(...surveyed.t.slice(i,i+3).map(j=>vertices[j]),'#a6a8a1');
  for(let i=0;i<poly.length;i++){
    const f=wall(poly[i],poly[(i+1)%poly.length]);
    const p=f.point(f.n*.5,0),ground=hAt(p[0],p[2]);
    if(i>=9&&i<=61){
      f.rect(stone,0,f.n,bottom,52.46,'#d6dfe3',0);
      f.rect(stone,0,f.n,52.31,52.48,'#b6c1c6',.04);
    }else if(i<=5||i>=76){
      glassWall(stone,glass,f,bottom,i>=76&&i<=78?52.40:51.14,i);
    }else{
      const top=i>=68?50.85:i===64?50.54:50.91;
      stoneWall(stone,f,top,bottom,i,ground,i===whitinWestFace?west:null,hAt);
    }
  }
  southDrumRibs(metal,hAt);
  [50.68,51.12,52.41].forEach((y,i)=>dome(metal,d[i],y,i===2));
  const s=stone.mesh(scene);s.name='Whitin · white marble wings and etched-glass framing';
  const g=glass.mesh(scene,mirrorTexture());g.name='Whitin · etched mirrored classroom wings';
  const r=roof.mesh(scene);r.name='Whitin · surveyed lower roofs';r.userData.walkableRoof=true;
  const m=metal.mesh(scene);m.name='Whitin · three ribbed domes and raised shutters';m.userData.walkableRoof=true;
  return true;
}
