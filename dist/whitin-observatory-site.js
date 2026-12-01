// 2021 Massachusetts USGS returns, in east/elevation/south campus metres.
// The third dome fell in vegetation classes. Independent fits to its lower
// vertical wall and its upper shell agree within 4 cm in plan.
export const whitinShells=[
  {x:229.76,z:-209.83,radius:3.94,equator:51.92,peakY:55.86,opening:.74,bearing:.05},
  {x:242.00,z:-188.89,radius:2.32,equator:51.91,peakY:54.23,opening:.44,bearing:-.43},
  {x:245.33,z:-179.35,radius:2.89,equator:52.66,peakY:55.55,opening:.92,bearing:-.87}
];
const drumX=245.32,drumZ=-179.38,wallRadius=2.66;

export function whitinObservatoryFootprint(b){
  if(b.domes===whitinShells)return b;
  const move=(x,z)=>{
    // Keep the existing connection fixed at the main wing, and take up the
    // offset along its short neck. The original circle was 3.25 m in radius.
    const blend=Math.min(1,Math.max(0,(z+186.35)/3.85));
    return [x+blend*(drumX-243.75+(x-243.75)*(wallRadius/3.25-1)),
      z+blend*(drumZ+179.30+(z+179.30)*(wallRadius/3.25-1))];
  };
  const poly=b.poly.map(([x,z],i)=>i>=9&&i<=62?move(x,z):[x,z]);
  const survey=b.roofSurvey,v=survey.v.slice();
  for(let i=0;i<v.length;i+=3){
    const x=v[i]/10,z=v[i+2]/10;
    if(z<=-186.35||x<239.5||x>248.3)continue;
    const [east,south]=move(x,z);v[i]=east*10;v[i+2]=south*10;
  }
  return {...b,poly,domes:whitinShells,roofSurvey:{...survey,v}};
}
