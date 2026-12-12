// Exterior studies from the College's October 2017 housing photographs. The
// survey roof and outline remain the architectural reference for each model.
import {addSurveyRoof,addSurveyWalls,surveyEaves} from './survey-roof.js';
import {cedarGabledEntry} from './cedar-gabled-site.js';
import {addStoneDavisSteps} from './stone-davis-exterior.js';
import {stoneDavisThreshold} from './stone-davis-site.js';
import {stoneDavisOriel as orielSite} from './stone-davis-oriel-site.js';
import {addMungerCourt} from './munger-court.js';
import {addLakeHouseEastEntry,addLakeHouseEntry} from './lake-house-entry.js';
import {lakeHouseEntry} from './lake-house-entry-site.js';
import {lakeHouseEastWall,lakeHouseEastStation,createLakeHouseEastApproach} from './lake-house-east-site.js';
import {addMungerNorthDoor,addMungerNorthGable,mungerNorthEdge,mungerNorthGableHalf,mungerNorthStation,mungerNorthWallSurvey} from './munger-north-entry.js';
import {seeded,lowestGround,seatedSill} from './landscape-kit.js';
import {dowerPorch,dowerPorchBase} from './dower-porch-site.js';
import {createInsteadPorch,insteadWall,insteadStation,insteadPoint,insteadPorch,insteadTreadBands,insteadStairFoot,insteadRailOffset,insteadWalkRow,insteadWalkDepths} from './instead-porch-site.js';
import {homesteadRoofSurvey} from './homestead-roof.js';
import {casaPorch,casaReturn,casaReturnHeight,insteadSill,lakeSouth,frenchStairBay,frenchGardenPorches,dowerNorthPorch} from './residence-projections-site.js';
import {mcafeeCanopy,mcafeeCanopyWall,mcafeeCourtPoint,mcafeePierStations} from './mcafee-court-site.js';

const types=new Map([[50,'lake'],[52,'munger'],[66,'stoneDavis'],[68,'homestead'],[70,'dower'],[72,'east'],[81,'casa'],[215,'french'],[229,'cedar']]);
const color={lake:'#b28572',munger:'#ac6d54',stoneDavis:'#a26e5b',east:'#b87e60',
  homestead:'#c3bdb0',dower:'#d9d9cf',casa:'#d6ddc9',french:'#e4dac1',cedar:'#946e53'};
const freemanEast={from:137.6,to:154.0};
// Homestead stations along its north side (edge 0) and courtyard side (edge 10), Google Earth 3D:
// the window column under the north cross gable, the box dormer, and the gable over the oriel (edge 5).
const homesteadGable=3.3,homesteadBox=3.6,homesteadOriel=2.5;
const cottage=new Set(['homestead','dower','casa','french','cedar']);
// The French House front door faces Dover Road: on the long north-east wall, this far from the corner where the wing projects.
export const frenchDoor=2.3;
// The north-west shed dormer (Google Earth 3D, points pinned by hovering): station on the
// north-west end, width, depth in from it, head, and the pitch that puts its roof at the 54 m
// Earth reads 1.5 m further back.
export const frenchShed={t:4.9,w:3.5,d:5.0,hi:53.6,pitch:.25,lights:4};

function face(poly,i,sign){
  const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  const tX=dx/len,tZ=dz/len,nX=tZ*sign,nZ=-tX*sign;
  const pt=(t,y,d=0)=>[a[0]+t*tX+d*nX,y,a[1]+t*tZ+d*nZ];
  const rect=(batch,l,r,lo,hi,d,tone)=>batch.quad(pt(l,lo,d),pt(r,lo,d),pt(r,hi,d),pt(l,hi,d),tone);
  return {len,pt,rect};
}

