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
export const schneiderRoof={eave:41.4,ridge:48.6,halfWidth:7.72,block:{length:12.9,eave:43.6}};
export const billingsRoof={eave:44.3,rise:5.1};
export function schneiderRoofSurvey(survey,poly){
  const {eave,rise}=billingsRoof,low=40.9;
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
  const [nw,ne,se,sw]=[poly[8],poly[5],poly[6],poly[7]];
  const at=(from,to,distance)=>mix(from,to,distance/Math.hypot(to[0]-from[0],to[1]-from[1]));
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
