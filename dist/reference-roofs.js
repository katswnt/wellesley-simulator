// Local roof revisions informed by exterior photographs and the MassGIS
// aerial. The archived survey and plan footprints retain the original data.
// Elevations and plan coordinates below are in metres.
function revisedHeights(survey,heightAt){
  const v=[...survey.v];
  for(let i=0;i<v.length;i+=3)v[i+1]=Math.round(10*heightAt(v[i]/10,v[i+2]/10,v[i+1]/10));
  return {...survey,v};
}

// The street photo shows a continuous hip above a nearly level break in
// the mansard. The lower side additions still follow the survey.
export function fiskeRoofSurvey(survey){
  const eastLength=Math.hypot(2.9,15.4),ux=2.9/eastLength,uz=15.4/eastLength;
  return revisedHeights(survey,(x,z,y)=>{
    // In front of the middle range's south wall the survey reads the one-storey entry projection's flat roof;
    // two stray high returns within 2.6 m of its front are that roof too (Google Earth 3D, 2022).
    const t=(x-497.7)*-.983+(z+248.5)*.183,d=(x-497.7)*-.183+(z+248.5)*-.983;
    if(t>1&&t<15.4&&d>-.5&&d<2.6&&y>52)return 50.9;
    const dx=x-509.2,dz=z+261.2;
    const along=dx*ux+dz*uz,inset=-dx*uz+dz*ux;
    const toEave=Math.min(along,eastLength-along,inset,13.6-inset);
    if(toEave<-.35&&!(toEave>-2.1&&y>59.2))return y;
    return 59.5+Math.max(0,toEave)*.40;
  });
}

// The 2025 aerial resolves three distinct roof ranges on this shared outline.
// Keep the mapped corners. Give the link and the upper roofs separate eaves
// at their common wall, where a continuous height field used to invent a slope.
// The September 2012 panoramas from the west and south-west show the south end of the
// Schneider range as a two-storey block, its eave about 6.7 m over the ground, under a roof
// hipped at the south. Its west face carries the oculus gable. The block runs 12.9 m north of
// the south wall, to the arched gable beside it; north of that the eave drops to 41.4 m.
// The 2021 survey's building returns put the range's north gable 1.6 m north of the mapped corner where the
// east wall meets the link (the ridge runs on to there and drops straight to the link's roof), and that flat
// link at 41.2 m (median of about 1,500 returns between the gable and Billings).
export const schneiderRoof={eave:41.4,ridge:48.6,halfWidth:7.72,block:{length:12.9,eave:43.6},north:1.6,link:41.2};
export const billingsRoof={eave:44.3,rise:5.1};
export function schneiderRoofSurvey(survey,poly){
  const {eave,rise}=billingsRoof,low=schneiderRoof.link;
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const v=[],t=[],edges=[];
  const vertex=([x,z],height)=>{
    const id=v.length/3;
    v.push(Math.round(x*10),Math.round(height*10),Math.round(z*10));
    return id;
  };
  const face=(a,b,c,d)=>{t.push(a,b,c);if(d!==undefined)t.push(a,c,d);};
  // Billings occupies the north cross range. Short hips meet the end gables.
  const backLeft=mix(poly[0],poly[11],11.12/8.98);
  const north=[poly[0],poly[1],poly[2],backLeft];
  const n=north.map(p=>vertex(p,eave));
  const westEnd=mix(north[0],north[3],.5),eastEnd=mix(north[1],north[2],.5);
  const west=vertex(mix(westEnd,eastEnd,.065),eave+rise);
  const east=vertex(mix(westEnd,eastEnd,.935),eave+rise);
  face(n[0],n[1],east,west);face(n[1],n[2],east);
  face(n[2],n[3],west,east);face(n[3],n[0],west);edges.push(n);

  const link=[poly[10],poly[11],backLeft,poly[3],poly[4],poly[5],poly[8],poly[9]];
  const l=link.map(p=>vertex(p,low));
  face(l[0],l[1],l[2]);face(l[0],l[2],l[6],l[7]);
  face(l[2],l[3],l[4],l[5]);face(l[2],l[5],l[6]);edges.push(l);

  // The north end of the south wing is a brick gable over its level 41.4 m eave. The two-storey
  // block at the south end is hipped; where its higher eave meets the lower range, a brick
  // step closes each side under the common ridge.
  const {ridge,block}=schneiderRoof,low2=schneiderRoof.eave;
  const at=(from,to,distance)=>mix(from,to,distance/Math.hypot(to[0]-from[0],to[1]-from[1]));
  const [se,sw]=[poly[6],poly[7]],nw=at(poly[8],sw,-schneiderRoof.north),ne=at(poly[5],se,-schneiderRoof.north);
  const southMid=mix(sw,se,.5),northMid=mix(nw,ne,.5),wing=Math.hypot(northMid[0]-southMid[0],northMid[1]-southMid[1]);
  const pitch=(ridge-block.eave)/schneiderRoof.halfWidth;
  const westLow=at(sw,nw,block.length+.05),westHigh=at(sw,nw,block.length);
  const eastLow=at(se,ne,block.length+.05),eastHigh=at(se,ne,block.length);
  const h=[vertex(nw,low2),vertex(ne,low2),vertex(eastLow,low2),vertex(eastHigh,block.eave),
    vertex(se,block.eave),vertex(sw,block.eave),vertex(westHigh,block.eave),vertex(westLow,low2)];
  const near=vertex(northMid,ridge),step=vertex(mix(southMid,northMid,block.length/wing),ridge);
  const apex=vertex(mix(southMid,northMid,(ridge-block.eave)/pitch/wing),ridge);
  face(h[0],near,step,h[7]);face(near,h[1],h[2],step);
  face(h[6],step,apex,h[5]);face(step,h[3],h[4],apex);face(h[4],h[5],apex);
  edges.push(h);
  const gableFaces=[[h[0],h[1],near],[h[7],step,h[6]],[h[3],step,h[2]]];
  return {...survey,v,t,edges,gableFaces};
}

