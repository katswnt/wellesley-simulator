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

// The western wall of Schneider's long south range supplies the axes for
// the roof and its gables. Fading the plane at the north end conserves the
// measured junction with the taller cross range.
export const schneiderRoof={eave:41.4,ridge:48.6,halfWidth:7.72};

export function schneiderRoofSurvey(survey,poly){
  const [a,b]=poly.slice(7,9),dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const ux=dx/length,uz=dz/length,{eave,ridge,halfWidth}=schneiderRoof;
  return revisedHeights(survey,(x,z,y)=>{
    const east=x-a[0],south=z-a[1],along=east*ux+south*uz,across=-east*uz+south*ux;
    const weight=Math.max(0,Math.min(1,(length+5-along)/4,across+1,2*halfWidth+1-across));
    const pitch=Math.max(0,1-Math.abs(across-halfWidth)/halfWidth);
    return y+weight*(eave+(ridge-eave)*pitch-y);
  });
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
