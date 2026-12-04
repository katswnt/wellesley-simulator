import * as T from './vendor/three.module.min.js';
import {Batch,contains} from './landscape-kit.js';
import {arc,block,drape,stripe} from './draped-surface.js';
import {sportGrounds} from './sport-grounds.js';
import {fenceGates,fenceRuns,gate} from './sport-ground-site.js';

// Courts and pitch markings laid on the ground as OpenStreetMap maps them.
// The outlines are mapped. The markings inside them follow each sport's rules,
// in metres: ITF Rules of Tennis, IFAB Laws of the Game, NCAA softball rules.
export const tennis={singles:1.372,service:6.401,line:.05,baseline:.1,postOut:.914,postHeight:1.07,netCentre:.914};
export const soccer={line:.12,circle:9.15,goalWidth:7.32,goalHeight:2.44,goalDepth:2,penalty:16.5,goalArea:5.5,mark:11,corner:1};
export const softball={base:18.29,pitch:13.11,skin:19.81,line:.08,baseSize:.38};
// OSM tags the fences but not their height or their gates. Three metres is usual round courts,
// and sport-ground-site.js says where the gates are: both to be confirmed by the owner.
export const fenceHeight=3.05;
export const courtLifts={apron:.04,court:.07,line:.085,track:.04,trackLine:.055};

const chalk='#f4efe0';
// A mapped rectangle as a centre, a long axis and a short one.
export function courtFrame(poly) {
  const [a,b,c]=poly,ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]);
  const centre=[0,1].map(k=>(poly[0][k]+poly[1][k]+poly[2][k]+poly[3][k])/4);
  const [p,q,r]=ab>=bc?[a,b,c]:[b,c,poly[3]],length=Math.max(ab,bc),width=Math.min(ab,bc);
  const along=[(q[0]-p[0])/length,(q[1]-p[1])/length],across=[(r[0]-q[0])/width,(r[1]-q[1])/width];
  return {centre,along,across,length,width,at:(u,v)=>[centre[0]+along[0]*u+across[0]*v,centre[1]+along[1]*u+across[1]*v]};
}

// A net from post to post, and each goal as its mouth and the back of its net: the
// plan the courts are drawn from and the plan a walker is stopped by.
export function netLine(poly) {
  const {at,width}=courtFrame(poly),reach=width/2+tennis.postOut;
  return [at(0,-reach),at(0,reach)];
}
export function goalSites(poly) {
  const {at,length}=courtFrame(poly),l=length/2,post=soccer.goalWidth/2;
  return [-1,1].map(end=>({mouth:[-1,1].map(side=>at(end*l,side*post)),back:[-1,1].map(side=>at(end*(l+soccer.goalDepth),side*post))}));
}

function tennisCourt(solid,veil,height,poly) {
  const {at,along,length,width}=courtFrame(poly),l=length/2,w=width/2,lift=courtLifts.line;
  const line=(a,b,thick=tennis.line)=>stripe(solid,a,b,thick,height,lift,chalk);
  drape(solid,poly,height,courtLifts.court,'#5d8a63');
  const inner=w-tennis.singles;
  for(const end of [-1,1]) {
    line(at(end*(l-tennis.baseline/2),-w),at(end*(l-tennis.baseline/2),w),tennis.baseline);
    line(at(end*tennis.service,-inner),at(end*tennis.service,inner));
    line(at(end*l,0),at(end*(l-.1),0));
  }
  for(const side of [-1,1]) {
    line(at(-l,side*(w-tennis.line/2)),at(l,side*(w-tennis.line/2)));
    line(at(-l,side*inner),at(l,side*inner));
  }
  line(at(-tennis.service,0),at(tennis.service,0));
  // The net sags from 1.07 m at the posts to 0.914 m at the centre.
  const reach=w+tennis.postOut,ground=p=>height(...p)+courtLifts.court;
  const foot=v=>{const p=at(0,v);return [p[0],ground(p),p[1]];},yaw=Math.atan2(along[1],along[0]);
  for(const side of [-1,1]) {
    const p=at(0,side*reach);
    block(solid,[p[0],ground(p),p[1]],[.09,tennis.postHeight,.09],'#3f4a43',yaw);
    const post=foot(side*reach),middle=foot(0);
    const top=(p,h)=>[p[0],p[1]+h,p[2]];
    veil.quad(post,middle,top(middle,tennis.netCentre),top(post,tennis.postHeight),'#39423c');
    solid.quad(top(post,tennis.postHeight-.06),top(middle,tennis.netCentre-.06),top(middle,tennis.netCentre),top(post,tennis.postHeight),chalk);
  }
}

