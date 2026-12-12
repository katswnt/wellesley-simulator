import {
  beebeRoadDeckPosts, beebeRoadFoot, beebeRoadLights, beebeRoadPathRail, beebeRoadPoint, beebeRoadStair, createBeebeRoadSite,
} from './beebe-road-site.js';

function box(batch,point,left,right,back,front,y0,y1,tint){
  const v=(s,d,y)=>{const [x,z]=point(s,d);return [x,y,z];};
  const a=v(left,back,y1),b=v(right,back,y1),c=v(right,front,y1),d=v(left,front,y1);
  batch.quad(a,b,c,d,tint);
  for(const [u,w] of [[a,b],[b,c],[c,d],[d,a]])batch.quad(u,w,[w[0],y0,w[2]],[u[0],y0,u[2]],tint);
}
function uprightTube(batch,[x,z],bottom,top,radius,tint){
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
    const p=(yaw,y)=>[x+radius*Math.cos(yaw),y,z+radius*Math.sin(yaw)];
    batch.quad(p(a,bottom),p(b,bottom),p(b,top),p(a,top),tint);
    batch.tri(p(b,top),p(a,top),[x,top,z],tint);
  }
}

function addBeebeRoadStair(trim,ground,{base,deck,rise,topAt}){
  const {shift,half,deck:[west,east],landing,tread,count,rail}=beebeRoadStair;
  const wood='#98724d',treadWood='#a68a63',darkWood='#74583d',point=beebeRoadPoint;
  const at=(s,d,y)=>{const [x,z]=point(s,d);return [x,y,z];};
  const l=shift-half,r=shift+half,frontRail=landing-.05,eastRail=east-.05;
  // The deck before the door stands on two posts. Its open sides are closed down to the bank with
  // dark boards set back behind the posts, so no walker looks under it into open air.
  box(trim,point,west,east,.004,landing,deck-.19,deck,treadWood);
  const skirtUnder=(s0,d0,s1,d1)=>{
    const n=Math.max(1,Math.ceil(Math.hypot(s1-s0,d1-d0)/.5));
    for(let i=0;i<n;i++){
      const a=[s0+(s1-s0)*i/n,d0+(d1-d0)*i/n],b=[s0+(s1-s0)*(i+1)/n,d0+(d1-d0)*(i+1)/n];
      trim.quad(at(...a,ground(...point(...a))-.1),at(...b,ground(...point(...b))-.1),at(...b,deck-.19),at(...a,deck-.19),darkWood);
    }
  };
  skirtUnder(r,landing-.12,east-.12,landing-.12);skirtUnder(east-.12,landing-.12,east-.12,.004);skirtUnder(west,.004,west,landing);
  for(const [s,d] of beebeRoadDeckPosts)box(trim,point,s-.06,s+.06,d-.06,d+.06,ground(...point(s,d))-.05,deck-.19,wood);
  // The flight's boarded sides run from each tread down to the ground.
  const skirt=(d,e,y)=>{
    const low=f=>Math.min(y,ground(...point(l,f))-.1),high=f=>Math.min(y,ground(...point(r,f))-.1);
    trim.quad(at(l,d,low(d)),at(l,e,low(e)),at(l,e,y),at(l,d,y),darkWood);
    trim.quad(at(r,e,high(e)),at(r,d,high(d)),at(r,d,y),at(r,e,y),darkWood);
  };
  for(let i=1;i<count;i++){
    const d=landing+(i-1)*tread,y=deck-i*rise;
    box(trim,point,l,r,d-.021,d+tread,y-.063,y,i%2?treadWood:'#9e805a');
    skirt(d-.021,d+tread,y-.063);
  }
  const post=(s,d,y)=>box(trim,point,s-.055,s+.055,d-.055,d+.055,y,topAt(d),wood);
  // One run of handrail with balusters: from (s0,d0) to (s1,d1), its top following topAt along d.
  function run(s0,d0,s1,d1){
    const a=topAt(d0),b=topAt(d1),w=.067,len=Math.hypot(s1-s0,d1-d0),ns=-(d1-d0)/len*w,nd=(s1-s0)/len*w;
    trim.quad(at(s0-ns,d0-nd,a),at(s0+ns,d0+nd,a),at(s1+ns,d1+nd,b),at(s1-ns,d1-nd,b),wood);
    for(const k of [-1,1])trim.quad(at(s0+k*ns,d0+k*nd,a),at(s1+k*ns,d1+k*nd,b),at(s1+k*ns,d1+k*nd,b-.075),at(s0+k*ns,d0+k*nd,a-.075),darkWood);
    const steps=Math.ceil(len/.145);
    for(let i=1;i<steps;i++){
      const s=s0+(s1-s0)*i/steps,d=d0+(d1-d0)*i/steps,top=topAt(d),es=(s1-s0)/len*.018,ed=(d1-d0)/len*.018;
      trim.quad(at(s-es,d-ed,top-.84),at(s+es,d+ed,top-.84),at(s+es,d+ed,top-.055),at(s-es,d-ed,top-.055),treadWood);
    }
  }
  for(const [s,d,y] of [[shift-rail,.12,deck],[shift-rail,landing,ground(...point(shift-rail,landing))-.025],
    [shift-rail,beebeRoadFoot-.045,base],[shift+rail,landing,ground(...point(shift+rail,landing))-.025],[shift+rail,beebeRoadFoot-.045,base],
    [eastRail,frontRail,deck],[eastRail,.12,deck]])post(s,d,y);
  run(shift-rail,.12,shift-rail,landing);run(shift-rail,landing,shift-rail,beebeRoadFoot-.045);
  run(shift+rail,landing,shift+rail,beebeRoadFoot-.045);
  run(shift+rail,frontRail,eastRail,frontRail);run(eastRail,frontRail,eastRail,.12);
  // The stringers: a dark board under each side of the flight.
  for(const s of [l,r]){
    const h=deck-.15;
    trim.quad(at(s,landing,h),at(s,beebeRoadFoot,base+.063),at(s,beebeRoadFoot,base-.095),at(s,landing,h-.23),darkWood);
  }
}
export function addBeebeRoadDoor(trim,glass,ground){
  const {deck}=createBeebeRoadSite(ground);
  const at=(s,d,y)=>{const [x,z]=beebeRoadPoint(s,d);return [x,y,z];};
  // The photographed glazed exit leaf sits on the original south wall.
  const frame='#716350',sand='#d1c8b6',d=.031,h=deck+2.14;
  trim.quad(at(-.57,d,deck),at(.57,d,deck),at(.57,d,h),at(-.57,d,h),sand);
  trim.quad(at(-.49,d+.015,deck+.02),at(.49,d+.015,deck+.02),at(.49,d+.015,h-.062),at(-.49,d+.015,h-.062),frame);
  glass.quad(at(-.37,d+.026,deck+.69),at(.37,d+.026,deck+.69),at(.37,d+.026,h-.19),at(-.37,d+.026,h-.19),'#c4d0c7');
  trim.quad(at(-.43,d+.041,deck+.62),at(.43,d+.041,deck+.62),at(.43,d+.041,deck+.69),at(-.43,d+.041,deck+.69),frame);
  trim.quad(at(.25,d+.05,deck+.91),at(.40,d+.05,deck+.91),
    at(.40,d+.05,deck+.946),at(.25,d+.05,deck+.946),'#afac98');
}

