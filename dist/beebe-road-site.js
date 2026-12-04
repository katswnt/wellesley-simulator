import {foot, triangleFanHeight, walkingClearance} from './walk-geometry.js';

// July 2017 Street View shows the wood stair and asphalt T below the Quad.
// The 2019 view from College Road still shows the stair. The survey sets the
// masonry alignment and site grade. The woodwork dimensions are estimates.
const southWest=[-225.79,-196.05],southEast=[-213.72,-196.72];
const dx=southEast[0]-southWest[0],dz=southEast[1]-southWest[1];
const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
const station=2.94,cx=southWest[0]+ux*station,cz=southWest[1]+uz*station;
export const beebeRoadPoint=(s=0,d=0)=>[cx+ux*s-uz*d,cz+uz*s+ux*d];
const local=(x,z)=>[(x-cx)*ux+(z-cz)*uz,-(x-cx)*uz+(z-cz)*ux];
export const beebeRoadStair={half:.86,landing:1.29,tread:.30,count:9,rail:.81};
const {half,landing,tread,count,rail}=beebeRoadStair;
export const beebeRoadFoot=landing+(count-1)*tread;
export const beebeRoadTreads=Array.from({length:count},(_,i)=>
  [-half,half].map(s=>beebeRoadPoint(s,landing+i*tread)));
export const beebeRoadSteps=[
  beebeRoadPoint(-half,0),beebeRoadPoint(half,0),beebeRoadPoint(half,beebeRoadFoot),beebeRoadPoint(-half,beebeRoadFoot)
];
export const beebeRoadStairRails=[-rail,rail].map(s=>[beebeRoadPoint(s,.10),beebeRoadPoint(s,beebeRoadFoot)]);

const cross=[[-235.44,-172.38],[-231.8,-172.7],[-227.3,-172.8],[-222.2,-174.06],[-216.8,-175.95],
  [-212.0,-177.19],[-207.5,-179.0],[-204.8,-183.5],[-202.72,-188.05],[-199.6,-192.9],
  [-198.0,-198.15],[-195.72,-203.2],[-193.20,-207.94],[-193.28,-211.05]];
const spur=[beebeRoadPoint(0,beebeRoadFoot),[-222.01,-189.0],[-220.95,-185.6],
  [-219.62,-180.24],[-217.96,-176.99]];
const across=(points,width)=>points.map(([x,z],i)=>{
  const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const vx=-(b[1]-a[1])/l,vz=(b[0]-a[0])/l;
  return [[x-vx*width,z-vz*width],[x,z],[x+vx*width,z+vz*width]];
});
const crossRows=across(cross,.94),spurRows=across(spur,half);
// The spur meets the inside edge on either side of the cross-path bend.
const [from]=crossRows[3],[join]=crossRows[4],[next]=crossRows[5];
const toward=(p,q,d)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);return p.map((v,i)=>v+(q[i]-v)*d/l);};
spurRows[0]=[beebeRoadPoint(half,beebeRoadFoot),spur[0],beebeRoadPoint(-half,beebeRoadFoot)];
spurRows[spurRows.length-1]=[toward(join,next,.83),join,toward(join,from,.83)];

const outline=rows=>rows.map(([a])=>a).concat(rows.toReversed().map(([, ,c])=>c));
export const beebeRoadPathPlans=[outline(crossRows),outline(spurRows)];
export const beebeRoadPathRail=crossRows.slice(2,-2).map(([,m,p])=>[p[0]+(p[0]-m[0])*.19,p[1]+(p[1]-m[1])*.19]);
export const beebeRoadLights=spurRows.slice(1,-1).flatMap(([a,b,c])=>[a,c].map(p=>
  [p[0]+(p[0]-b[0])*.43,p[1]+(p[1]-b[1])*.43]));