function fence(solid,veil,height,poly) {
  const post='#3f4a43';
  const rail=(p,q,py,qy,low,high)=>solid.quad([p[0],py+low,p[1]],[q[0],qy+low,q[1]],[q[0],qy+high,q[1]],[p[0],py+high,p[1]],post);
  const mesh=(p,q,py,qy,low)=>veil.quad([p[0],py+low,p[1]],[q[0],qy+low,q[1]],[q[0],qy+fenceHeight-.05,q[1]],[p[0],py+fenceHeight-.05,p[1]],'#56635b');
  for(const [a,b] of fenceRuns(poly)) {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),spans=Math.max(1,Math.round(length/3));
    const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(let s=0;s<spans;s++) {
      const p=[a[0]+(b[0]-a[0])*s/spans,a[1]+(b[1]-a[1])*s/spans],q=[a[0]+(b[0]-a[0])*(s+1)/spans,a[1]+(b[1]-a[1])*(s+1)/spans];
      const py=height(...p),qy=height(...q);
      block(solid,[p[0],py,p[1]],[.07,fenceHeight,.07],post,yaw);
      rail(p,q,py,qy,fenceHeight-.05,fenceHeight);rail(p,q,py,qy,.06,.1);
      mesh(p,q,py,qy,.1);
    }
  }
  // A gate is two stouter posts with nothing between them up to its head.
  for(const {jambs:[p,q]} of fenceGates(poly)) {
    const py=height(...p),qy=height(...q),yaw=Math.atan2(q[1]-p[1],q[0]-p[0]);
    block(solid,[p[0],py,p[1]],[.1,fenceHeight,.1],post,yaw);block(solid,[q[0],qy,q[1]],[.1,fenceHeight,.1],post,yaw);
    rail(p,q,py,qy,fenceHeight-.05,fenceHeight);rail(p,q,py,qy,gate.head,gate.head+.05);
    mesh(p,q,py,qy,gate.head+.05);
  }
}

function soccerPitch(solid,veil,height,poly) {
  const frame=courtFrame(poly),{at,length,width}=frame,l=length/2,w=width/2,lift=courtLifts.trackLine,t=soccer.line;
  const line=(a,b)=>stripe(solid,a,b,t,height,lift,chalk);
  const angle=Math.atan2(frame.along[1],frame.along[0]);
  for(const side of [-1,1])line(at(-l,side*(w-t/2)),at(l,side*(w-t/2)));
  line(at(0,-w),at(0,w));
  arc(solid,at(0,0),soccer.circle,0,Math.PI*2,t,height,lift,chalk);
  arc(solid,at(0,0),.15,0,Math.PI*2,.3,height,lift,chalk);
  const post=soccer.goalWidth/2,box=post+soccer.penalty,six=post+soccer.goalArea,goals=goalSites(poly);
  const sweep=Math.acos((soccer.penalty-soccer.mark)/soccer.circle);
  for(const end of [-1,1]) {
    const x=d=>end*(l-d),facing=end>0?angle+Math.PI:angle;
    line(at(x(t/2),-w),at(x(t/2),w));
    for(const [half,deep] of [[box,soccer.penalty],[six,soccer.goalArea]]) {
      line(at(x(0),-half),at(x(deep),-half));line(at(x(0),half),at(x(deep),half));line(at(x(deep),-half),at(x(deep),half));
    }
    arc(solid,at(x(soccer.mark),0),.11,0,Math.PI*2,.22,height,lift,chalk);
    arc(solid,at(x(soccer.mark),0),soccer.circle,facing-sweep,facing+sweep,t,height,lift,chalk);
    for(const side of [-1,1]) {
      const turn=Math.atan2(-side*frame.across[1],-side*frame.across[0]);
      const start=side*end>0?turn:facing,sweepTo=side*end>0?facing:turn;
      // The quarter circle at each corner flag.
      let from=start,to=sweepTo;
      while(to-from>Math.PI)to-=Math.PI*2;
      while(to-from<-Math.PI)to+=Math.PI*2;
      arc(solid,at(x(0),side*w),soccer.corner,from,to,t,height,lift,chalk);
    }
    // A goal: two posts and a crossbar, with a net run back two metres. goalSites has the same plan.
    const {mouth,back}=goals[end<0?0:1];
    const y=p=>height(...p),up=(p,h)=>[p[0],y(p)+h,p[1]],h=soccer.goalHeight;
    for(const p of mouth)block(solid,[p[0],y(p),p[1]],[.12,h,.12],chalk,angle);
    solid.quad(up(mouth[0],h-.12),up(mouth[1],h-.12),up(mouth[1],h),up(mouth[0],h),chalk);
    veil.quad(up(back[0],0),up(back[1],0),up(mouth[1],h),up(mouth[0],h),'#e9e6da');
    for(const k of [0,1])veil.tri(up(mouth[k],0),up(back[k],0),up(mouth[k],h),'#e9e6da');
  }
}

