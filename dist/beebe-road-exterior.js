import {
  beebeRoadFoot, beebeRoadLights, beebeRoadPathRail, beebeRoadPoint, beebeRoadStair, createBeebeRoadSite,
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
  const {half,landing,tread,count,rail}=beebeRoadStair;
  const wood='#98724d',treadWood='#a68a63',darkWood='#74583d',point=beebeRoadPoint;
  const at=(s,d,y)=>{const [x,z]=point(s,d);return [x,y,z];};
  box(trim,point,-half,half,.004,landing,deck-.19,deck,treadWood);
  // Boarded sides from the landing and each tread down to the ground: the landing stands up to
  // 1.5 m over the bank, and without them the walker sees under the whole flight.
  const skirt=(d,e,y)=>{
    const low=f=>Math.min(y,ground(...point(-half,f))-.1),high=f=>Math.min(y,ground(...point(half,f))-.1);
    trim.quad(at(-half,d,low(d)),at(-half,e,low(e)),at(-half,e,y),at(-half,d,y),darkWood);
    trim.quad(at(half,e,high(e)),at(half,d,high(d)),at(half,d,y),at(half,e,y),darkWood);
  };
  skirt(.004,landing,deck-.19);
  for(let i=1;i<count;i++){
    const d=landing+(i-1)*tread,y=deck-i*rise;
    box(trim,point,-half,half,d-.021,d+tread,y-.063,y,i%2?treadWood:'#9e805a');
    skirt(d-.021,d+tread,y-.063);
  }
  for(const side of [-1,1]){
    const center=rail*side;
    for(const d of [.12,landing,beebeRoadFoot-.045]){
      const end=d>=landing+.01;
      const y=end?base:ground(...point(center,d))-.025;
      box(trim,point,center-.055,center+.055,d-.055,d+.055,y,topAt(d),wood);
    }
    for(const [d,e] of [[.12,landing],[landing,beebeRoadFoot-.045]]){
      const a=topAt(d),b=topAt(e),w=.067;
      trim.quad(at(center-w,d,a),at(center+w,d,a),at(center+w,e,b),at(center-w,e,b),wood);
      for(const s of [center-w,center+w])trim.quad(at(s,d,a),at(s,e,b),at(s,e,b-.075),at(s,d,a-.075),darkWood);
      const steps=Math.ceil((e-d)/.145);
      for(let i=1;i<steps;i++){
        const u=d+(e-d)*i/steps,top=topAt(u);
        trim.quad(at(center,u-.018,top-.84),at(center,u+.018,top-.84),
          at(center,u+.018,top-.055),at(center,u-.018,top-.055),treadWood);
      }
    }
    const h=deck-.15;
    trim.quad(at(center,landing,h),at(center,beebeRoadFoot,base+.063),
      at(center,beebeRoadFoot,base-.095),at(center,landing,h-.23),darkWood);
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

export function addBeebeRoadGround(walks,trim,surface,ground){
  const model=createBeebeRoadSite(ground);
  addBeebeRoadStair(trim,ground,model);
  for(const face of model.faces){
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