export function addBeebeRoadGround(walks,trim,surface,ground,joins=null){
  const model=createBeebeRoadSite(ground);
  addBeebeRoadStair(trim,ground,model);
  for(const face of model.faces){
    // The west arm continues into College Road. Let the carriageway trim
    // the path to the actual curb, without dropping the road under it.
    if(joins&&face.some(([x])=>x< -228)){
      joins.push({face,way:'beebe',priority:1,batch:walks,color:'#666b69'});
      continue;
    }
    walks.quad(...face,'#666b69');
    surface.quad(...face);
  }
  for(const point of beebeRoadLights){
    const y=ground(...point),pole='#535d60';
    uprightTube(trim,point,y-.012,y+.185,.163,'#b4aba0');
    uprightTube(trim,point,y+.14,y+.67,.109,pole);
    uprightTube(trim,point,y+.67,y+.785,.123,'#c5cfcd');
    uprightTube(trim,point,y+.785,y+.824,.133,pole);
  }
  for(const [a,b] of model.edges){
    const [x,,z]=a,[X,,Z]=b;
    walks.quad(a,b,[X,ground(X,Z)-.033,Z],[x,ground(x,z)-.033,z],'#77746a');
  }
  // The ground views show exposed soil below the two main shrub groups.
  // Sample it under the existing canopy without changing the surveyed bank.
  for(const [x,z,rx,rz] of [[-238.9,-191.9,4.4,2.36],[-218.0,-192.5,2.63,2.96],[-210.8,-189.2,2.97,2.03]]){
    const at=(i,r)=>{const a=i*Math.PI/8,w=r*(1+.11*Math.sin(a*5)+.07*Math.cos(a*3)),u=x+Math.cos(a)*rx*w,v=z+Math.sin(a)*rz*w;return [u,ground(u,v)+.033,v];};
    for(let i=0;i<16;i++){
      const shade=i%3?'#77634f':'#806a53';
      walks.tri(at(i,0),at(i+1,.55),at(i,.55),shade);
      walks.quad(at(i,.55),at(i+1,.55),at(i+1,1),at(i,1),shade);
    }
  }
  const rail=beebeRoadPathRail,top=(x,z)=>ground(x,z)+.91;
  for(let i=1;i<rail.length;i++){
    const a=rail[i-1],b=rail[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const count=Math.ceil(length/2.35);
    for(let k=0;k<count;k++){
      const t=k/count,u=(k+1)/count;
      const [x,z]=a.map((v,i)=>v+t*(b[i]-v)),[X,Z]=a.map((v,i)=>v+u*(b[i]-v));
      const y=top(x,z),Y=top(X,Z),r=.029,dx=(Z-z)/length*r*count,dz=-(X-x)/length*r*count;
      uprightTube(trim,[x,z],y-.94,y,.029,'#41454a');
      trim.quad([x-dx,y,z-dz],[X-dx,Y,Z-dz],[X+dx,Y,Z+dz],[x+dx,y,z+dz],'#545b60');
      trim.quad([x,y+r,z],[X,Y+r,Z],[X,Y-r,Z],[x,y-r,z],'#393e41');
    }
  }
  const end=rail.at(-1),y=top(...end);
  uprightTube(trim,end,y-.94,y,.029,'#41454a');
}