export const beebeRoadPlanting=[
  [-242.4,-191.2,1.33,1.36,1.96],[-239.7,-192.0,1.48,1.46,2.35],[-237.8,-191.0,1.0,.96,1.76],
  [-235.1,-189.3,.83,.82,1.24],[-231.2,-189.7,.64,.65,.76],[-227.8,-186.6,.74,.77,1.19],
  [-224.6,-183.8,.67,.69,1.16],[-217.2,-190.7,1.11,1.13,1.51],[-216.1,-189.5,.91,.84,1.25],
  [-212.3,-188.8,1.06,1.04,1.63],[-207.4,-188.7,.77,.84,1.16],[-204.9,-193.6,.91,.88,1.41],
  [-204.1,-196.7,1.15,.97,1.64],[-197.6,-187.5,1.09,1.05,1.62],[-197,-189.2,.86,.93,1.35],
  [-195.45,-194.9,1.22,1.02,1.51],[-193.9,-199.2,.97,.9,1.40],[-192.45,-201.4,1.10,.94,1.55]
];
// Additional saplings and young trees seen on the drop side of the walk.
export const beebeRoadTrees=[
  [-215.3,-170.6,11.6,4.5,3.9,12,.25,.93,.16,.23],
  [-208.0,-173.6,7.8,2.6,2.3,40,.21,.88,.09,-.05],
  [-203.4,-178.7,6.3,2.1,1.9,35,.16,.85,.03,-.08],
  [-195.1,-182.4,13.6,4.4,4.1,21,.23,.90,.09,.15],
  [-191.3,-191.4,9.4,3.7,2.6,63,.20,.85,-.06,.15],
  [-217.8,-188.8,6.5,2.7,2.2,41,.21,.82,.07,-.21],
  [-226.1,-185.0,7.4,2.4,2.0,78,.21,.85,.12,.12]
];
const near=(x,z)=>x> -237&&x< -190&&z> -213&&z< -169;
const spurLift=.062,crossLift=.13;

export function createBeebeRoadSite(ground){
  const base=ground(...spur[0])+spurLift;
  const rise=.166,deck=base+rise*count;
  const topAt=d=>deck+.89-rise*Math.min(count,Math.max(0,(d-landing)/(beebeRoadFoot-landing)*count));
  function heights(rows,main){
    const dense=rows.slice(1).flatMap((row,i)=>{
      const prev=rows[i],n=Math.ceil(Math.hypot(row[1][0]-prev[1][0],row[1][1]-prev[1][1])/.85);
      return Array.from({length:n},(_,k)=>prev.map(([x,z],j)=>[
        x+(row[j][0]-x)*k/n,z+(row[j][1]-z)*k/n
      ]));
    }).concat([rows.at(-1)]);
    return dense.map((row,i)=>row.map(([x,z])=>{
      // The asphalt clears the triangulated survey between sampled vertices.
      // Taper into the surveyed surface at the existing roads, which are
      // built independently from these faces.
      const d=Math.hypot(row[1][0]-join[0],row[1][1]-join[1]);
      const end=Math.min(i,dense.length-1-i),lift=main ? .012+(crossLift-.012)*Math.min(1,end/5):
        spurLift+(crossLift-spurLift)*Math.max(0,1-d/3.2);
      return [x,i===0&&!main?base:ground(x,z)+lift,z];
    }));
  }
  const pavedRows=[heights(crossRows,true),heights(spurRows,false)];
  const faces=pavedRows.flatMap(rows=>rows.slice(1).flatMap((row,i)=>{
    const [l,c,r]=rows[i];
    return [[l,c,row[1],row[0]],[c,r,row[2],row[1]]];
  }));
  const strips=faces.map(face=>({face,w:Math.min(...face.map(p=>p[0])),e:Math.max(...face.map(p=>p[0])),
    n:Math.min(...face.map(p=>p[2])),s:Math.max(...face.map(p=>p[2]))}));
  function height(x,z){
    if(!near(x,z))return null;
    const [s,d]=local(x,z);
    if(Math.abs(s)<=half&&d>=0&&d<beebeRoadFoot){
      const step=d<landing?0:1+Math.floor((d-landing)/tread);
      return deck-step*rise;
    }
    let top=null;
    for(const {face,w,e,n,s} of strips){
      if(x<w||x>e||z<n||z>s)continue;
      const y=triangleFanHeight(x,z,face);
      if(y!==null)top=top===null?y:Math.max(top,y);
    }
    return top;
  }
  function guard(x,z,feet=-Infinity,margin=walkingClearance){
    if(!near(x,z))return false;
    const [s,d]=local(x,z);
    if(d>.1&&d<beebeRoadFoot&&Math.abs(Math.abs(s)-rail)<margin+.055&&feet<topAt(d))return true;
    if(beebeRoadLights.some(([u,v])=>Math.hypot(x-u,z-v)<margin+.125&&feet<ground(u,v)+.83))return true;
    for(let i=1;i<beebeRoadPathRail.length;i++){
      const a=beebeRoadPathRail[i-1],b=beebeRoadPathRail[i],p=foot(x,z,a,b);
      if(Math.hypot(x-p[0],z-p[1])<margin+.055&&feet<ground(...p)+.92)return true;
    }
    return false;
  }
  const edges=pavedRows.flatMap(rows=>rows.slice(1).flatMap((row,i)=>[
    [rows[i][0],row[0]],[rows[i][2],row[2]]
  ]));
  return {base,deck,rise,faces,edges,topAt,height,guard,paving:(x,z)=>height(x,z)!==null};
}