export function createResidenceExteriors(geo,hAt,{bricks,trim,roofs,gothicWindows,roundWindows,plainWindows}){
  const records=new Map([...types].filter(([i])=>geo.buildings[i]).map(([i,kind])=>[geo.buildings[i],kind]));
  const topAt=(fn,p)=>fn(p[0],p[2],-Infinity);
  function glass(f,t,y,w,h,cols,{frame='#d5d1bc',pane='#70878a',divider=false}={}){
    const l=t-w/2,r=t+w/2;
    const sill=seatedSill(hAt,y,y+h,f.pt(l,y),f.pt(r,y)),rail=y+h*.52;
    if(sill===null)return;
    h-=sill-y;y=sill;
    f.rect(trim,l-.065,r+.065,y-.065,y+h+.065,.092,frame);
    f.rect(trim,l,r,y,y+h,.112,pane);
    for(let c=1;c<cols;c++){
      const x=l+w*c/cols;f.rect(trim,x-.025,x+.025,y,y+h,.12,frame);
    }
    if(divider&&rail>y+.1)f.rect(trim,l,r,rail-.025,rail+.025,.121,frame);
  }
  function door(f,t,y,width,tone,frame='#d6ccb2'){
    f.rect(trim,t-width/2-.19,t+width/2+.19,y,y+2.38,.11,frame);
    f.rect(trim,t-width/2,t+width/2,y+.035,y+2.23,.14,tone);
    f.rect(trim,t-width*.31,t+width*.31,y+1.04,y+1.90,.15,'#5c7571');
    f.rect(trim,t+width*.30,t+width*.34,y+.85,y+1.01,.158,'#b8aa83');
  }
  // top: the batch its top goes into, when that is walked on (weather.js).
  function box(f,t,depth,w,d,lo,hi,tone,top=trim){
    const l=t-w/2,r=t+w/2,a=depth-d/2,b=depth+d/2;
    f.rect(trim,l,r,lo,hi,b,tone);f.rect(trim,l,r,lo,hi,a,tone);
    for(const u of [l,r])trim.quad(f.pt(u,lo,a),f.pt(u,lo,b),f.pt(u,hi,b),f.pt(u,hi,a),tone);
    top.quad(f.pt(l,hi,a),f.pt(l,hi,b),f.pt(r,hi,b),f.pt(r,hi,a),tone);
  }
  // Height of the surveyed roof mesh at a point (null outside it).
  function roofSampler(survey){
    const P=[],T=survey.t;for(let i=0;i<survey.v.length;i+=3)P.push([survey.v[i]/10,survey.v[i+1]/10,survey.v[i+2]/10]);
    return (x,z)=>{
      let best=null;
      for(let i=0;i<T.length;i+=3){
        const a=P[T[i]],b=P[T[i+1]],c=P[T[i+2]],d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(!d)continue;
        const l1=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,l2=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,l3=1-l1-l2;
        if(l1>=-1e-6&&l2>=-1e-6&&l3>=-1e-6){const y=l1*a[1]+l2*b[1]+l3*c[1];if(best===null||y>best)best=y;}
      }
      return best;
    };
  }
  // A gabled dormer standing on the surveyed roof slope behind face f at
  // station t: a front of height h set back from the wall head (.3 m unless set), cheeks
  // running back until the slope rises over them, and a gable roof whose
  // ridge dies into the slope. Nothing is drawn where the slope is too flat.
  function dormer(f,t,w,h,{front='#e3ddd0',roof='#5f625c',frame='#e8e4d8',pane='#5f6d6c',lights=2,ridge=.75,set=.3}={}){
    const at=(u,d)=>{const p=f.pt(u,0,-d);return f.roofAt(p[0],p[2]);};
    const lo=at(t,set);if(lo===null)return;
    const hi=lo+h,find=(u,y)=>{for(let d=set;d<set+5.7;d+=.1){const r=at(u,d);if(r===null)return null;if(r>=y)return d;}return null;};
    const dR=find(t,hi+ridge);if(dR===null||dR>set+4.2)return;
    const P=(u,y,d)=>f.pt(u,y,-d),both=(a,b,c,d,col)=>{trim.quad(a,b,c,d,col);trim.quad(d,c,b,a,col);},
      tri2=(a,b,c,col)=>{trim.tri(a,b,c,col);trim.tri(c,b,a,col);};
    both(P(t-w/2,lo-.1,set),P(t+w/2,lo-.1,set),P(t+w/2,hi,set),P(t-w/2,hi,set),front);
    tri2(P(t-w/2,hi,set),P(t+w/2,hi,set),P(t,hi+ridge,set),front);
    for(const u of [t-w/2,t+w/2]){const dE=find(u,hi)??dR;tri2(P(u,lo-.1,set),P(u,hi,set),P(u,hi,dE),front);}
    for(const side of [-1,1]){
      const u=t+side*(w/2+.12),dE=find(t+side*w/2,hi)??dR;
      both(P(u,hi-.08,set-.12),P(t,hi+ridge+.02,set-.12),P(t,hi+ridge+.02,dR),P(u,hi-.08,dE),roof);
    }
    const face2={pt:(u,y,d=0)=>f.pt(u,y,d-set),rect:(batch,l,r,a,b,d,c)=>f.rect(batch,l,r,a,b,d-set,c)};
    glass(face2,t,lo+.18,w-.5,h-.42,lights,{frame,pane});
  }
  // A shed dormer standing d metres in on the roof: its front rises to hi and its roof climbs
  // back at pitch until it meets the slope behind. Its cheeks and back follow the roof under
  // them, so a side that runs out over a lower roof is closed down to it.
  function shedDormer(f,t,w,d,hi,{pitch=.25,front='#e4dac1',roof='#6b6054',frame='#595448',pane='#5f6d6c',lights=3}={}){
    const at=(u,e)=>{const p=f.pt(u,0,-e);return f.roofAt(p[0],p[2]);},ends=[t-w/2,t+w/2],top=e=>hi+pitch*(e-d);
    const foot=[...ends,t].map(u=>at(u,d));if(foot.includes(null))return;
    const lo=Math.min(...foot)-.1;if(lo>hi-1)return;
    const meet=u=>{for(let e=d;e<d+4.5;e+=.1){const r=at(u,e);if(r===null)return null;if(r>=top(e))return e;}return null;};
    const backs=[...ends,t].map(meet);if(backs[2]===null)return;
    const back=Math.max(...backs.filter(e=>e!==null)),under=(u,e)=>Math.min(at(u,e)??lo,top(e))-.05;
    const P=(u,y,e)=>f.pt(u,y,-e),both=(a,b,c,q,col)=>{trim.quad(a,b,c,q,col);trim.quad(q,c,b,a,col);};
    both(P(ends[0],lo,d),P(ends[1],lo,d),P(ends[1],hi,d),P(ends[0],hi,d),front);
    const n=Math.max(1,Math.ceil((back-d)/.5)),depth=k=>d+(back-d)*k/n;
    for(const u of ends)for(let k=0;k<n;k++){
      const e0=depth(k),e1=depth(k+1),b0=under(u,e0),b1=under(u,e1);
      if(b0<top(e0)-.06||b1<top(e1)-.06)both(P(u,b0,e0),P(u,b1,e1),P(u,top(e1),e1),P(u,top(e0),e0),front);
    }
    for(const [a,b] of [[ends[0],t],[t,ends[1]]]){
      const ba=under(a,back),bb=under(b,back);
      if(ba<top(back)-.06||bb<top(back)-.06)both(P(a,ba,back),P(b,bb,back),P(b,top(back),back),P(a,top(back),back),front);
    }
    both(P(ends[0]-.12,hi+.04,d-.15),P(ends[1]+.12,hi+.04,d-.15),P(ends[1]+.12,top(back+.3)+.04,back+.3),P(ends[0]-.12,top(back+.3)+.04,back+.3),roof);
    const face={pt:(u,y,e=0)=>f.pt(u,y,e-d),rect:(batch,l,r,a,b,e,c)=>f.rect(batch,l,r,a,b,e-d,c)};
    face.rect(trim,ends[0]-.12,ends[1]+.12,hi-.06,hi+.06,.14,frame);
    const h=Math.min(1.2,hi-lo-.65);
    if(h>.5)glass(face,t,hi-.3-h,w-.6,h,lights,{frame,pane});
  }
  // A brick wall gable rising off the eave, coped, with a short roof running back into the slope.
  function wallGable(f,t,w,rise,wall,{coping='#bbb7a7',roof='#6d7373'}={}){
    const at=(u,e)=>{const p=f.pt(u,0,-e);return f.roofAt(p[0],p[2]);};
    const y0=f.wallTop(t,w)-.05,peak=y0+rise,face=.06,back=-.3,cap=.095;
    let ridge=null;for(let e=.3;e<4.5;e+=.1){const r=at(t,e);if(r===null)break;if(r>=peak){ridge=e;break;}}
    if(ridge===null)return;
    const P=(u,y,e)=>f.pt(u,y,e),l=t-w/2,r=t+w/2;
    bricks.tri(P(l,y0,face),P(r,y0,face),P(t,peak,face),wall);
    bricks.tri(P(r,y0,back),P(l,y0,back),P(t,peak,back),wall);
    for(const [a,b] of [[l,t],[t,r]]){
      const ya=a===t?peak:y0,yb=b===t?peak:y0;
      trim.quad(P(a,ya,face+.055),P(b,yb,face+.055),P(b,yb+cap,face+.055),P(a,ya+cap,face+.055),coping);
      trim.quad(P(a,ya+cap,face+.055),P(b,yb+cap,face+.055),P(b,yb+cap,back-.035),P(a,ya+cap,back-.035),'#d0ccbb');
    }
    for(const side of [-1,1]){
      const u=t+side*(w/2+.1);
      trim.quad(P(u,y0-.02,back),P(t,peak+.02,back),P(t,peak+.02,-ridge),P(u,y0-.02,-.8),roof);
      trim.quad(P(u,y0-.02,-.8),P(t,peak+.02,-ridge),P(t,peak+.02,back),P(u,y0-.02,back),roof);
    }
  }
  // French House's round stair bay: a stucco drum from below the lawn to its eave, a cone roof
  // leaning on the wall, and the photograph's two small stair lights, one a floor.
  function stairBay(f,floor){
    const {t,d,r,eave,apex}=frenchStairBay,end=2.25,n=12,tone=color.french;
    const at=a=>[t+r*Math.sin(a),d+r*Math.cos(a)],P=(u,y,e)=>f.pt(u,y,e);
    const g=Math.min(...Array.from({length:n+1},(_,k)=>{const [u,e]=at(-end+2*end*k/n),p=f.pt(u,0,e);return hAt(p[0],p[2]);}))-.3;
    for(let k=0;k<n;k++){
      const [u0,e0]=at(-end+2*end*k/n),[u1,e1]=at(-end+2*end*(k+1)/n);
      trim.quad(P(u0,g,e0),P(u1,g,e1),P(u1,eave,e1),P(u0,eave,e0),tone);
      const [v0,f0]=[t+(r+.18)*Math.sin(-end+2*end*k/n),d+(r+.18)*Math.cos(-end+2*end*k/n)],[v1,f1]=[t+(r+.18)*Math.sin(-end+2*end*(k+1)/n),d+(r+.18)*Math.cos(-end+2*end*(k+1)/n)];
      trim.tri(P(v0,eave-.05,f0),P(v1,eave-.05,f1),P(t,apex,d),'#6b6054');trim.tri(P(t,apex,d),P(v1,eave-.05,f1),P(v0,eave-.05,f0),'#6b6054');
    }
    // The lights face the drive just to the south-east of the bay's middle.
    const a=.45,face={pt:(u,y,e=0)=>{const [c,q]=at(a);return f.pt(c+u*Math.cos(a)+e*Math.sin(a),y,q-u*Math.sin(a)+e*Math.cos(a));}};
    face.rect=(batch,l,rr,lo,hi,e,c)=>batch.quad(face.pt(l,lo,e),face.pt(rr,lo,e),face.pt(rr,hi,e),face.pt(l,hi,e),c);
    for(const y of [floor+1.85,floor+4.55])glass(face,0,y,.45,.7,1,{frame:'#595448',pane:'#5f6d6c'});
  }
  // A flat porch roof on posts, from the laser returns; the deck, where one is given, is an
  // upper floor with a low rail.
  function flatPorch(f,{from,to,depth,top,posts,deck},floor){
    const tone='#77705d',fascia='#655740',s=frenchGardenPorches.post;
    box(f,(from+to)/2,depth/2,to-from,depth,top-.3,top,fascia);
    for(const t of posts){const p=f.pt(t,0,depth-.2);box(f,t,depth-.2,s,s,hAt(p[0],p[2])-.2,top-.3,tone);}
    if(deck){
      box(f,(from+to)/2,depth/2,to-from,depth,deck-.25,deck,fascia);
      box(f,(from+to)/2,depth-.08,to-from,.08,deck+.85,deck+.95,tone);
    }
  }
  // Dower's back porch at the north end of the east wing: a lean-to roof on two posts over a door.
  function dowerBackPorch(f,floor){
    const {from,to,depth,high,low,post}=dowerNorthPorch,P=(u,y,e)=>f.pt(u,y,e);
    trim.quad(P(from-.1,high,0),P(to+.1,high,0),P(to+.1,low,depth+.1),P(from-.1,low,depth+.1),'#6d6a62');
    trim.quad(P(from-.1,low,depth+.1),P(to+.1,low,depth+.1),P(to+.1,high,0),P(from-.1,high,0),'#6d6a62');
    f.rect(trim,from-.1,to+.1,low-.2,low,depth+.1,'#e3e2d4');
    for(const t of [from+.15,to-.15]){const p=f.pt(t,0,depth-.15);box(f,t,depth-.15,post,post,hAt(p[0],p[2])-.2,low-.02+(high-low)*.15/depth,'#e3e2d4');}
    door(f,(from+to)/2,floor+.05,1.0,'#5a6158','#e3e2d4');
  }
  function lakeSouthEnd(f){
    const {chimney:c,entry:e,dormer:dm}=lakeSouth,ground=(u,d)=>{const p=f.pt(u,0,d);return hAt(p[0],p[2]);};
    const P=(u,y,d)=>f.pt(u,y,d),both=(a,b,q,r,col)=>{trim.quad(a,b,q,r,col);trim.quad(r,q,b,a,col);};
    // The stack: brick from below the lawn to its surveyed top, with a stone cap.
    const g=Math.min(...[c.from,c.to].flatMap(u=>[0,c.depth].map(d=>ground(u,d))))-.3;
    const brick=(a,b,q,r,u0,u1)=>bricks.quad(a,b,q,r,color.lake,[[u0/3.5,g/3.5],[u1/3.5,g/3.5],[u1/3.5,c.top/3.5],[u0/3.5,c.top/3.5]]);
    brick(P(c.from,g,c.depth),P(c.to,g,c.depth),P(c.to,c.top,c.depth),P(c.from,c.top,c.depth),c.from,c.to);
    brick(P(c.from,g,0),P(c.from,g,c.depth),P(c.from,c.top,c.depth),P(c.from,c.top,0),0,c.depth);
    brick(P(c.to,g,c.depth),P(c.to,g,0),P(c.to,c.top,0),P(c.to,c.top,c.depth),0,c.depth);
    box(f,(c.from+c.to)/2,c.depth/2,c.to-c.from+.14,c.depth+.14,c.top,c.top+.14,'#c9bea6');
    // The door under the hood, its frame head just under the hood's eave.
    const y=Math.min(e.eave-2.45,Math.max(ground(e.t-.6,.3),ground(e.t+.6,.3))+.1);
    door(f,e.t,y,1.1,'#56605a');
    const l=e.t-e.w/2,r=e.t+e.w/2;
    for(const [a,b] of [[l,e.t],[e.t,r]]){
      const ya=a===e.t?e.ridge:e.eave,yb=b===e.t?e.ridge:e.eave;
      both(P(a,ya,0),P(b,yb,0),P(b,yb,e.depth),P(a,ya,e.depth),'#5d5a52');
    }
    both(P(l,e.eave-.18,e.depth),P(r,e.eave-.18,e.depth),P(r,e.eave,e.depth),P(l,e.eave,e.depth),'#d8d0bd');
    trim.tri(P(l,e.eave,e.depth),P(e.t,e.ridge,e.depth),P(r,e.eave,e.depth),'#d8d0bd');
    trim.tri(P(r,e.eave,e.depth),P(e.t,e.ridge,e.depth),P(l,e.eave,e.depth),'#d8d0bd');
    // No view shows what carries the hood; it is drawn on deep brackets at the wall.
    for(const u of [l+.12,r-.12]){
      trim.tri(P(u,e.eave-1.0,.02),P(u,e.eave-.02,.02),P(u,e.eave-.02,.9),'#d8d0bd');
      trim.tri(P(u,e.eave-.02,.9),P(u,e.eave-.02,.02),P(u,e.eave-1.0,.02),'#d8d0bd');
    }
    const lo=(()=>{const p=f.pt(dm.t,0,-dm.set);return f.roofAt(p[0],p[2]);})();
    if(lo!==null)dormer(f,dm.t,dm.w,dm.eave-lo,{front:'#a77d6a',roof:'#5d5a52',ridge:dm.ridge-dm.eave,set:dm.set});
  }
  function shrub(f,t,y,depth,w,h,random){
    const n=7,base=[],middle=[],top=f.pt(t,y+h,depth);
    for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n,r=.84+random()*.24;
      base.push(f.pt(t+Math.cos(a)*w*.72,y+.025,depth+Math.sin(a)*w*.45));
      middle.push(f.pt(t+Math.cos(a)*w*r,y+h*(.43+random()*.25),depth+Math.sin(a)*w*.57*r));
    }
    const greens=['#677d50','#6e8052','#566e45','#758458','#5c744a'];
    for(let j=0;j<n;j++){
      const k=(j+1)%n,tone=greens[Math.floor(random()*greens.length)];
      trim.quad(base[j],base[k],middle[k],middle[j],tone);trim.tri(middle[j],middle[k],top,tone);
    }
  }
  function insteadEntry(f){
    const {base,threshold,footway}=createInsteadPorch(hAt);
    const {half,landing,rise}=insteadPorch,t=insteadStation;
    const pale='#e5e0d5',step='#bdb8ac',fascia='#d8d3c8';
    const point=(s,y,d)=>f.pt(t+s,y,d);
    for(const band of insteadTreadBands){
      const top=base+band.rises*rise;
      box(f,t,(band.start+band.end)*.5,half*2,band.end-band.start,base-.16,top,step,trim.part('pavement'));
      f.rect(trim,t-half,t+half,top-.038,top,band.end+.003,pale);
    }
    const rows=insteadWalkDepths.map(d=>{
      const [left,right]=insteadWalkRow(d);
      return Array.from({length:7},(_,i)=>{
        const s=left+(right-left)*i/6,[x,z]=insteadPoint(s,d);
        return [x,footway(x,z,d),z];
      });
    });
    for(let j=1;j<rows.length;j++)for(let i=1;i<rows[j].length;i++)
      trim.part('pavement').quad(rows[j-1][i-1],rows[j][i-1],rows[j][i],rows[j-1][i],'#4e4b45');

    door(f,t,threshold,1.05,'#303831',pale);
    const roofBack=threshold+2.71,roofFront=threshold+2.53,overhang=1.17,lip=1.14;
    trim.quad(point(-overhang,roofBack,0),point(-overhang,roofFront,lip),
      point(overhang,roofFront,lip),point(overhang,roofBack,0),'#585b56');
    f.rect(trim,t-overhang,t+overhang,roofFront-.12,roofFront,lip,fascia);
    for(const side of [-1,1]){
      box(f,t+side*.91,.95,.095,.10,threshold,roofFront-.07,pale);
      const s=side*insteadRailOffset;
      const capAt=d=>threshold+.79-Math.max(0,d-landing)*(4*rise/(insteadStairFoot-landing));
      for(const d of [.22,landing,insteadStairFoot+.045]){
        const bottom=d<=landing?threshold:base;
        box(f,t+s,d,.091,.094,bottom-.035,capAt(d)+.055,pale);
      }
      for(const [a,b] of [[.22,landing],[landing,insteadStairFoot+.045]]){
        trim.quad(point(s-.038,capAt(a),a),point(s-.038,capAt(b),b),
          point(s+.038,capAt(b),b),point(s+.038,capAt(a),a),pale);
        for(const edge of [-.038,.038])trim.quad(point(s+edge,capAt(a)-.075,a),
          point(s+edge,capAt(b)-.075,b),point(s+edge,capAt(b),b),point(s+edge,capAt(a),a),pale);
        for(let d=a+.14;d<b-.06;d+=.15){
          const level=d<=landing?threshold:base+insteadTreadBands.find(row=>d<row.end).rises*rise;
          box(f,t+s,d,.037,.044,level-.015,capAt(d)-.06,pale);
        }
      }
    }
    // The projecting sash bay to the left of the porch has its own trim
    // and brackets. Keep the measured roof and the two wing footprints.
    const bay=t-2.46,lo=threshold+2.10,hi=lo+1.68;
    box(f,bay,.32,1.72,.68,lo-.12,hi+.12,fascia);
    for(const side of [-1,1]){
      const u=bay+side*.60;
      trim.tri(f.pt(u-.046,lo-.12,.60),f.pt(u-.046,lo-.57,.025),f.pt(u-.046,lo-.12,.025),pale);
      trim.tri(f.pt(u+.046,lo-.12,.60),f.pt(u+.046,lo-.57,.025),f.pt(u+.046,lo-.12,.025),pale);
    }
    for(const j of [-1,0,1]){
      const u=bay+j*.50;
      f.rect(trim,u-.204,u+.204,lo+.05,hi-.06,.668,'#627476');
      f.rect(trim,u-.204,u+.204,lo+.71,lo+.75,.679,pale);
    }
    for(const [y,w] of [[lo-.10,1.86],[hi+.06,1.89]])box(f,bay,.34,w,.77,y,y+.10,pale);
    trim.tri(f.pt(bay-.99,hi+.17,.72),f.pt(bay+.99,hi+.17,.72),f.pt(bay,hi+.78,.72),pale);
    trim.quad(f.pt(bay-1.02,hi+.20,.76),f.pt(bay,hi+.84,.76),
      f.pt(bay,hi+.84,-.02),f.pt(bay-1.02,hi+.20,-.02),'#666963');
    trim.quad(f.pt(bay,hi+.84,.76),f.pt(bay+1.02,hi+.20,.76),
      f.pt(bay+1.02,hi+.20,-.02),f.pt(bay,hi+.84,-.02),'#666963');

  }
  // On the College Club side, the 2017 photograph shows four paired sash
  // windows above a paneled knee wall and a low lattice skirt.
  function insteadSunroom(f,floor){
    const ivory='#e8e4d8',shadow='#6c6b61',pane='#586c70';
    const left=.12,right=f.len-.12,bay=(right-left)/4;
    const panel=(l,r,b,t,depth,tone)=>f.rect(trim,l,r,floor+b,floor+t,depth,tone);
    panel(left,right,.025,.48,.08,shadow);
    for(const direction of [-1,1]){
      for(let start=left-.45;start<=right+.45;start+=.20){
        const lo=Math.max(left,start),hi=Math.min(right,start+.45);
        if(hi-lo<.025)continue;
        const y=x=>floor+.025+(direction>0?x-start:.45-x+start);
        trim.quad(f.pt(lo,y(lo),.092),f.pt(hi,y(hi),.092),
          f.pt(hi,y(hi)+.033,.092),f.pt(lo,y(lo)+.033,.092),ivory);
      }
    }
    panel(left,right,.48,2.71,.083,ivory);
    for(let i=0;i<4;i++){
      const l=left+i*bay+.13,r=left+(i+1)*bay-.13,mid=(l+r)/2;
      panel(l,r,.57,1.12,.095,'#a9a69a');
      for(let t=l+.09;t<r;t+=.15)panel(t-.016,t+.016,.57,1.12,.103,ivory);
      for(const [a,b] of [[l,mid-.035],[mid+.035,r]]){
        panel(a,b,1.20,2.59,.101,pane);
        panel((a+b)/2-.013,(a+b)/2+.013,1.20,2.59,.11,ivory);
        for(let row=1;row<5;row++){
          const rail=1.20+1.39*row/5;
          panel(a,b,rail-.014,rail+.014,.112,ivory);
        }
      }
    }
    box(f,f.len/2,.09,f.len,.25,floor+2.67,floor+2.82,ivory);
    box(f,f.len/2,.09,f.len+.10,.34,floor+2.82,floor+2.89,'#665f53');
  }
  function house(f,i,kind,floor,top){
    const isFrench=kind==='french',cover=kind==='casa'||kind==='homestead',horiz=kind==='homestead'||kind==='casa'||kind==='dower';
    // Narrow horizontal clapboards with a modest bevel and shadow line.
    const sidingTop=f.sidingTop;
    if(horiz)for(let y=floor+.18;y<sidingTop-.16;y+=.19){
      const tone={homestead:'#a8a599',dower:'#bec1b9',casa:'#b4bcaa'}[kind];
      f.rect(trim,0,f.len,y,y+.010,.026,tone);
    }
    for(const t of [.05,f.len-.05])f.rect(trim,t-.048,t+.048,floor-.13,f.sidingTop-.18,.038,isFrench?'#a59982':'#e1ded0');
    const n=Math.floor((f.len+.45)/(isFrench?3.7:2.86)),levels=kind==='dower'?3:2,step=kind==='dower'?2.54:kind==='casa'?2.9:2.85;
    // Casa Cervantes (College photograph, 2017): the porch stands three risers
    // over the walk and the front gable has one shuttered window upstairs.
    const base=kind==='homestead'?37.43:kind==='dower'?39.41:kind==='french'?44.87:48.92;
    // Homestead's two west gables (College photograph, 2017) each show a pair
    // of shuttered windows upstairs and one attic window, centred on the peak.
    const peakOf=()=>{let peak=f.len/2;for(let t=.5;t<f.len-.5;t+=.1)if(f.wallTop(t,.1)>f.wallTop(peak,.1))peak=t;return peak;};
    if(kind==='homestead'&&(i===3||i===7)){
      const peak=peakOf();
      const shutters=(t,y,w,h)=>{for(const side of [-1,1]){const x=t+side*(w*.5+.19);f.rect(trim,x-.16,x+.16,y-.02,y+h+.02,.078,'#384f46');}};
      for(const [t,y,w,h] of [[peak-1.4,base+.78+step,.92,1.51],[peak+1.4,base+.78+step,.92,1.51],[peak,base+.78+2*step-.55,.78,1.0]]){
        if(y+h>f.wallTop(t,w+.5)-.17)continue;
        shutters(t,y,w,h);glass(f,t,y,w,h,3,{frame:'#e3e2d4',divider:true});
      }
    }
    // Dower's west gable (College photograph, 2017): beside the porch two
    // windows a floor toward the south corner and one beyond the door, then
    // a closely paired centre and two outer windows on the top floor.
    if(kind==='dower'&&i===7){
      const peak=peakOf(),door=dowerPorch.center;
      for(const [k,t] of [[0,peak-6.2],[0,peak-2.9],[0,door+2.9],[1,peak-6.2],[1,peak-2.9],[1,door+2.9],
        [2,peak-3.2],[2,peak-.75],[2,peak+.75],[2,peak+3.2]]){
        const y=base+.78+k*step;
        if(y+1.51>f.wallTop(t,1.42)-.17)continue;
        glass(f,t,y,.92,1.51,3,{frame:'#e3e2d4',divider:true});
      }
    }
    for(let j=0;j<n;j++){
      // Homestead from Google Earth's 3D view: one window column under the north
      // cross gable, and the courtyard window centred under the box dormer.
      const moved=kind==='homestead'?{0:[homesteadGable,false],10:[homesteadBox]}[i]?.[j]:undefined;
      if(moved===false)continue;
      for(let k=0;k<levels;k++){
        if(kind==='dower'&&i===7)break;
        const gable=kind==='casa'&&i===7&&k===1,t=gable?f.len/2:moved??(j+.5)*f.len/n;
        if(gable&&j)continue;
        // The Dower photo shows two rows below the side eaves. Its upper
        // floor sill sits lower than the former uniform 2.54 m spacing.
        const y=base+.78+k*step-(kind==='dower'&&i===6&&k===1?.53:0),h=isFrench?1.31:1.51,w=isFrench?1.28:.92;
        if(y+h>f.wallTop(t,w+.5)-.17||y+.45<floor)continue;
        if(isFrench&&i===4&&!k&&Math.abs(t-(f.len-frenchDoor))<2.1)continue;
        if(isFrench&&i===frenchStairBay.wall&&Math.abs(t-frenchStairBay.t)<frenchStairBay.r+w/2)continue;
        if(kind==='dower'&&i===dowerNorthPorch.wall&&!k&&Math.abs(t-(dowerNorthPorch.from+dowerNorthPorch.to)/2)<.85+w/2)continue;
        if(kind==='homestead'&&i===7&&k===0)continue;
        if(kind==='homestead'&&(i===3||i===7)&&k===1)continue;
        if(kind==='homestead'&&i===insteadWall&&Math.abs(t-(insteadStation-(k?2.46:0)))<1.38)continue;
        if(cover)for(const side of [-1,1]){
          const x=t+side*(w*.5+.19);f.rect(trim,x-.16,x+.16,y-.02,y+h+.02,.078,kind==='casa'?'#435b4a':'#384f46');
        }
        glass(f,t,y,w,h,isFrench?2:3,{frame:isFrench?'#595448':'#e3e2d4',divider:true});
      }
    }
    if(kind==='casa'&&i===7){
      const t=f.len*.5,w=casaPorch.half*2;
      const bottom=Math.min(...casaPorch.plan.map(p=>hAt(...p)))-.28;
      box(f,t,.68,w,1.40,bottom,floor+casaPorch.rise,'#b5b39f');
      const {start,end,width,breakAt}=casaReturn;
      const stone=(u,d)=>f.pt(t+u,casaReturnHeight(u,d,hAt),d);
      for(const [a,b] of [[0,breakAt],[breakAt,width]]){
        trim.quad(stone(start,a),stone(end,a),stone(end,b),stone(start,b),'#b5b39f');
        trim.quad(stone(end,a),f.pt(t+end,bottom,a),f.pt(t+end,bottom,b),stone(end,b),'#948f7f');
      }
      trim.quad(stone(start,width),stone(end,width),f.pt(t+end,bottom,width),f.pt(t+start,bottom,width),'#948f7f');
      box(f,t,.76,w+.12,1.66,floor+2.45,floor+2.66,'#727766');
      for(const a of [-1,1])box(f,t+a*(w*.5-.15),1.36,.13,.16,floor+.23,floor+2.46,'#d7d9c5');
      door(f,t,floor+.22,1.22,'#677b65');
    }
    if(kind==='french'&&i===4){
      const t=f.len-frenchDoor;
      box(f,t,.78,3.9,1.69,floor+2.36,floor+2.64,'#655740');
      for(const a of [-1,1])box(f,t+a*1.72,1.5,.15,.15,floor-.04,floor+2.42,'#77705d');
      door(f,t,floor+.05,1.37,'#897154');
    }
    // French House attic lights: the 2025 Dover Road panorama shows two small
    // diamond-paned windows high in the east cross gable, and the College's
    // 2017 drive photograph one under the peak of the big north gable. They
    // sit on the surveyed peak, which is lower than the photographed one.
    if(isFrench&&(i===0||i===4)){
      const peak=peakOf(),lights=i===0?[[peak-.7,50.7,.56,.62],[peak+.7,50.7,.56,.62]]:[[peak+.4,51.3,1.0,1.1]];
      for(const [t,y,w,h] of lights){
        if(y+h>f.wallTop(t,w+.5)-.17)continue;
        glass(f,t,y,w,h,i===0?1:2,{frame:'#595448',pane:'#5f6d6c'});
        // Lead cames run corner to corner across the small diamond-paned lights.
        if(i===0)for(const [y0,y1] of [[y,y+h],[y+h,y]]){
          const a=f.pt(t-w/2,y0,.125),b=f.pt(t+w/2,y1,.125);
          trim.quad(a,b,[b[0],b[1]+.03,b[2]],[a[0],a[1]+.03,a[2]],'#595448');
        }
      }
    }
    // The drive photograph shows a dormer with paired lights on the north
    // wing's roof, between the porch and the round stair bay; the 2025 Dover
    // Road panorama, which sees its front, puts it about 3.1 m wide.
    if(isFrench&&i===4){
      // The wing roof climbs about 1 m a metre behind the wall head (survey section).
      const t=13.8,w=3.1,lo=Math.max(...[-1,0,1].map(k=>f.wallTop(t+k,.1)))-.05,hi=lo+1.6,back=2.0,roofHi=hi+.3,tone='#e4dac1',roof='#6b6054';
      const P=(x,y,d)=>f.pt(x,y,-d);
      const both=(a,b,c,d,col)=>{trim.quad(a,b,c,d,col);trim.quad(d,c,b,a,col);};
      both(P(t-w/2,lo,.3),P(t+w/2,lo,.3),P(t+w/2,hi,.3),P(t-w/2,hi,.3),tone);
      for(const x of [t-w/2,t+w/2]){
        trim.tri(P(x,lo,.3),P(x,hi,.3),P(x,hi,back),tone);trim.tri(P(x,hi,back),P(x,hi,.3),P(x,lo,.3),tone);
      }
      both(P(t-w/2-.12,hi+.04,.12),P(t+w/2+.12,hi+.04,.12),P(t+w/2+.12,roofHi,back+.4),P(t-w/2-.12,roofHi,back+.4),roof);
      const front={pt:(x,y,d=0)=>f.pt(x,y,d-.3),rect:(batch,l,r,a,b,d,c)=>f.rect(batch,l,r,a,b,d-.3,c)};
      front.rect(trim,t-w/2-.12,t+w/2+.12,hi-.06,hi+.06,.14,'#595448');
      glass(front,t,lo+.32,2.4,.98,4,{frame:'#595448',pane:'#5f6d6c'});
    }
    // Google Earth's 3D view (June 2022): a wide shed dormer on the slope that climbs from the
    // north-west end, facing the carriage house.
    if(isFrench&&i===3)shedDormer(f,frenchShed.t,frenchShed.w,frenchShed.d,frenchShed.hi,{pitch:frenchShed.pitch,lights:frenchShed.lights});
    if(isFrench&&i===frenchStairBay.wall)stairBay(f,floor);
    if(isFrench&&i===frenchGardenPorches.wall)for(const p of frenchGardenPorches.porches)flatPorch(f,p,floor);
    if(kind==='dower'&&i===dowerNorthPorch.wall)dowerBackPorch(f,floor);
    // Google Earth's 3D view (June 2022), its points pinned by hovering them and reading the
    // coordinates Earth gives: two small dormers on the north slope, one on the north block's
    // courtyard slope, two on the south block's south slope, and a wide box dormer of two
    // windows looking north over the courtyard. Stations are read off the coarse mesh, to about
    // a metre. They stand on the house's own roof (homestead-roof.js). The College photograph
    // shows one window high in the gable over the oriel bay on the link's west face.
    if(kind==='homestead'){
      const look={front:color.homestead,roof:'#5f625c',frame:'#e3e2d4',pane:'#5f6d6c'},small=t=>dormer(f,t,1.4,1.4,look);
      ({0:()=>{small(9.3);small(15.5);},8:()=>{small(3.9);small(10.2);},12:()=>small(4.9),
        10:()=>dormer(f,homesteadBox,2.4,1.3,{...look,lights:4,ridge:.2}),
        [insteadWall]:()=>glass(f,homesteadOriel,base+.78+2*step-.55,.72,.9,2,{frame:'#e3e2d4',divider:true}),
        // The east gable of the south block: Earth's view past the tree shows a window high in it.
        9:()=>{const t=peakOf(),y=base+.78+2*step-.55;if(y+1.0<f.wallTop(t,1.28)-.17)glass(f,t,y,.78,1.0,3,{frame:'#e3e2d4',divider:true});}})[i]?.();
    }
    if(kind==='homestead'&&i===insteadWall)insteadEntry(f);
    if(kind==='homestead'&&i===7)insteadSunroom(f,floor);
    if(kind==='homestead'&&i===3){
      const t=f.len*.5,w=insteadSill.half*2;
      box(f,t,.40,w,.86,floor-.25,floor+insteadSill.rise,'#b9b5a6');
      box(f,t,.40,w+.14,.98,floor+2.66,floor+2.88,'#e3dfd0');
      for(let j=0;j<4;j++){
        const cx=t+w*((j+.5)/4-.5);
        glass(f,cx,floor+.56,w/4-.12,1.89,2,{divider:true});
      }
    }
    if(kind==='dower'&&i===7){
      // The College ground view shows a narrow arched attic light immediately
      // below the gable peak. Position and size are estimated from the image.
      const x=f.len*.50, aw=.58, top=f.wallTop(x,aw), lo=top-1.08, spring=lo+.60;
      f.rect(trim,x-aw/2-.06,x+aw/2+.06,lo-.06,spring,.09,'#e6e5d8');
      f.rect(trim,x-aw/2,x+aw/2,lo,spring,.105,'#657875');
      for(let k=0;k<12;k++){
        const arc=(j,r,d)=>f.pt(x+r*Math.cos(Math.PI*j/12),spring+r*Math.sin(Math.PI*j/12),d);
        trim.tri(f.pt(x,spring,.105),arc(k,aw/2,.105),arc(k+1,aw/2,.105),'#657875');
        trim.quad(arc(k,aw/2,.11),arc(k,(aw/2)+.06,.11),arc(k+1,(aw/2)+.06,.11),arc(k+1,aw/2,.11),'#e6e5d8');
      }
      const {center:t,from,to,width:w,depth,stairWidth,rise}=dowerPorch,white='#e9e9dd',m=(from+to)/2;
      const floor=dowerPorchBase(hAt);
      // The College's 2017 Dower photo shows a deep upper balcony carried by
      // posts from just south of the door to the north corner, an open lower
      // entry under the gable peak and two short steps from the approach.
      // The deck runs to the north corner, where the lawn falls away: its
      // skirt reaches the lowest ground just outside its edges.
      const skirt=Math.min(floor-.04,...[[from-.08,.3],[from-.08,depth-.1],[to+.08,.3],[to+.08,depth-.1],
        ...[0,.25,.5,.75,1].map(q=>[from+q*w,depth+.08])].filter(([u])=>Math.abs(u-t)>stairWidth/2+.1)
        .map(([u,d])=>{const p=f.pt(u,0,d);return hAt(p[0],p[2])-.06;}));
      box(f,m,depth/2,w,depth,skirt,floor+rise,'#bcbdb4',trim.part('sheltered'));
      box(f,m,depth/2,w,depth,floor+2.64,floor+2.88,'#e6e3d5');
      box(f,t,depth+.22,stairWidth,.44,floor-.04,floor+rise*.5,'#b5b5a9');
      box(f,t,depth+.66,stairWidth,.44,floor-.04,floor+.035,'#b2b2a6');
      const gap=[t-stairWidth/2-.10,t+stairWidth/2+.10];
      for(const x of [gap[0],gap[1],...Array.from({length:2},(_,k)=>gap[1]+(k+1)*(to-.14-gap[1])/3)])
        box(f,x,depth-.11,.15,.16,floor+rise,floor+2.66,white);
      for(const [a,edge] of [[-1,from+.14],[1,to-.14]]){
        box(f,edge,depth-.11,.17,.18,floor+rise,floor+3.75,white);
        box(f,edge,1.16,.14,2.2,floor+2.90,floor+3.68,white);
        box(f,edge,1.17,.19,2.24,floor+3.64,floor+3.77,white);
        // A low side guard keeps the open lower landing legible from oblique views.
        box(f,edge,.86,.11,1.70,floor+rise+.72,floor+rise+.83,white);
        for(let d=.20;d<1.83;d+=.38)box(f,edge,d,.085,.085,floor+rise,floor+rise+.75,white);
        const railLeft=a<0?from+.16:gap[1],railRight=a<0?gap[0]:to-.16;
        box(f,(railLeft+railRight)/2,depth-.10,Math.abs(railRight-railLeft),.11,floor+rise+.71,floor+rise+.82,white);
        for(let x=Math.min(railLeft,railRight)+.08;x<Math.max(railLeft,railRight);x+=.34)
          box(f,x,depth-.10,.075,.09,floor+rise,floor+rise+.74,white);
      }
      // Fine vertical white balusters and cap across the upper balcony.
      const front=depth-.10;
      for(let x=from+.30;x<to-.20;x+=.37)box(f,x,front,.075,.10,floor+2.88,floor+3.67,white);
      box(f,m,front,w,.16,floor+3.62,floor+3.76,white);
      box(f,m,front,w,.10,floor+3.16,floor+3.23,'#dedfd5');
      door(f,t,floor+rise,1.09,'#aa4e3b');door(f,t,floor+2.9,.96,'#b34c36');
    }
    if(f.len>6 && ((kind==='casa'&&i===7)||(kind==='homestead'&&i===3)||(kind==='dower'&&i===7)||(kind==='french'&&i===5))){
      const r=seeded(341+i);
      for(const a of [-1,1]){
        if(kind==='casa'){
          // Keep the uphill return open and root each shrub on its side of the slope.
          const u=a*(casaPorch.half+.95),d=a>0?2.22:.95;
          shrub(f,f.len/2+u,hAt(...casaPorch.point(u,d))-.12,d,.72,.92,r);
        }else shrub(f,f.len*(.5+a*.39),floor,.95,1.13,1.08,r);
      }
    }
  }
  function cedar(f,i,floor){
    // Wellesley assessor, 672 Washington Street (parcel 138-6). The shingle
    // courses and pale green screened porch are visible in the parcel photo.
    const random=seeded(371+i),level=45.56,frame='#e0dcd0';
    const bays=Math.ceil(f.len/1.7),width=f.len/bays;
    for(let k=0;k<bays;k++){
      const l=k*width,r=l+width,top=f.wallTop((l+r)/2,width);
      for(let y=level-.10,row=0;y<top-.20;y+=.192,row++){
        f.rect(trim,l,r,y,y+.013,.028,row%3===1?'#795e4a':'#86654f');
        if(i===1||i===5||i===6){
          const offset=(row%2)*.17;
          for(let t=l+.12+offset;t<r-.01;t+=.29+random()*.20)f.rect(trim,t-.006,t+.006,y+.024,y+.167,.029,'#876950');
        }
      }
    }
    if(i===2||i===3||i===4){
      if(i!==3)return;
      // The assessor photo shows the porch above three shallow steps. The
      // old floor was below the current terrain; this rise is photo-estimated.
      const lo=level+.67,head=level+2.98;
      box(f,f.len/2,.14,f.len+.17,.65,head,head+.14,'#826c56');
      f.rect(trim,.07,f.len-.07,lo,head,.10,'#9d9f83');
      for(const [l,r]of [[.18,1.39],[1.52,2.70],[2.84,3.52]]){
        f.rect(trim,l,r,lo+.55,head-.13,.13,'#576657');
        f.rect(trim,l,r,lo+.98,lo+1.025,.141,'#a6a58c');
      }
      const t=f.len-.85;
      f.rect(trim,t-.60,t+.60,lo,head-.10,.15,'#646c59');
      for(const a of [-1,1]){const c=t+a*.27;f.rect(trim,c-.24,c+.24,lo+1.0,head-.22,.16,'#4d6052');f.rect(trim,c-.23,c+.23,lo+.14,lo+.87,.16,'#858e77');}
      return;
    }
    const n=Math.floor((f.len+.49)/3.04);
    for(let j=0;j<n;j++){
      const t=(j+.5)*f.len/n,top=f.wallTop(t,1.03);
      for(const lo of [level+.66,level+3.26]){
        if(lo+1.23>top-.24||lo+.40<floor)continue;
        // The street-facing gabled entrance has a grouped upper light and
        // canopy instead of the generic evenly spaced windows.
        if(i===1&&Math.abs(t-f.len*.5)<(lo>level+2?3.5:2.0))continue;
        glass(f,t,lo,.85,1.21,2,{frame,pane:'#74867c',divider:true});
      }
      if(top>level+6.10&&j===Math.floor(n/2))glass(f,t,level+5.48,.49,.52,2,{frame,pane:'#858b7b'});
    }
    if(i===1){
      // 2012 road panorama and assessor image: the separate low gabled
      // entrance lies on the long wall beyond the screened porch. The exact
      // station and dimensions are estimated; it is not a mapped portal.
      const {center:t,width:w,front,pierWidth,pierDepth}=cedarGabledEntry,base=Math.max(level+.14,floor+.12),head=level+2.48;
      glass(f,t,level+3.30,4.65,1.08,5,{frame,pane:'#74867c',divider:true});
      box(f,t,.26,4.95,.56,level+4.40,level+4.55,'#6e6b62');
      door(f,t,base,1.08,'#565c51',frame);
      for(const side of [-1,1])box(f,t+side*(w/2-.18),front-.15,pierWidth,pierDepth,base-.04,head,'#94705d');
      box(f,t,front/2,w+.24,front+.20,head-.12,head+.05,'#81796e');
      trim.tri(f.pt(t-w/2-.12,head+.02,front),f.pt(t+w/2+.12,head+.02,front),f.pt(t,head+.73,front),'#84694f');
      trim.quad(f.pt(t-w/2-.20,head+.03,front+.08),f.pt(t,head+.76,front+.08),
        f.pt(t,head+.76,-.07),f.pt(t-w/2-.20,head+.03,-.07),'#6b6761');
      trim.quad(f.pt(t,head+.76,front+.08),f.pt(t+w/2+.20,head+.03,front+.08),
        f.pt(t+w/2+.20,head+.03,-.07),f.pt(t,head+.76,-.07),'#6b6761');
    }
    if(i===1)for(const t of [.19,.32,.67,.84])shrub(f,t*f.len,level-.21,.72,.54+random()*.40,.44+random()*.33,random);
  }
  function eastWing(f,i,floor,top){
    // The three residence slabs have horizontal sliding lights. The lower
    // links are one-storey glazed rooms with pale frames and eaves.
    if(top<53.0){
      if(i===50)return; // The court side of this link is an open colonnade.
      if(f.len<3.4)return;
      const lower=Math.max(floor+.24,top-3.20),n=Math.max(1,Math.ceil(f.len/2.96));
      if(top-.44<=lower+.45)return;
      // Each light's head follows the measured wall top over its own width:
      // on a sloping eave the middle of the wall stands higher than its ends.
      for(let j=0;j<n;j++){
        const l=j*f.len/n,r=(j+1)*f.len/n,head=Math.min(top,f.wallTop((l+r)/2,r-l))-.44;
        if(head>lower+.45)glass(f,(l+r)/2,lower,r-l-.15,head-lower,2,{frame:'#dbd7c9',pane:'#6d8583'});
      }
      const fascia=Math.min(top,f.sidingTop);
      f.rect(trim,0,f.len,fascia-.46,fascia-.23,.12,'#b7afa0');return;
    }
    if(f.evenEaves)f.rect(trim,0,f.len,top-.13,top+.015,.075,'#635e51');
    // College photographs of 20 October 2017: four brick storeys of about
    // 2.6 m stand on a taller ground storey of fieldstone and glass. Freeman
    // and Bates have tall three-light sash, McAfee (1961) low two-light sash.
    const east=i>=30&&i<=50,base=east?47.0:43.07,band=east?49.8:46.5;
    const sill=k=>band+(east?1.6:1.7)+(k-1)*2.6,h=east?1.2:1.62;
    const tower=i===22||i===23||i===24;
    if(!tower&&!east){
      f.rect(trim,0,f.len,floor-.6,band-.12,.05,'#8f877a');
      f.rect(trim,0,f.len,band-.12,band+.1,.07,'#d3cec1');
    }
    if(tower){
      // Bates's east stair block: a column of stair lights between the
      // floors on its south face and one low ribbon on each floor of its
      // east face, the lowest about 2 m over the lawn.
      const lights=(t,y,w,hh,n)=>glass(f,t,y,w,hh,n,{frame:'#deded0',pane:'#6a8791'});
      if(i===22){
        for(let k=0;k<6;k++)lights(2.0,band-1.1+k*2.6,1.35,.95,2);
        lights(2.0,band+13.25,2.3,1.1,4);
      }
      if(i===23)for(let k=0;k<5;k++)lights(5.6,band+.1+k*2.6,3.2,.55,4);
      return;
    }
    if(f.len<9)return;
    // Bates's east front: a blank bay at the south corner, then six bays.
    const stations=i===21?Array.from({length:6},(_,j)=>(1.16+j)*f.len/6.66):null;
    const n=stations?6:Math.max(1,Math.floor((f.len+.25)/3.94));
    if(i===21)glass(f,stations[0]/2,band-.7,stations[0]-1.6,.58,4,{frame:'#deded0',pane:'#6a8791'});
    for(let j=0;j<n;j++){
      const t=stations?stations[j]:(j+.5)*f.len/n,bay=stations?4.74:f.len/n;
      for(let k=0;k<5;k++){
        const y=k?sill(k):base+.35,hh=k?h:band-.15-y;
        if(y+hh-.4<floor||y+hh>f.wallTop(t,2.68)-.24)continue;
        if(k===0&&(f.len>18||east)){
          glass(f,t,y,Math.min(bay-.16,3.66),hh,3,{pane:'#73867e'});
        }else if(k===0)glass(f,t,band-.7,Math.min(bay-.38,2.64),.58,3,{frame:'#deded0',pane:'#6a8791'});
        else glass(f,t,y,Math.min(bay-.38,2.64),h,3,{frame:'#deded0',pane:j%5?'#6a8791':'#82979d'});
      }
    }
    if(i===5||i===15||i===49){
      const r=seeded(901+i);
      for(let t=2;t<f.len-1;t+=4.1+2*r())shrub(f,t,floor,.91,1.20,.68+r()*.44,r);
    }
  }
  function stoneDavisWindow(f,t,y,width,height,lights){
    const left=t-width/2,right=t+width/2,pitch=width/lights;
    const sill=seatedSill(hAt,y,y+height,f.pt(left,y),f.pt(right,y));
    if(sill===null)return;
    height-=sill-y;y=sill;
    f.rect(trim,left-.11,right+.11,y-.12,y+height+.11,.093,'#bfb5a1');
    for(let i=0;i<lights;i++){
      const from=left+pitch*i+.051,to=from+pitch-.102;
      f.rect(trim,from,to,y,y+height,.118,i%2?'#677975':'#70837e');
      for(const bar of [.34,.68])f.rect(trim,from,to,y+height*bar-.015,y+height*bar+.015,.128,'#9d9c8b');
    }
    f.rect(trim,left-.17,right+.17,y-.115,y-.025,.151,'#d1c7b0');
    f.rect(trim,left-.12,right+.12,y+height+.04,y+height+.13,.139,'#d1c7b0');
  }
  function hall(f,i,kind,floor,top){
    if(f.len<1.6)return;
    const lake=kind==='lake',munger=kind==='munger',mungerNorth=munger&&i===mungerNorthEdge;
    // Munger (1933): the masonry and court photographs show three storeys of
    // sash about 2.9 m apart over the court and Central Street, with bays near
    // 3.7 m; the wings add a cut-stone storey below where the lawn falls south.
    const step=lake?2.98:munger?2.9:3.12,n=Math.max(1,Math.round(f.len/(lake?3.1:munger?3.7:4.72)));
    const westLake=lake&&i===lakeHouseEntry.wall,eastLake=lake&&i===lakeHouseEastWall,southLake=lake&&i===lakeSouth.wall;
    const base=lake?40.35:munger?43.29:44.05,portal=kind==='stoneDavis'&&i===2,stoneDavisRoad=kind==='stoneDavis'&&[1,3,4,5].includes(i),
      // College Road panorama: a two-storey battlemented oriel west of the entrance (station estimated from the view),
      // about 1.2 m deep; its collision block shares the stations in stone-davis-oriel-site.js.
      stoneDavisOriel=kind==='stoneDavis'&&i===orielSite.wall?orielSite:null,tDoor=f.len*(5.13/11.2);
    // Google Earth's 3D view (June 2022) of the whole Central Street front: three bays under
    // the centre gable, then four a side about 4.7 m apart, the first 7.6 m from the door.
    const stations=mungerNorth?[-1,1].flatMap(side=>Array.from({length:8},(_,m)=>mungerNorthStation+side*(7.6+m*4.7)))
      .filter(t=>t>1&&t<f.len-1)
      // Lake House's north end (Commons, 2006): two windows a row, the east third blank brick.
      :lake&&i===0?[2.05,8.5]:Array.from({length:n},(_,j)=>(j+.5)*f.len/n);
    if(munger&&top>floor+2)f.rect(trim,0,f.len,floor-.6,Math.min(45.75,top-1),.035,'#bdb7a8');
    for(const t of stations){
      for(let k=0;k<(munger?4:5);k++){
        const y=base+.51+k*step,h=lake&&k===0?2.19:munger?1.55:2.06;
        if(y+h>f.wallTop(t,lake||munger?1.3:2.24)-.34||y+.55<floor)continue;
        if(portal&&Math.abs(t-tDoor)<3.85)continue;
        if(stoneDavisOriel&&k<2&&t>stoneDavisOriel.from-1.2&&t<stoneDavisOriel.to+1.2)continue;
        if(mungerNorth&&Math.abs(t-mungerNorthStation)<mungerNorthGableHalf+.55)continue;
        if(westLake&&k<=1&&Math.abs(t-lakeHouseEntry.center)<1.79)continue;
        if(eastLake&&Math.abs(t-lakeHouseEastStation-1.10)<4.86&&k>=1)continue;
        if(southLake){
          const {chimney:c,entry:e}=lakeSouth,half=k===0?.76:.54;
          if(Math.abs(t-(c.from+c.to)/2)<(c.to-c.from)/2+half+.05||k<=1&&Math.abs(t-e.t)<e.w/2+half)continue;
        }
        // On the rising drive, the east facade's first visible row is k=1.
        // The College's road photograph shows round-headed sash on this row.
        // A raised sill crops the pane's texture from below, so its head keeps its shape.
        const sash=(batch,w,d)=>{
          const l=t-w/2,r=t+w/2,sill=seatedSill(hAt,y,y+h,f.pt(l,y),f.pt(r,y)),v=(sill-y)/h;
          if(sill!==null)batch.quad(f.pt(l,sill,d),f.pt(r,sill,d),f.pt(r,y+h,d),f.pt(l,y+h,d),'#ffffff',[[0,v],[1,v],[1,1],[0,1]]);
        };
        // Both photographed lake-house fronts, the lake side (College, 2017) and
        // the north end (Commons, 2006), have round-headed ground-floor sash.
        if(lake&&k===0&&(i===0||i===3))sash(roundWindows,1.18,.11);
        else if(lake&&k===0)sash(gothicWindows,1.52,.11);
        else if(eastLake&&k===1)sash(roundWindows,1.18,.11);
        // College court photograph (2017): the three middle ground-floor bays of
        // the court front's projecting centre are glazed French doors.
        else if(munger&&i===15&&k===1&&Math.abs(t-f.len/2)<f.len*.3){
          const lo=floor+.04,hi=y+h,frame='#e6e1d3';
          f.rect(trim,t-.70,t+.70,lo,hi+.08,.06,frame);
          for(const s of [-1,1]){
            const c=t+s*.33;
            f.rect(trim,c-.29,c+.29,lo+.06,hi-.04,.075,'#5d6f70');
            for(let r=1;r<6;r++){const v=lo+.06+(hi-lo-.1)*r/6;f.rect(trim,c-.29,c+.29,v-.018,v+.018,.085,frame);}
            f.rect(trim,c-.015,c+.015,lo+.06,hi-.04,.085,frame);
          }
          f.rect(trim,t-.72,t+.72,lo-.02,lo+.05,.11,'#cfc8b6');
        }
        else if(munger||lake)sash(plainWindows,munger?1.25:1.08,.072);
        // College Road panorama (July 2017): either side of the entrance the
        // road front has groups of five narrow leaded lights, not broad sash.
        else if(stoneDavisRoad)stoneDavisWindow(f,t,y+.3,Math.min(f.len/n-.30,2.4),1.55,5);
        else stoneDavisWindow(f,t,y,Math.min(f.len/n-.30,2.24),h,3);
      }
    }
    // Gabled dormers: seven over every other bay on the lake front (College,
    // 2017) and six along the drive front (Commons, 2006).
    if(lake&&i===3)stations.filter((_,j)=>j%2===1).forEach(t=>dormer(f,t,1.6,1.5,{front:'#a77d6a',roof:'#5d5a52'}));
    if(lake&&i===1)for(let k=0;k<6;k++)dormer(f,(k+.5)*f.len/6,1.6,1.5,{front:'#a77d6a',roof:'#5d5a52'});
    if(stoneDavisOriel){
      const {from,to,depth,top}=stoneDavisOriel,m=(from+to)/2,w=to-from,stone='#c9bea6';
      const g=Math.min(...[from,to].flatMap(u=>[0,depth].map(d=>{const p=f.pt(u,0,d);return hAt(p[0],p[2]);})))-.3;
      const brick=(a,b,c,d,u0,u1)=>bricks.quad(a,b,c,d,color.stoneDavis,[[u0/3.5,g/3.5],[u1/3.5,g/3.5],[u1/3.5,top/3.5],[u0/3.5,top/3.5]]);
      brick(f.pt(from,g,depth),f.pt(to,g,depth),f.pt(to,top,depth),f.pt(from,top,depth),from,to);
      brick(f.pt(from,g,0),f.pt(from,g,depth),f.pt(from,top,depth),f.pt(from,top,0),0,depth);
      brick(f.pt(to,g,depth),f.pt(to,g,0),f.pt(to,top,0),f.pt(to,top,depth),0,depth);
      box(f,m,depth/2,w+.12,depth+.12,top,top+.12,stone);
      for(const u of [from+.07,to-.07])box(f,u,depth-.07,.16,.16,g,top,stone);
      for(let x=from+.16;x<to-.1;x+=.62)box(f,x,depth-.03,.30,.22,top+.12,top+.56,stone);
      for(let d=depth-.65;d>.2;d-=.62)for(const u of [from+.08,to-.08])box(f,u,d,.22,.30,top+.12,top+.56,stone);
      const out={pt:(u,y,d=0)=>f.pt(u,y,d+depth),rect:(b,l,r,a,c,d,col)=>f.rect(b,l,r,a,c,d+depth,col)};
      for(let k=0;k<2;k++)stoneDavisWindow(out,m,base+.51+k*step+.3,3.4,1.55,7);
      out.rect(trim,from,to,base+.51+step-.32,base+.51+step-.2,.03,stone);
    }
    // College Road panorama: a tall gabled wall dormer and two small dormers on the west wing's roof.
    if(kind==='stoneDavis'&&i===3){
      const look={front:color.stoneDavis,roof:'#5b5650',frame:'#bfb5a1',pane:'#677975'};
      dormer(f,6.0,1.5,1.4,look);dormer(f,9.6,2.2,2.3,{...look,lights:3,ridge:1.1});dormer(f,11.2,1.4,1.4,look);
    }
    // Google Earth's 3D view (June 2022) of the lake side, the one face no photograph reaches:
    // along the curved south front, gabled wall dormers over the stacked bays, small dormers
    // between them and one broader gable. Stations are read off the coarse mesh, about 1 m.
    if(kind==='stoneDavis'&&i>=12&&i<=15){
      const look={front:color.stoneDavis,roof:'#5b5650',frame:'#bfb5a1',pane:'#677975'};
      const small=t=>dormer(f,t,1.4,1.4,look),tall=t=>dormer(f,t,2.2,2.3,{...look,lights:3,ridge:1.1});
      ({12:()=>small(6.9),13:()=>{tall(.9);small(3.6);tall(6.5);small(9.6);},
        14:()=>{dormer(f,2.4,3.0,2.5,{...look,lights:3,ridge:1.5});small(9.4);},
        15:()=>{small(1.7);tall(4.1);small(7.9);}})[i]();
    }
    const frieze=lake?'#615c50':munger?'#dad3bf':'#b5a18d';
    if(f.evenEaves)f.rect(trim,0,f.len,top-.23,top-.06,.072,frieze);
    if(westLake){
      f.rect(trim,0,f.len,38.0,40.41,.055,'#c7bfad');
      f.rect(trim,0,f.len,40.41,40.54,.081,'#cfc8b6');
      addLakeHouseEntry(trim,hAt);
    }
    if(southLake)lakeSouthEnd(f);
    if(eastLake){
      const {sill}=createLakeHouseEastApproach(hAt);
      const window=(u,y,w,h,panes)=>glass(f,lakeHouseEastStation+u,sill+y,w,h,panes,{pane:'#718781',divider:true});
      // The glazed leaf has a single sash stacked above it. The wider
      // three-light group lies south on each floor, beyond the porch edge.
      for(const [u,w,panes] of [[-2.70,1.09,2],[2.90,2.44,3],[5.25,1.08,2]]){
        window(u,.61+(panes===3?.22:0),w,1.55,panes);
        window(u,3.56+(panes===3?.22:0),w,1.55,panes);
      }
      window(0,3.56,1.12,1.61,2);
      addLakeHouseEastEntry(trim,hAt);
      f.rect(trim,0,f.len,base+.19,base+.38,.095,'#c9bca0');
    }
    if(portal){
      const y=stoneDavisThreshold;
      box(f,tDoor,.045,2.72,.30,y,y+2.76,'#cfc5ae');
      box(f,tDoor,.15,2.82,.24,y+2.62,y+2.82,'#c3b79c');
      f.rect(trim,tDoor-1.10,tDoor+1.10,y+.035,y+2.48,.202,'#57574b');
      f.rect(trim,tDoor-1.01,tDoor+1.01,y+.04,y+2.33,.214,'#343e35');
      for(const a of [-1,1]){
        const t=tDoor+a*.50;
        for(const b of [-1,1]){
          const c=t+b*.19;
          f.rect(trim,c-.16,c+.16,y+.96,y+1.96,.230,'#6c7771');
          f.rect(trim,c-.16,c+.16,y+1.42,y+1.46,.239,'#454c42');
        }
        const side=tDoor+a*1.98;
        stoneDavisWindow(f,side,y+.46,.54,1.71,1);
        box(f,tDoor+a*2.65,.19,.16,.18,y+2.13,y+2.60,'#5e6357');
      }
      for(let j=-3;j<=3;j++){
        const c=tDoor+j*.275;
        f.rect(trim,c-.11,c+.11,y+2.08,y+2.25,.229,'#8b9589');
      }
      // Street View from College Road (July 2017): over the door a tall
      // mullioned stair light, three rows of paired three-light windows and a
      // four-light window in the brick gable the surveyed rim already draws.
      stoneDavisWindow(f,tDoor,46.3,2.1,1.7,4);
      for(const y of [49.3,51.3,53.3])stoneDavisWindow(f,tDoor,y,2.7,1.15,6);
      stoneDavisWindow(f,tDoor,55.4,2.0,1.3,4);
    }
    if(mungerNorth){
      addMungerNorthDoor(trim,hAt);
      addMungerNorthGable(bricks,trim,plainWindows,color.munger);
      // Google Earth's 3D view (June 2022): a small coped gable over each end bay of the front,
      // about 5 m wide and rising some 2.8 m off the eave; the hipped roof runs on behind them.
      for(const side of [-1,1])wallGable(f,mungerNorthStation+side*(7.6+3*4.7),5.2,2.8,color.munger);
    }
    if(munger&&(i===5||i===15)){
      const r=seeded(47+i);
      if(i===15)for(const a of [.18,.84])shrub(f,f.len*a,floor,1.18,1.63,1.36,r);
      for(const a of [.16,.85])box(f,f.len*a,-.48,1.14,.97,top-.55,top+(i===5?2.13:2.61),'#976550');
    }
  }
  return b=>{
    const kind=records.get(b);
    if(!kind||!b.roofSurvey)return false;
    if(kind==='munger')addMungerCourt(trim,hAt);
    if(kind==='stoneDavis')addStoneDavisSteps(trim,hAt);
    const poly=b.poly,survey=kind==='homestead'?homesteadRoofSurvey(b.roofSurvey,poly):b.roofSurvey,ground=lowestGround(poly,hAt)-.46;
    const eave=surveyEaves(survey),isCottage=cottage.has(kind);
    const mcafee=b===geo.buildings[72];
    addSurveyWalls(isCottage?trim:bricks,trim,kind==='munger'?mungerNorthWallSurvey(survey):survey,ground,color[kind],isCottage?'#c5bcaa':'#a69a88',mcafee?mcafeeCanopyWall:undefined);
    const roofColor=kind==='cedar'?'#806f61':kind==='french'?'#6b6054':kind==='east'?'#6f7066':'#6d7373';
    if(kind==='east'){
      // Freeman's east wall over the Bates dining pavilion: the laser mesh
      // slants it across 2.5 m. Only there is it stood upright, so it can
      // carry the windows the College photograph shows above the pavilion.
      const inside=k=>[0,1,2].every(j=>{const v=survey.t[k+j]*3,x=survey.v[v]/10,z=survey.v[v+2]/10;return x>386&&x<394&&z>freemanEast.from&&z<freemanEast.to;});
      const split=[[],[]];
      for(let k=0;k<survey.t.length;k+=3)split[inside(k)?1:0].push(survey.t[k],survey.t[k+1],survey.t[k+2]);
      addSurveyRoof(roofs,{...survey,t:split[0]},roofColor);
      // A face left steep after the step stays with the roof, so every surveyed roof triangle is still drawn there.
      const wall={tri:(a,b,c)=>roofs.tri(a,b,c,roofColor),quad:(...q)=>bricks.quad(...q)};
      addSurveyRoof(roofs,{...survey,t:split[1]},roofColor,{wall,color:color.east});
      // A plane face over the ragged step, with the brick rows that clear the pavilion roof.
      const f=face([[389.5,freemanEast.from],[390.05,153.8]],0,1),lo=47.4,hi=58.55;
      bricks.quad(f.pt(0,lo),f.pt(f.len,lo),f.pt(f.len,hi),f.pt(0,hi),color.east,
        [[0,lo/3.5],[f.len/3.5,lo/3.5],[f.len/3.5,hi/3.5],[0,hi/3.5]]);
      for(const t of [2.0,5.9,9.8,13.7])for(const y of [50.8,53.4,56.0])
        glass(f,t,y,2.64,1.62,3,{frame:'#deded0',pane:'#6a8791'});
    }else addSurveyRoof(roofs,survey,roofColor);
    if(mcafee){
      // The measured roof stays in place. Its court wall becomes a sheltered
      // walk on the pale, narrow piers seen in the College photograph.
      const point=(u,y,d=0)=>{const [x,z]=mcafeeCourtPoint(u,d);return [x,y,z];};
      const span=Math.hypot(mcafeeCanopy.b[0]-mcafeeCanopy.a[0],mcafeeCanopy.b[1]-mcafeeCanopy.a[1]);
      const strip=(u0,u1,d0,d1,lo,hi,tone)=>{
        trim.quad(point(u0,lo,d0),point(u1,lo,d0),point(u1,hi,d0),point(u0,hi,d0),tone);
        trim.quad(point(u1,lo,d1),point(u0,lo,d1),point(u0,hi,d1),point(u1,hi,d1),tone);
        trim.quad(point(u0,lo,d1),point(u0,lo,d0),point(u0,hi,d0),point(u0,hi,d1),tone);
        trim.quad(point(u1,lo,d0),point(u1,lo,d1),point(u1,hi,d1),point(u1,hi,d0),tone);
      };
      for(const u of mcafeePierStations){
        const [x,z]=mcafeeCourtPoint(u,.04),foot=hAt(x,z)-.09;
        strip(u-.12,u+.12,-.09,.17,foot,mcafeeCanopy.head-.16,'#ddd9cc');
        strip(u-.17,u+.17,-.14,.22,foot+.12,foot+.30,'#e7e2d6');
      }
      strip(0,span,-.17,.24,mcafeeCanopy.head-.32,mcafeeCanopy.head-.10,'#d7d0c1');
      // Recessed enclosure behind the covered walk, visible in the photo.
      const back=mcafeeCanopy.depth;
      for(let u=0;u<span;u+=3.0){
        const end=Math.min(u+3.0,span),[x,z]=mcafeeCourtPoint((u+end)/2,back),foot=hAt(x,z);
        trim.quad(point(u,foot,back),point(end,foot,back),point(end,mcafeeCanopy.head-.36,back),point(u,mcafeeCanopy.head-.36,back),'#566065');
        strip(u,end,back-.04,back+.04,mcafeeCanopy.head-.47,mcafeeCanopy.head-.31,'#d7d3c7');
        strip(u-.045,u+.045,back-.05,back+.05,foot,mcafeeCanopy.head-.31,'#d7d3c7');
      }
    }
    const sign=Math.sign(poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return s+a[0]*b[1]-b[0]*a[1];},0));
    const roofAt=roofSampler(survey);
    for(let i=0;i<poly.length;i++){
      const f=face(poly,i,sign);if(f.len<.15)continue;
      const mid=f.pt(f.len/2,0),floor=hAt(mid[0],mid[2]),top=topAt(eave,mid);
      f.wallTop=(t,w)=>Math.min(...[-.5,0,.5].map(k=>topAt(eave,f.pt(Math.min(f.len,Math.max(0,t+k*w)),0))));
      f.sidingTop=Math.min(...[.01,.21,.49,.77,.99].map(t=>topAt(eave,f.pt(t*f.len,0))));
      f.evenEaves=[.04,.22,.78,.96].every(t=>Math.abs(top-topAt(eave,f.pt(f.len*t,0)))<.36);
      f.roofAt=roofAt;
      if(top-floor<.28)continue;
      if(kind==='cedar')cedar(f,i,floor);
      else if(isCottage)house(f,i,kind,floor,top);
      else if(kind==='east')eastWing(f,i,floor,top);
      else hall(f,i,kind,floor,top);
    }
    return true;
  };
}
