import {addDoorwayLettering} from './doorway-lettering.js';
import {sidePortal,foundersPortal} from './green-side-steps.js';
import {greenQuadThreshold,greenQuadPlinth} from './green-quad-entry.js';
import {greenOriel} from './green-oriel-site.js';
import * as T from './vendor/three.module.min.js';
import {addFoundersClimbers} from './facade-climbers.js';
import {foundersEntry} from './founders-entry.js';
import {createGreenDrive} from './green-drive.js';
import {buildDriveArches} from './green-drive-arches.js';
import {Batch,lowestGround,seatedSill} from './landscape-kit.js';
import {greenEaves as eave} from './survey-clean.js';
import {addSurveyRoof,surveyEaves} from './survey-roof.js';

// Day & Klauder’s Green/Founders complex is a single mapped footprint on a
// hillside. The quad elevation and entrances follow the College, the Society
// of Architectural Historians and M&A Architectural Preservation photographs.
const brick='#895b4c',slate='#84918b',limestone='#c5baaa',shade='#9f9588',ashlar='#9a8c7b';

function glazing(){
  const cv=document.createElement('canvas');cv.width=512;cv.height=256;
  const ctx=cv.getContext('2d');
  for(let type=0;type<4;type++){
    const x=type*128,n=type+1;
    ctx.save();ctx.translate(x,0);
    ctx.fillStyle='#988c7d';ctx.fillRect(0,0,128,256);
    ctx.fillStyle='#d2cabc';ctx.fillRect(2,2,124,248);
    const margin=7,bar=n===1?0:7,w=(128-margin*2-(n-1)*bar)/n;
    for(let i=0;i<n;i++){
      const left=margin+i*(w+bar),right=left+w,mid=(left+right)/2;
      ctx.fillStyle='#6d6961';ctx.fillRect(left-1,8,w+2,236);
      ctx.save();ctx.beginPath();ctx.moveTo(left,241);ctx.lineTo(left,30);
      ctx.quadraticCurveTo(left,20,mid,10);ctx.quadraticCurveTo(right,20,right,30);
      ctx.lineTo(right,241);ctx.closePath();ctx.clip();
      const glass=ctx.createLinearGradient(left,15,right,242);
      glass.addColorStop(0,'#a4adb0');glass.addColorStop(.42,'#74888b');glass.addColorStop(.55,'#788a87');glass.addColorStop(1,'#506264');
      ctx.fillStyle=glass;ctx.fillRect(left,8,w,233);
      ctx.fillStyle='rgba(198,209,196,.19)';ctx.beginPath();ctx.moveTo(left,53);ctx.lineTo(right,30);ctx.lineTo(right,50);ctx.lineTo(left,83);ctx.fill();
      ctx.strokeStyle='#354446';ctx.lineWidth=1.25;
      for(let y=35;y<242;y+=16){ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();}
      for(let j=1;j<4;j++){const a=left+w*j/4;ctx.beginPath();ctx.moveTo(a,14);ctx.lineTo(a,240);ctx.stroke();}
      ctx.fillStyle='#918e82';ctx.fillRect(left,87,w,5);ctx.restore();
    }
    ctx.fillStyle='#ddceba';ctx.fillRect(0,0,128,3);ctx.fillRect(0,248,128,4);ctx.restore();
  }
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

export function addGreenHall(scene,b,poly,hAt,batches,roofMesh,paths=[]){
  const {bricks,roofs,trim}=batches;
  const windows=new Batch(),survey=b.roofSurvey;
  const arches=buildDriveArches(poly,createGreenDrive(paths,hAt),trim,bricks);
  const level=surveyEaves(survey);
  const bottom=lowestGround(poly,hAt)-.45;
  const faces=poly.map((a,i)=>{
    const end=poly[(i+1)%poly.length],len=Math.hypot(end[0]-a[0],end[1]-a[1]);
    const ux=(end[0]-a[0])/len,uz=(end[1]-a[1])/len;
    // The Green/Founders exterior ring runs clockwise on the campus map.
    const pt=(t,y,offset=0)=>[a[0]+ux*t-uz*offset,y,a[1]+uz*t+ux*offset];
    const rect=(batch,t0,t1,y0,y1,d,color,uv)=>batch.quad(pt(t0,y0,d),pt(t1,y0,d),pt(t1,y1,d),pt(t0,y1,d),color,uv);
    return {index:i,pt,rect,len,eave:eave[i],floor:t=>{const p=pt(t,0);return hAt(p[0],p[2]);}};
  });
  function block(f,t,y,w,h,front,tint,thick=.19){
    const a=t-w/2,b=t+w/2,back=front-thick;
    f.rect(trim,a,b,y,y+h,front,tint);
    trim.quad(f.pt(a,y+h,front),f.pt(b,y+h,front),f.pt(b,y+h,back),f.pt(a,y+h,back),tint);
    for(const l of [a,b])trim.quad(f.pt(l,y,front),f.pt(l,y,back),f.pt(l,y+h,back),f.pt(l,y+h,front),shade);
  }
  function window(f,t,y,width,height,lights=3,offset=.065){
    if(arches.windowOverlap(f.index,t,y,width))return;
    // Where the hill has risen into a pane its sill is raised level to the higher jamb's ground and the
    // casement cropped from below, its pointed head kept; with under 0.9 m of glass left it is not drawn.
    const sill=seatedSill(hAt,y,y+height,f.pt(t-width/2,y),f.pt(t+width/2,y));
    if(sill===null)return;
    const u=(lights-1)/4+.002,v=lights/4-.002,low=.003+.994*(sill-y)/height;
    height-=sill-y;y=sill;
    f.rect(windows,t-width/2,t+width/2,y,y+height,offset,0xffffff,[[u,low],[v,low],[v,.997],[u,.997]]);
    block(f,t,y-.085,width+.22,.13,offset+.14,limestone);
    f.rect(trim,t-width/2-.04,t+width/2+.04,y+height-.03,y+height+.08,offset+.038,limestone);
    for(const edge of [t-width/2,t+width/2])f.rect(trim,edge-.055,edge+.055,y,y+height,offset+.042,limestone);
    for(let i=1;i<lights;i++){
      const x=t-width/2+width*i/lights;
      f.rect(trim,x-.041,x+.033,y,y+height-.07,offset+.045,'#c7bead');
      f.rect(trim,x+.033,x+.061,y,y+height-.07,offset+.043,'#a19485');
    }
  }
  function arch(f,t,y,width,height,depth,color){
    const crown=Math.min(width*.77,height*.41),spring=height-crown;
    const base=f.pt(t,y,depth),edges=[[t-width/2,y],[t-width/2,y+spring]];
    for(let k=1;k<=10;k++){
      const u=k/10;edges.push([t-width*.5*(1-u*u),y+spring+crown*u]);
    }
    for(let k=9;k>=0;k--){const u=k/10;edges.push([t+width*.5*(1-u*u),y+spring+crown*u]);}
    edges.push([t+width/2,y]);
    for(let i=0;i<edges.length-1;i++)trim.tri(base,f.pt(...edges[i],depth),f.pt(...edges[i+1],depth),color);
  }
  function harrisSouthWindows(f){
    // The inner south return in the College's Harris Courtyard photographs:
    // three-light stone stacks alternate with narrower pairs in the brick.
    const lower=44.36,upper=47.27,width=2.93,stone='#cbbfaf',recess='#9d9183';
    function light(t,y,h,w){
      const head=y+h,spring=head-.36;
      const point=(i,depth,offset=0)=>{
        const u=i/8;
        return f.pt(t+(u-.5)*w,spring+.36*Math.sin(Math.PI*u)**.80+offset,depth);
      };
      f.rect(windows,t-w/2,t+w/2,y,head,.097,0xffffff,[[.006,.006],[.244,.006],[.244,.992],[.006,.992]]);
      for(let i=0;i<8;i++){
        const a=point(i,.145),b=point(i+1,.145);
        const top=head+.11;
        trim.quad(a,b,[b[0],top,b[2]],[a[0],top,a[2]],stone);
        trim.quad(point(i,.112,-.065),point(i+1,.112,-.065),b,a,recess);
      }
      for(const edge of [t-w/2,t+w/2])f.rect(trim,edge-.055,edge+.055,y,spring,.158,stone);
    }
    for(const fraction of [.20,.50,.80]){
      const t=f.len*fraction;
      f.rect(trim,t-width/2,t+width/2,lower-.18,upper+2.64,.084,stone);
      block(f,t,lower-.18,width+.18,.15,.193,limestone,.12);
      block(f,t,upper-.10,width+.11,.105,.164,limestone,.08);
      for(const side of [-1,1]){
        const u=t+side*(width/2-.07);
        block(f,u,lower-.03,.15,5.56,.155,limestone,.08);
      }
      for(const shift of [-.84,0,.84]){
        const u=t+shift;
        light(u,lower,2.04,.68);
        light(u,upper,2.48,.68);
        // The spandrel relief is shallow. A small pointed blind panel and
        // a raised diamond suggest the carved stone without inventing arms.
        const c=upper-.54;
        arch(f,u,c-.28,.42,.56,.113,recess);
        arch(f,u,c-.26,.33,.48,.123,stone);
        trim.quad(f.pt(u-.104,c,.145),f.pt(u,c+.13,.151),f.pt(u+.104,c,.145),f.pt(u,c-.11,.146),limestone);
      }
      for(const shift of [-.42,.42])block(f,t+shift,lower,.105,5.40,.168,stone,.07);
    }
    for(const fraction of [.35,.65]){
      const t=f.len*fraction;
      window(f,t,lower+.15,1.24,1.91,2);
      window(f,t,upper+.18,1.24,2.12,2);
      window(f,t,50.82,1.60,1.76,2);
    }
  }
  function buttress(f,t,y,height){
    for(const [w,bottom,h,d,color] of [[.74,0,.31,.78,shade],[.61,.30,height*.58,.64,limestone],
      [.49,height*.60,height*.22,.55,shade],[.34,height*.82,height*.14,.45,limestone]]){
      block(f,t,y+bottom,w,h,d,color,d);
    }
    const top=y+height;
    trim.tri(f.pt(t-.23,top-.43,.45),f.pt(t+.23,top-.43,.45),f.pt(t,top+.24,.43),limestone);
  }
  function portal(f,t,ground,grand){
    const w=grand?4.38:sidePortal.doorWidth,h=grand?6.70:5.10,base=grand?greenQuadThreshold:ground+.34;
    const wallWidth=w+1.85,cap=base+h+(grand?1.64:1.41);
    // The west entries project from the wall. The visible soffit narrows
    // back to the doors, with separate faces for the limestone mouldings.
    function opening(width,height,d){
      const pts=[[t-width/2,base]];const rise=Math.min(width*.77,height*.41),spring=height-rise;
      for(let k=0;k<=10;k++){const v=k/10;pts.push([t-width*.5*(1-v*v),base+spring+rise*v]);}
      for(let k=9;k>=0;k--){const v=k/10;pts.push([t+width*.5*(1-v*v),base+spring+rise*v]);}
      pts.push([t+width/2,base]);return pts.map(([x,y])=>f.pt(x,y,d));
    }
    function bead(out,inside,color){
      for(let i=0;i<out.length-1;i++)trim.quad(out[i],out[i+1],inside[i+1],inside[i],color);
    }
    for(const sign of [-1,1]){
      const outer=t+sign*wallWidth/2,inner=t+sign*(w+.55)/2;
      f.rect(bricks,Math.min(outer,inner),Math.max(outer,inner),base,cap,.94,brick);
      bricks.quad(f.pt(outer,base,.01),f.pt(outer,base,.94),f.pt(outer,cap,.94),f.pt(outer,cap,.01),brick);
    }
    const edge=opening(w+.55,h+.40,.94);
    for(let i=1;i<edge.length-2;i++){
      const a=edge[i],b=edge[i+1];
      bricks.quad(a,b,[b[0],cap,b[2]],[a[0],cap,a[2]],brick,[[0,0],[.24,0],[.24,1.3],[0,1.3]]);
    }
    let rim=edge;
    for(const [dw,dh,d,color] of [[.42,.31,.99,limestone],[.22,.18,.85,shade],[.09,.08,.89,'#dbceba'],
       [-.04,-.04,.70,'#9f9280'],[-.23,-.17,.71,'#cbc0ab'],[-.36,-.29,.32,'#a79a86']]){
      const inside=opening(w+dw,h+dh,d);bead(rim,inside,color);rim=inside;
    }
    arch(f,t,base,w-.38,h-.30,.099,grand?'#b3a995':'#746b60');
    if(grand){
      window(f,t,base+h*.52,w*.42,1.46,2,.115);
      const lintel=base+3.04;
      block(f,t,lintel,w-.47,.37,.188,limestone,.035);
      const corners=[[t-w*.35,lintel+.012],[t+w*.35,lintel+.012],[t+w*.35,lintel+.35],[t-w*.35,lintel+.35]];
      addDoorwayLettering(scene,corners.map(([u,y])=>f.pt(u,y,.192)),'HETTY · H · R · GREEN · HALL',{ink:'#8d8272',highlight:'#dbd0bb'});
      // The leaves have low segmental heads beneath the tall pointed surround.
      function leaf(c,width,bottom,top,depth,tone){
        const spring=top-.16,left=c-width/2,right=c+width/2;
        f.rect(trim,left,right,bottom,spring,depth,tone);
        let prev=f.pt(left,spring,depth);
        for(let k=1;k<=10;k++){
          const angle=Math.PI*k/10;
          const next=f.pt(c-width*.5*Math.cos(angle),spring+.16*Math.sin(angle),depth);
          trim.tri(f.pt(c,spring,depth),prev,next,tone);prev=next;
        }
      }
      block(f,t,base,.27,3.14,.34,'#c2b8a7',.17);
      for(const y of [.10,.68,2.48,2.87])
        block(f,t,base+y,.32,.07,.39,'#d4cbb9',.21);
      for(const sign of [-1,1]){
        const c=t+sign*w*.20;
        leaf(c,w*.365,base,base+2.69,.14,'#c4bba7');
        leaf(c,w*.315,base+.025,base+2.57,.16,'#29312e');
        for(const dx of [-.29,0,.29]){
          f.rect(trim,c+dx-.095,c+dx+.095,base+.20,base+1.18,.172,'#333c35');
          f.rect(trim,c+dx-.087,c+dx+.087,base+1.39,base+1.94,.172,'#252c29');
        }
        f.rect(trim,c-.035,c+.035,base+1.10,base+1.27,.18,'#a99b71');
        const lamp=t+sign*(w*.40);
        block(f,lamp,base+2.53,.22,.42,.26,'#514b41',.15);
        f.rect(trim,lamp-.065,lamp+.065,base+2.61,base+2.88,.268,'#d1ba8b');
      }
    }else{
      arch(f,t,base+.14,w-.70,h-.62,.13,'#514c43');
      arch(f,t-.11,base+.15,w-.95,h-1.13,.14,'#353a34');
      block(f,t+.43,base+.16,.09,h*.48,.18,'#766658',.03);
    }
    block(f,t,cap,wallWidth+.09,.18,1.03,limestone,1.04);
    block(f,t,cap-.28,wallWidth,.070,1.0,shade,.45);
    for(const sign of [-1,1]){
      const x=t+sign*(w*.5+.55);
      buttress(f,x,base,h+1.04);
      for(let j=0;j<4;j++){
        const y=base+1.82+j*.63;
        arch(f,x,y,.29,.58,1.003,'#948b7a');
        trim.tri(f.pt(x-.19,y+.44,1.04),f.pt(x+.19,y+.44,1.04),f.pt(x,y+.84,1.04),limestone);
      }
    }
    if(!grand)sidePortal.draw(block,f,t,ground,'#b4a690');
    for(const side of [-1,1]){
      if(grand){
        const {center,width,front,top}=greenQuadPlinth,x=t+side*center;
        block(f,x,base-.83,width,top-base+.76,front-.045,ashlar,front-.045);
        block(f,x,top-.07,width+.08,.07,front,limestone,front);
      }else block(f,t+side*(w*.5+.66),ground,.28,.62,2.05,limestone,1.25);
    }
  }
  function foundersSouthDoor(f){
    // The 2017 south-path panorama places a green pointed door above the
    // short final flight, just east of the Founders Terrace lawn. The stair
    // reaches the second-floor exterior threshold at 43.95 m. The face's
    // window rows are 3.145 m apart and place that floor below the 44.62 m sill.
    const t=2.34,y=43.95,w=1.78,spring=2.36,peak=3.06;
    const wing=1.60,cap=y+2.68,tip=y+3.72;
    // A shallow stone gable and two piers frame the door below the tall
    // leaded window. The winter ground photograph fixes this relationship.
    f.rect(trim,t-wing,t-w/2-.13,y-.08,cap,.31,limestone);
    f.rect(trim,t+w/2+.13,t+wing,y-.08,cap,.31,limestone);
    f.rect(trim,t-wing,t+wing,y+spring,cap,.12,limestone);
    trim.tri(f.pt(t-wing,cap,.12),f.pt(t+wing,cap,.12),f.pt(t,tip,.12),limestone);
    for(const side of [-1,1]){
      const edge=t+side*wing,inner=t+side*(w/2+.13);
      trim.quad(f.pt(edge,y-.08,.31),f.pt(inner,y-.08,.31),
        f.pt(inner,cap,.31),f.pt(edge,cap,.31),limestone);
      trim.quad(f.pt(edge,y-.08,.02),f.pt(edge,y-.08,.31),
        f.pt(edge,cap,.31),f.pt(edge,cap,.02),shade);
    }
    const pointed=(width,base,top,d,color)=>{
      const rise=top-spring,edge=[];
      // Two curved halves meet at a high Gothic point, as in the doorway
      // photographed above the exterior stair.
      for(let i=0;i<=12;i++){
        const u=i/12;edge.push([t-width/2+width/2*u*u,base+spring+rise*u]);
      }
      for(let i=11;i>=0;i--){
        const u=i/12;edge.push([t+width/2-width/2*u*u,base+spring+rise*u]);
      }
      f.rect(trim,t-width/2,t+width/2,base,base+spring,d,color);
      const origin=f.pt(t,base+spring,d);
      for(let i=0;i<edge.length-1;i++)trim.tri(origin,f.pt(...edge[i],d),f.pt(...edge[i+1],d),color);
    };
    pointed(w+.52,y-.08,peak+.34,.13,limestone);
    pointed(w+.28,y-.02,peak+.16,.19,shade);
    pointed(w,y,peak,.25,'#304a3b');
    // Tall, narrow leaded lights remain visible in the dark green leaves.
    for(const side of [-1,1]){
      const c=t+side*.43;
      arch(f,c,y+.30,.27,1.72,.40,'#536b68');
      f.rect(trim,c-.015,c+.015,y+.35,y+1.88,.405,'#819184');
      for(const h of [.72,1.15,1.58])f.rect(trim,c-.13,c+.13,y+h,y+h+.025,.41,'#819184');
    }
    f.rect(trim,t-.022,t+.022,y+.08,y+spring+.07,.41,'#71816a');
    f.rect(trim,t+.48,t+.54,y+1.13,y+1.25,.271,'#b5a77a');
    block(f,t,y-.11,w+.52,.11,.55,'#bcb3a2',.5);
  }
  // Founders' south face east of the green door (face 50). The 2021 class-6 returns along the face, the
  // July 2017 panoramas from the head of the south stair and from the path to the south-east, and Google
  // Earth's 3D mesh (June 2022) give the door's own block a tall gable, apex 58.9 m about 5 m along the face,
  // with its feet near 56.7 and 54.4 m, set on the survey ring in survey-clean.js; it gets a stone coping here. East of it,
  // from 9.5 m, a lower block’s slate roof comes down to an eave at 47.3 m, set there too. Under that eave
  // stand two stone oriel bays, 0.4 m out from the wall, at 11.0 and 14.4 m. Each has two lights in each of two
  // rows, sills 40.8 and 44.8 m, with a traceried stone panel between the rows. Between the oriels a brick wall
  // gable breaks the eave, apex 53.3 m, with a three-light window at 48.8 m. A brick chimney stands on the
  // wall from the ground to 55.1 m at 16.0 to 17.3 m.
  function foundersSouthBlocks(f){
    const eaves=47.3,from=9.5,gableT=12.7,gableW=2.6,gableEaves=51.2,apex=53.3;
    const top=t=>{const [x,,z]=f.pt(t,0);return level(x,z,f.eave);};
    for(let a=1.0;a<9.35;a+=.25){
      const b=Math.min(9.35,a+.25),ya=top(a),yb=top(b);
      trim.quad(f.pt(a,ya-.18,.14),f.pt(b,yb-.18,.14),f.pt(b,yb+.07,.14),f.pt(a,ya+.07,.14),limestone);
      trim.quad(f.pt(a,ya+.07,.14),f.pt(b,yb+.07,.14),f.pt(b,yb+.07,-.2),f.pt(a,ya+.07,-.2),limestone);
    }
    // The door's block, read from the stair-head panorama against the surveyed gable (apex 58.9, feet 55.7
    // and 54.4) and eave (47.3): three paired lights over the door's gable at sill 49.0, a four-light window
    // high in the gable at 53.2, and a pair at 45.1 beside the door on the east.
    for(const t of [2.5,4.9,7.0])window(f,t,49.0,1.3,2.45,2);
    window(f,4.6,53.2,2.8,1.8,4);
    window(f,7.4,45.1,1.3,1.9,2);
    // The lower-lawn panorama shows a green door at the sunken strip's west end, beside the flight's
    // cheek: a plain stone frame and a pointed head, smaller than the door above.
    {
      const t=4.85,w=1.1,h=2.25,y=f.floor(t)+.02;
      f.rect(trim,t-w/2-.22,t+w/2+.22,y,y+h+.26,.05,limestone);
      arch(f,t,y,w+.14,h+.08,.075,shade);
      arch(f,t,y,w,h,.09,'#304a3b');
      f.rect(trim,t-.02,t+.02,y+.05,y+h-.45,.095,'#71816a');
      f.rect(trim,t+.3,t+.36,y+1.0,y+1.1,.1,'#b5a77a');
    }
    f.rect(trim,from,f.len-.04,eaves-.14,eaves,.05,limestone);
    for(const t of [11.0,14.4]){
      const w=1.7,d=.4,ground=Math.min(f.floor(t-w/2),f.floor(t+w/2))-.3,l=t-w/2-.07,r=t+w/2+.07,capTop=eaves+.3;
      block(f,t,ground,w,eaves-.15-ground,d,ashlar,d);
      block(f,t,eaves-.17,w+.14,.14,d+.07,limestone,d+.07);
      roofs.quad(f.pt(l,eaves-.03,d+.07),f.pt(r,eaves-.03,d+.07),f.pt(r,capTop,-.05),f.pt(l,capTop,-.05),slate);
      for(const e of [l,r])roofs.tri(f.pt(e,eaves-.03,d+.07),f.pt(e,eaves-.03,-.05),f.pt(e,capTop,-.05),slate);
      window(f,t,40.8,1.25,2.45,2,d+.03);
      f.rect(trim,t-.66,t+.66,43.35,44.65,d+.03,limestone);
      for(const side of [-1,1])f.rect(trim,t+side*.31-.22,t+side*.31+.22,43.55,44.35,d+.045,shade);
      window(f,t,44.8,1.25,2.0,2,d+.03);
    }
    // The gable's cheeks and roof run back into the block's roof, which rises 1.15 m a metre from the eave.
    const l=gableT-gableW/2,r=gableT+gableW/2,front=.1,slope=1.15,meet=-(gableEaves-eaves)/slope,back=-(apex-eaves)/slope;
    f.rect(bricks,l,r,eaves-.14,gableEaves,front,brick);
    bricks.tri(f.pt(l,gableEaves,front),f.pt(r,gableEaves,front),f.pt(gableT,apex,front),brick);
    for(const [e,sg] of [[l,-1],[r,1]]){
      bricks.tri(f.pt(e,eaves-.14,front),f.pt(e,gableEaves,front),f.pt(e,gableEaves,meet),brick);
      roofs.quad(f.pt(e,gableEaves,meet),f.pt(e,gableEaves,front),f.pt(gableT,apex,front),f.pt(gableT,apex,back),slate);
      trim.quad(f.pt(e,gableEaves+.03,front+.06),f.pt(gableT,apex+.05,front+.06),f.pt(gableT,apex-.09,front+.06),f.pt(e+sg*.02,gableEaves-.09,front+.06),limestone);
    }
    window(f,gableT,48.8,1.5,2.1,3,front+.065);
    const c=16.65,cw=1.3,floor=Math.min(f.floor(c-cw/2),f.floor(c+cw/2))-.3;
    block(f,c,floor,cw,55.1-floor,.45,brick,3.2);
    block(f,c,55.0,cw+.12,.15,.51,limestone,3.32);
  }
  function gable(f,t,width,eaves,rise){
    const l=t-width/2,r=t+width/2,tip=eaves+rise,back=width*.77;
    const front=[f.pt(l,eaves,.075),f.pt(r,eaves,.075),f.pt(t,tip,.075)];
    bricks.tri(...front,brick,[[0,0],[width/3.5,0],[width/7,rise/3.5]]);
    const rear=f.pt(t,tip,-back);
    for(const [edge,sg] of [[l,-1],[r,1]]){
      roofs.quad(f.pt(edge,eaves,-back),f.pt(edge,eaves,.065),f.pt(t,tip,.065),rear,slate);
      trim.quad(f.pt(edge,eaves+.03,.11),f.pt(t,tip+.04,.11),f.pt(t,tip-.08,.11),f.pt(edge+sg*.015,eaves-.08,.11),'#ada596');
    }
  }
  // The Academic Quad end of the north wing (face 29), from the owner's photograph of 11 December 2026.
  // Under the tall north gable a three-sided limestone oriel rises from the ground through the wing's two
  // window storeys: three lights across its face and one on each slanting side in each storey, a carved
  // panel between the storeys, a cornice, a parapet carved with a shield and a flat stone top. A lancet in
  // a stone surround stands over it; a buttress with a small gabled stone cap stands either side of it and
  // at each corner of the gable, and the gable carries a limestone coping. Stations: green-oriel-site.js.
  function northWingOriel(f){
    const o=greenOriel,c=o.center,L=c-o.width/2,R=c+o.width/2,FL=c-o.front/2,FR=c+o.front/2;
    const facet=(t0,d0,t1,d1)=>{
      const p=f.pt(t0,0,d0),q=f.pt(t1,0,d1),len=Math.hypot(q[0]-p[0],q[2]-p[2]),vx=(q[0]-p[0])/len,vz=(q[2]-p[2])/len;
      const pt=(t,y,d=0)=>[p[0]+vx*t-vz*d,y,p[2]+vz*t+vx*d];
      return {index:-1,len,pt,rect:(batch,a,b,y0,y1,d,color,uv)=>batch.quad(pt(a,y0,d),pt(b,y0,d),pt(b,y1,d),pt(a,y1,d),color,uv)};
    };
    // Seated 0.3 m into the lowest surveyed ground under any corner, so no gap shows on the slope.
    const seat=(...stations)=>Math.min(...stations.map(([t,d])=>{const [x,,z]=f.pt(t,0,d);return hAt(x,z);}))-.3;
    const sides=[facet(L,0,FL,o.depth),facet(FL,o.depth,FR,o.depth),facet(FR,o.depth,R,0)],front=sides[1];
    const ground=seat([L,0],[FL,o.depth],[FR,o.depth],[R,0]);
    for(const s of sides){
      s.rect(trim,0,s.len,ground,o.cap,0,limestone);
      block(s,s.len/2,ground,s.len+.06,.8,.06,shade,.06);
      block(s,s.len/2,o.cornice,s.len+.1,.2,.09,limestone,.09);
      block(s,s.len/2,o.cap,s.len+.14,o.top-o.cap,.07,limestone,.07);
      const narrow=s!==front,w=narrow?.44:1.5,lights=narrow?1:3;
      for(const tier of [o.lower,o.upper])window(s,s.len/2,tier.sill,w,tier.head-tier.sill,lights,.02);
      // The carved band between the storeys: a sunk panel under each light with a raised lozenge.
      for(let k=0;k<lights;k++){
        const u=s.len/2+(k-(lights-1)/2)*w/lights,y=(o.lower.head+o.upper.sill)/2+.04;
        s.rect(trim,u-.17,u+.17,y-.2,y+.2,.025,shade);
        trim.quad(s.pt(u-.1,y,.04),s.pt(u,y-.13,.04),s.pt(u+.1,y,.04),s.pt(u,y+.13,.04),limestone);
      }
    }
    for(const t of [0,front.len])block(front,t,ground+.8,.15,o.cornice-ground-.8,.05,'#d4cbb9',.1);
    trim.quad(f.pt(FL-.04,o.top,o.depth+.07),f.pt(FR+.04,o.top,o.depth+.07),f.pt(R+.08,o.top,0),f.pt(L-.08,o.top,0),limestone);
    // The shield on the parapet, raised on a sunk panel.
    const m=front.len/2,P=(u,y)=>front.pt(m+u,y,.055),base=o.cornice+.2;
    front.rect(trim,m-.38,m+.38,base+.08,o.cap-.06,.018,shade);
    const shield=[P(-.21,base+.62),P(.21,base+.62),P(.21,base+.33),P(0,base+.12),P(-.21,base+.33)];
    for(let k=1;k<4;k++)trim.tri(shield[0],shield[k],shield[k+1],'#d4cbb9');
    // The lancet over the oriel: an arched stone surround, a lighter reveal and one tall light.
    const {sill,head,width}=o.lancet;
    arch(f,c,sill-.1,width+.62,head-sill+.42,.035,limestone);
    arch(f,c,sill-.03,width+.24,head-sill+.2,.05,'#d4cbb9');
    window(f,c,sill,width,head-sill,1,.07);
    // Buttresses: brick on a stone offset, with a small gabled stone cap.
    function buttress(t,{width:w,depth:d,top}){
      const l=t-w/2,r=t+w/2,low=seat([l,0],[r,0],[l,d],[r,d]),uv=(u,y)=>[u/3.5,(y-bottom)/3.5];
      bricks.quad(f.pt(l,low,d),f.pt(r,low,d),f.pt(r,top,d),f.pt(l,top,d),brick,[uv(l,low),uv(r,low),uv(r,top),uv(l,top)]);
      for(const e of [l,r])bricks.quad(f.pt(e,low,0),f.pt(e,low,d),f.pt(e,top,d),f.pt(e,top,0),brick,[uv(0,low),uv(d,low),uv(d,top),uv(0,top)]);
      block(f,t,low,w+.06,.8,d+.03,shade,d+.03);
      block(f,t,top,w+.08,.12,d+.05,limestone,d+.05);
      const eave=top+.12,apex=eave+w*.6,e=d+.05;
      trim.tri(f.pt(l-.04,eave,e),f.pt(r+.04,eave,e),f.pt(t,apex,e),limestone);
      for(const [x,s] of [[l-.04,-1],[r+.04,1]])trim.quad(f.pt(x,eave,e),f.pt(t,apex,e),f.pt(t,apex,0),f.pt(x,eave,0),s<0?limestone:shade);
      arch(f,t,top-.5,w*.62,.46,d+.008,'#7d7466');
    }
    for(const side of [-1,1]){
      buttress(c+side*o.buttress.offset,o.buttress);
      buttress(c+side*o.corner.offset,o.corner);
    }
    // The gable's limestone coping follows the surveyed rake between its feet.
    const top=t=>{const [x,,z]=f.pt(t,0);return level(x,z,f.eave);};
    for(let t=o.gable.from;t<o.gable.to-1e-6;t+=.25){
      const u=Math.min(o.gable.to,t+.25),ya=top(t),yb=top(u);
      trim.quad(f.pt(t,ya-.16,.07),f.pt(u,yb-.16,.07),f.pt(u,yb+.08,.07),f.pt(t,ya+.08,.07),limestone);
      trim.quad(f.pt(t,ya+.08,.07),f.pt(u,yb+.08,.07),f.pt(u,yb+.08,-.25),f.pt(t,ya+.08,-.25),limestone);
    }
  }
  // Day & Klauder’s 1918 north elevation: three double-height bays to the
  // east of the central panel and four to its west, with four inset dormers.
  function foundersNorth(f){
    const sill=f.eave-6.75,entry=f.len*foundersPortal.fraction;
    f.rect(trim,.16,f.len-.16,sill-.22,sill-.04,.09,limestone);
    for(const u of [.065,.18,.296,.56,.683,.805,.926]){
      const t=u*f.len;
      for(const side of [-1,1]){
        let c=t+side*1.09;
        // The portal model carries its own nearest tall casement on each side.
        // Keep the second light group beside each of those stone surrounds.
        if(Math.abs(c-entry)<6)continue;
        if(Math.abs(c-entry)<8)c=entry+Math.sign(c-entry)*5.98;
        window(f,c,sill,2.06,3.02,2,.095);
        f.rect(trim,c-1.04,c+1.04,sill+3.04,sill+3.39,.067,shade);
        window(f,c,sill+3.40,2.06,2.91,2,.095);
        const low=sill-2.71;
        if(low>f.floor(t)+.08)window(f,c,low,1.60,2.25,2);
      }
    }
    const [x,,z]=f.pt(entry,0);
    foundersEntry(f,entry,f.floor(entry),{trim,bricks,window,block,hAt,eave:level(x,z,f.eave)});
    for(const u of [.11,.28,.60,.78]){
      const t=u*f.len,w=2.58,front=-1.8,base=f.eave+1.62,top=base+1.74;
      f.rect(trim,t-w/2,t+w/2,base,top,front,'#596467');
      const a=f.pt(t-w/2-.13,top,front+.11),b=f.pt(t+w/2+.13,top,front+.11);
      const c=f.pt(t+w/2+.13,top,front-1.85),d=f.pt(t-w/2-.13,top,front-1.85),peak=f.pt(t,top+1.15,front-.72);
      for(const [v,q] of [[a,b],[b,c],[c,d],[d,a]])roofs.tri(v,q,peak,slate);
      window(f,t,base+.05,w-.29,1.55,3,front+.023);
    }
  }
  // The July 2017 south-path panorama shows glass just over the terrace wall on Founders' south range and
  // beside the green-door stair, so there the lowest row is left to window() and raised where the ground
  // is higher. Elsewhere a row whose sill is under the ground at the bay's middle stays out unphotographed.
  // Face 50 draws its own windows in foundersSouthBlocks.
  const lowRowSeen=new Set([46,48]);
  for(let i=0;i<faces.length;i++){
    const f=faces[i],parts=Math.max(1,Math.ceil(f.len/1.6));
    if(!Number.isFinite(f.eave))continue;
    const cuts=arches.cuts(i,f.len);
    for(let j=1;j<parts;j++)cuts.push(f.len*j/parts);
    cuts.sort((a,b)=>a-b);
    for(let j=1;j<cuts.length;j++){
      const t=cuts[j-1],u=cuts[j];if(u-t<.0001)continue;
      const a=f.pt(t,0),c=f.pt(u,0),y0=level(a[0],a[2],f.eave),y1=level(c[0],c[2],f.eave);
      const aperture=arches.wall(i,f,t,u,bottom),[low0,low1]=aperture??[bottom,bottom];
      bricks.quad(f.pt(t,low0),f.pt(u,low1),f.pt(u,y1+.025),f.pt(t,y0+.025),brick,
        [[t/3.5,(low0-bottom)/3.5],[u/3.5,(low1-bottom)/3.5],[u/3.5,(y1-bottom)/3.5],[t/3.5,(y0-bottom)/3.5]]);
      if(!aperture){
        const lower=Math.min(f.eave-7.7,(f.floor(t)+f.floor(u))*.5+.57);
        f.rect(trim,t,u,bottom,lower,.021,ashlar);
      }
    }
    if(i===4){harrisSouthWindows(f);continue;}
    if(i===foundersPortal.face){foundersNorth(f);continue;}
    addFoundersClimbers(f,trim);
    const quad=i===32||i===34,mainCourt=i===10,founders=i===46;
    const portalT=i===34?f.len*.54:i===sidePortal.face?f.len*sidePortal.fraction:null;
    const floor=f.floor(f.len*.5),h=f.eave-floor;
    const stories=quad?2:Math.max(1,Math.min(4,Math.round((h+.80)/3.55)));
    const storey=quad?3.75:Math.max(3.05,Math.min(3.78,(h-.45)/stories));
    const centers=quad?(i===32?[.27,.47,.67,.87]:[.16,.87]):mainCourt?[.13,.33,.55,.78,.94]:[.15,.45,.72,.90];
    const spacing=quad?6.88:mainCourt?6.70:founders?6.20:5.50;
    const bays=Math.floor((f.len+.6)/spacing);
    for(let j=0;j<bays;j++){
      const t=(j+.50)*f.len/bays;
      const omitDoor=portalT!==null&&Math.abs(t-portalT)<3.75;
      const lights=quad?4:mainCourt||founders?3:f.len>7?3:2;
      for(let k=0;k<stories;k++){
        const y=f.eave-.57-storey*k-(quad?2.16:2.32),tall=quad?2.16:2.32;
        if(i===50||y<f.floor(t)+.24&&!lowRowSeen.has(i)||omitDoor&&y<floor+(i===34?7.2:5.8))continue;
        // The photographed north gable of face 29 is plain brick round its oriel.
        if(i===greenOriel.wall&&t>greenOriel.gable.from-1.2&&t<greenOriel.gable.to)continue;
        if(quad&&k===0&&centers.some(c=>Math.abs(t-f.len*c)<2.34))continue;
        window(f,t,y,quad?3.64:mainCourt?3.18:founders?3.44:2.75,tall,lights);
      }
    }
    if(quad||mainCourt||founders){
      f.rect(trim,.04,f.len-.04,f.eave-.38,f.eave-.25,.085,shade);
      for(let t=.35;t<f.len;t+=.70)block(f,t,f.eave-.52,.15,.25,.11,'#896b5a',.09);
      for(const u of centers){
        const t=f.len*u,w=quad?3.07:mainCourt?3.05:3.65,rise=quad?3.60:3.03;
        // The base stops above the top-floor heads, and the light stays inside the gable.
        f.rect(bricks,t-w/2,t+w/2,f.eave-(quad?.94:.49),f.eave+.09,.073,brick);
        gable(f,t,w,f.eave,rise);
        window(f,t,f.eave+.05,w*.46,rise*.46,2,.105);
        if(quad){
          f.rect(trim,t-w*.34,t+w*.34,f.eave-.70,f.eave+.04,.092,limestone);
          window(f,t,f.eave-2.65,w*.71,1.9,2,.10);
        }
      }
    }
    if(portalT!==null)portal(f,portalT,f.floor(portalT),i===34);
    if(i===50){foundersSouthDoor(f);foundersSouthBlocks(f);}
    if(i===greenOriel.wall)northWingOriel(f);
  }
  if(survey)addSurveyRoof(roofs,survey,slate);
  else roofMesh(poly,b.holes??[],Math.max(...eave)-3.6,1,roofs,slate);
  const pane=windows.mesh(scene,glazing());if(pane)pane.name='Green Hall limestone casements';
}