// A hipped wing and a narrow roof link are visible in the aerial. Remove
// the isolated low returns that place holes in these roof planes.
const lakesideCorrections=new Map([
  ['-691.7,899.3',45.2],['-692.5,900.7',45.6],['-691,902.4',46.2],['-682.1,899.2',46.7]
]);
export function lakesideRoofSurvey(survey){
  return revisedHeights(survey,(x,z,y)=>lakesideCorrections.get(`${x},${z}`)??y);
}

// Stone-Davis's two end walls are gabled. The spring 2025 orthophoto shows
// the central ridge bending with the residence wings; the raw height field
// draws nearly vertical fins where it bridges dormers and the eaves. Keep the
// surveyed roof's plan and mesh, and restore the linked pitches from its eaves.
const stoneDavisEaves=[53.7,53.7,53.7,53.7,53.7,53.7,54.1,54.1,51.1,51.1,51.1,51.1,53.8,53.8,53.8,53.8,53.8,50.3,50.3,50.3,50.3,53.7,54.3];
export function stoneDavisRoofSurvey(survey,poly){
  const eaves=poly.flatMap((a,i)=>{
    if(i===9||i===18)return [];
    const k=(i+1)%poly.length,b=poly[k],dx=b[0]-a[0],dz=b[1]-a[1];
    return [{a,dx,dz,length2:dx*dx+dz*dz,y:stoneDavisEaves[i],dy:stoneDavisEaves[k]-stoneDavisEaves[i]}];
  });
  return revisedHeights(survey,(x,z)=>{
    const endWeight=Math.max(0,1-(x-151)/14,1-(248-x)/14);
    const pitch=1.17-.31*endWeight;
    return Math.min(61.7,...eaves.map(({a,dx,dz,length2,y,dy})=>{
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/length2));
      return y+t*dy+pitch*Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
    }));
  });
}

// Acorns: gables at the photographed pitch over the 14-edge plan. The July 2017 panoramas show both
// gable ends steeper than the old fitted roof; the 2021 survey's own slopes read 21 degrees, and its
// ridges fix the heights. Plan frame: a runs south-east along the long walls from corner 0, c north-east.
// The main range's ridge runs from the north-west end (edge 0) to its apex on the south-east gable
// end (edge 8); the cross range's ridge runs from the main roof to its apex on the north-east gable
// end (edge 3); the lakeside block between them stands taller and wider; a flat porch roof fills the
// corner south-east of it. The survey's returns put the lakeside ridge at 41.69 m (fit rms 0.03 m); the stored
// survey's ridge point had been rounded down to 41.5 m when it was thinned, and now carries 41.7 m. No photograph
// sees that block's pitch; 20.3 degrees from that ridge meets the survey's eaves (39.7 m) on its south-west wall.
export const acornsRoof={pitch:23,main:{c:4.5,west:40.97,east:40.77},cross:{a:10.25,ridge:40.80,from:6.4,to:14.5},
  middle:{c:2.4,ridge:41.7,pitch:20.3,from:10.45,to:21.7},porch:{height:39.7,from:21.7,to:25.1,below:1.0}};