function diamond(solid,height,pitch) {
  const [hx,hz]=pitch.home,rays=pitch.foul.map(([x,z])=>{const d=Math.hypot(x-hx,z-hz);return [(x-hx)/d,(z-hz)/d];});
  const along=(ray,d)=>[hx+ray[0]*d,hz+ray[1]*d];
  const mid=[rays[0][0]+rays[1][0],rays[0][1]+rays[1][1]],m=Math.hypot(...mid),plate=along([mid[0]/m,mid[1]/m],softball.pitch);
  // The skinned infield: an arc about the pitcher's plate, closed by the foul lines.
  const a0=Math.atan2(rays[0][1],rays[0][0]);
  let a1=Math.atan2(rays[1][1],rays[1][0]);
  if(a1-a0>Math.PI)a1-=Math.PI*2;
  if(a1-a0<-Math.PI)a1+=Math.PI*2;
  const reach=ray=>{const along=(plate[0]-hx)*ray[0]+(plate[1]-hz)*ray[1];return along+Math.sqrt(along*along-softball.pitch**2+softball.skin**2);};
  const ends=rays.map(ray=>along(ray,reach(ray)));
  const b0=Math.atan2(ends[0][1]-plate[1],ends[0][0]-plate[0]);
  let b1=Math.atan2(ends[1][1]-plate[1],ends[1][0]-plate[0]);
  if(b1-b0>Math.PI)b1-=Math.PI*2;
  if(b1-b0<-Math.PI)b1+=Math.PI*2;
  const skin=[[hx,hz]];
  for(let s=0;s<=16;s++){const t=b0+(b1-b0)*s/16;skin.push([plate[0]+Math.cos(t)*softball.skin,plate[1]+Math.sin(t)*softball.skin]);}
  drape(solid,skin,height,courtLifts.track,'#b98a5e');
  pitch.foul.forEach((end,i)=>stripe(solid,along(rays[i],.3),end,softball.line,height,courtLifts.trackLine,chalk));
  const yaw=(a0+a1)/2+Math.PI/4,bag=p=>block(solid,[p[0],height(...p)+courtLifts.track,p[1]],[softball.baseSize,.06,softball.baseSize],chalk,yaw);
  bag(along(rays[0],softball.base));bag(along(rays[1],softball.base));
  bag([hx+(rays[0][0]+rays[1][0])*softball.base,hz+(rays[0][1]+rays[1][1])*softball.base]);
  bag(along([mid[0]/m,mid[1]/m],.3));
  block(solid,[plate[0],height(...plate)+courtLifts.track,plate[1]],[.61,.04,.15],chalk,(a0+a1)/2+Math.PI/2);
}

function track(solid,height,{poly,infield}) {
  drape(solid,poly,height,courtLifts.track,'#b9694c',infield?[infield.poly]:[]);
  // The lane count is not mapped, so only the two edges are painted.
  for(const ring of infield?[poly,infield.poly]:[poly])ring.forEach((p,i)=>
    stripe(solid,p,ring[(i+1)%ring.length],.05,height,courtLifts.trackLine,chalk));
}

export function addSportGrounds(scene,height,grounds=sportGrounds) {
  const solid=new Batch(),veil=new Batch();
  const courts=grounds.courts.map(c=>c.poly),underCourt=(x,z)=>courts.some(poly=>contains(poly,x,z));
  for(const yard of grounds.fences) {
    // The fenced yard is surfaced where it holds courts. OSM maps the fence, not the paving.
    if(courts.some(poly=>contains(yard.poly,...courtFrame(poly).centre)))drape(solid,yard.poly,height,courtLifts.apron,'#a9795c',[],underCourt);
    fence(solid,veil,height,yard.poly);
  }
  for(const court of grounds.courts)tennisCourt(solid,veil,height,court.poly);
  for(const pitch of grounds.pitches) {
    if(pitch.sport==='soccer')soccerPitch(solid,veil,height,pitch.poly);
    if(pitch.home)diamond(solid,height,pitch);
  }
  for(const oval of grounds.tracks)track(solid,height,oval);
  const surfaces=solid.mesh(scene),nets=veil.mesh(scene);
  if(surfaces) {
    surfaces.name='Courts and pitch markings';
    Object.assign(surfaces.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  }
  if(nets) {
    nets.name='Court fences and nets';nets.receiveShadow=false;
    Object.assign(nets.material,{transparent:true,opacity:.34,depthWrite:false});
  }
  return {surfaces,nets};
}
