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
export const schneiderRoof={eave:41.4,ridge:48.6,halfWidth:7.72};
export const billingsRoof={eave:47.25,rise:5.1};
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

  // Each gable is a brick triangle above the level eave of the south wing.
  const south=[poly[8],poly[5],poly[6],poly[7]];
  const h=south.map(p=>vertex(p,schneiderRoof.eave));
  const near=vertex(mix(south[0],south[1],.5),schneiderRoof.ridge);
  const far=vertex(mix(south[3],south[2],.5),schneiderRoof.ridge);
  face(h[0],near,far,h[3]);face(near,h[1],h[2],far);
  edges.push(h);
  const gableFaces=[[h[0],h[1],near],[h[2],h[3],far]];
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