export function acornsRoofSurvey(survey,poly){
  const o=poly[0],e=[poly[6][0]-poly[5][0],poly[6][1]-poly[5][1]],len=Math.hypot(...e),A=[e[0]/len,e[1]/len],C=[A[1],-A[0]];
  const toPlan=([x,z])=>[(x-o[0])*A[0]+(z-o[1])*A[1],(x-o[0])*C[0]+(z-o[1])*C[1]];
  const toMap=(a,c)=>[o[0]+a*A[0]+c*C[0],o[1]+a*A[1]+c*C[1]];
  const {pitch,main,cross,middle,porch}=acornsRoof,t=Math.tan(pitch*Math.PI/180);
  const height=(a,c)=>{
    const ridge=main.west+(main.east-main.west)*Math.max(0,Math.min(1,(a-5.6)/23.4));
    let h=ridge-t*Math.abs(c-main.c);
    if(a>=cross.from-.01&&a<=cross.to+.01)h=Math.max(h,cross.ridge-t*Math.abs(a-cross.a));
    if(a>=middle.from+.16&&a<=middle.to-.16)h=Math.max(h,middle.ridge-Math.tan(middle.pitch*Math.PI/180)*Math.abs(c-middle.c));
    if(a>=porch.from-.01&&a<=porch.to+.01&&c<porch.below)h=Math.max(h,porch.height);
    return h;
  };
  // Grid lines: the plan's own lines (corners within 0.15 m merged), the ridges, the steps, and fill.
  const cluster=values=>{const s=[...values].sort((p,q)=>p-q),out=[];for(const v of s){const last=out.at(-1);if(last&&v-last.at(-1)<.15)last.push(v);else out.push([v]);}return out.map(g=>g.reduce((p,q)=>p+q,0)/g.length);};
  const plan=poly.map(toPlan);
  const fill=(lines,step)=>{lines=cluster(lines);const out=[];lines.forEach((v,i)=>{out.push(v);const next=lines[i+1];if(next!==undefined){const k=Math.ceil((next-v)/step);for(let j=1;j<k;j++)out.push(v+(next-v)*j/k);}});return out;};
  const as=fill([...plan.map(p=>p[0]),cross.a,middle.from,middle.from+.2,middle.to-.2,middle.to,porch.to],4);
  const cs=fill([...plan.map(p=>p[1]),main.c,middle.c,porch.below],3);
  const inside=(x,z)=>{let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)r=!r;}return r;};
  const v=[],t3=[],ids=new Map();
  const node=(i,j)=>{const key=i+','+j;if(!ids.has(key)){let [x,z]=toMap(as[i],cs[j]);
    for(const p of poly)if(Math.hypot(p[0]-x,p[1]-z)<.15){x=p[0];z=p[1];}
    ids.set(key,v.length/3);v.push(Math.round(x*10),Math.round(height(as[i],cs[j])*10),Math.round(z*10));}return ids.get(key);};
  for(let i=0;i+1<as.length;i++)for(let j=0;j+1<cs.length;j++){
    if(!inside(...toMap((as[i]+as[i+1])/2,(cs[j]+cs[j+1])/2)))continue;
    const a=node(i,j),b=node(i+1,j),c=node(i+1,j+1),d=node(i,j+1),H=id=>v[id*3+1];
    if(Math.abs(H(a)-H(c))<=Math.abs(H(b)-H(d)))t3.push(a,b,c,a,c,d);else t3.push(a,b,d,b,c,d);
  }
  for(let k=0;k<t3.length;k+=3){const [a,b,c]=t3.slice(k,k+3);if((v[b*3]-v[a*3])*(v[c*3+2]-v[a*3+2])-(v[b*3+2]-v[a*3+2])*(v[c*3]-v[a*3])>0){t3[k+1]=c;t3[k+2]=b;}}
  // The eave ring: every used node on each plan edge, in order from corner 0.
  const used=[...new Set(t3)],ring=[];
  poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],dx=q[0]-p[0],dz=q[1]-p[1],l2=dx*dx+dz*dz;
    const on=used.map(id=>{const x=v[id*3]/10,z=v[id*3+2]/10,s=((x-p[0])*dx+(z-p[1])*dz)/l2;return [id,s,Math.hypot(x-p[0]-s*dx,z-p[1]-s*dz)];})
      .filter(([,s,d])=>s>-.01&&s<.999&&d<.12).sort((m,n)=>m[1]-n[1]);
    for(const [id] of on)if(!ring.includes(id))ring.push(id);});
  return {...survey,v,t:t3,edges:[ring]};
}
