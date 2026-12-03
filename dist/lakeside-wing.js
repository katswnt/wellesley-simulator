// MassGIS roofprint 215350_892749 and the spring 2025 aerial place the
// projecting hip and its recessed link. The 2021 laser returns set the pitch
// and eave heights. Local u runs across the wing and v toward the old shell.
export const lakesideStructureIndex=35;
const east=.9094,south=.4159,origin=[-691.13,887.16];
const point=(u,v)=>[origin[0]+east*u+south*v,origin[1]-south*u+east*v];
const across=([x,z])=>east*(x-origin[0])-south*(z-origin[1]);
const west=-1.38,outerEast=5.23,north=1.79,shoulder=9.31;
const wing=[point(west,shoulder),point(west,north),point(outerEast,north),point(outerEast,shoulder)];
const eastRecess=point(3.82,shoulder);

function wallJoin(poly){
  const a=poly[10],b=poly[11],t=(west-across(a))/(across(b)-across(a));
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
}

export function lakesideBuildingFootprint(building){
  const {poly}=building;
  return {...building,poly:[...poly.slice(0,11),wallJoin(poly),...wing,eastRecess,...poly.slice(11)]};
}

export function addLakesideWing(poly,hAt,{wall,trim,roofs},wallColor,roofColor){
  const roofPoint=(u,v,y)=>{const [x,z]=point(u,v);return [x,y,z];};
  const eave=44.2,ridge=46.3,linkRidge=45.22;
  const [a,b,c,d]=[
    [west-.13,shoulder+.13],[west-.13,north-.13],[outerEast+.13,north-.13],[outerEast+.13,shoulder+.13]
  ].map(([u,v])=>roofPoint(u,v,eave));
  const front=roofPoint(1.93,3.9,ridge),back=roofPoint(1.93,7.55,ridge);
  const uv=([x,,z])=>[x/3,z/3];
  const triangle=(p,q,r)=>roofs.tri(p,q,r,roofColor,[p,q,r].map(uv));
  const slope=(p,q,r,s)=>roofs.quad(p,q,r,s,roofColor,[p,q,r,s].map(uv));
  triangle(b,front,c);
  triangle(d,back,a);
  slope(a,back,front,b);
  slope(c,front,back,d);

  // The link runs under the rear hip and into the existing roof. Its walls
  // stop at the existing shell, while the roof overlaps at the junction.
  const linkWest=wallJoin(poly),linkEast=poly[11];
  const join=(p,y)=>[p[0]+.52*south,y,p[1]+.52*east];
  const westEnd=join(linkWest,eave),eastEnd=join(linkEast,eave);
  const linkStart=8.85,linkWestStart=roofPoint(west-.1,linkStart,eave);
  const linkEastStart=roofPoint(3.89,linkStart,eave);
  const ridgeStart=roofPoint(1.6,linkStart,linkRidge),ridgeEnd=roofPoint(1.6,12.27,linkRidge);
  slope(linkWestStart,westEnd,ridgeEnd,ridgeStart);
  slope(ridgeStart,ridgeEnd,eastEnd,linkEastStart);

  const ring=[linkWest,...wing,eastRecess,linkEast];
  for(let i=0;i<ring.length-1;i++){
    const p=ring[i],q=ring[i+1];
    const length=Math.hypot(q[0]-p[0],q[1]-p[1]);
    const base=Math.min(hAt(...p),hAt(...q),hAt((p[0]+q[0])/2,(p[1]+q[1])/2))-.3;
    const low=[p[0],base,p[1]],far=[q[0],base,q[1]],top=[p[0],eave,p[1]],end=[q[0],eave,q[1]];
    const u=length/3.5,v=(eave-base)/3.5;
    wall.quad(low,far,end,top,wallColor,[[0,0],[u,0],[u,v],[0,v]]);
    const dx=(q[1]-p[1])*.03/length,dz=(p[0]-q[0])*.03/length;
    const fascia=([x,y,z],drop=0)=>[x+dx,y-drop,z+dz];
    trim.quad(fascia(top,.13),fascia(end,.13),fascia(end),fascia(top),'#aaa08f');
  }
}
