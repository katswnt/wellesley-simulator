import {crossings,drivewayAprons,shaferRack} from './fixture-data.js';

// Ribbons interpolate the elevations at their two curbs, which can sit above
// the bare-earth DEM on sloping streets. Fit paint to the visible pavement.
function pavementHeight(x,z,pavements,ground) {
  const near=[];
  for(const {pos} of pavements)for(let i=0;i<pos.length;i+=9) {
    const ax=pos[i],az=pos[i+2],bx=pos[i+3],bz=pos[i+5],cx=pos[i+6],cz=pos[i+8];
    if(Math.max(ax,bx,cx)<x-18||Math.min(ax,bx,cx)>x+18||
       Math.max(az,bz,cz)<z-18||Math.min(az,bz,cz)>z+18)continue;
    const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
    if(Math.abs(det)>1e-8)near.push({ax,az,bx,bz,cx,cz,ay:pos[i+1],by:pos[i+4],cy:pos[i+7],det});
  }
  return (x,z)=>{
    let y=ground(x,z)+.106;
    for(const p of near){
      const a=((p.bz-p.cz)*(x-p.cx)+(p.cx-p.bx)*(z-p.cz))/p.det;
      const b=((p.cz-p.az)*(x-p.cx)+(p.ax-p.cx)*(z-p.cz))/p.det;
      if(a>=-.001&&b>=-.001&&a+b<=1.001)y=Math.max(y,p.ay*a+p.by*b+p.cy*(1-a-b));
    }
    return y;
  };
}

function addCrossing(paint,row,pavements,ground,surface) {
  const [id,,,x,z,dx,dz,start,end,offset,width,first,last,count]=row;
  const apron=drivewayAprons[id];
  const height=pavementHeight(x,z,pavements,ground);
  function point(u,v,lift) {
    const lateral=v+offset;
    if(apron){
      const i=apron.findIndex(row=>row[0]>=lateral);
      if(i>0){
        const [a,b,c]=apron[i-1],[d,e,f]=apron[i],p=(lateral-a)/(d-a);
        u=Math.max(b+(e-b)*p,Math.min(c+(f-c)*p,u));
      }
    }
    const px=x+u*dx-lateral*dz,pz=z+u*dz+lateral*dx;
    return [px,height(px,pz)+lift,pz];
  }
  function strip(a,b,c,d,lift,color,paved=false) {
    const n=Math.ceil((b-a)/1.2);
    for(let i=0;i<n;i++) {
      const left=a+(b-a)*i/n,right=a+(b-a)*(i+1)/n;
      const corners=[point(left,c,lift),point(left,d,lift),point(right,d,lift),point(right,c,lift)];
      paint.quad(...corners,color);
      if(paved)surface?.quad(...corners);
    }
  }
  const half=width/2,line='#e7e5d9';
  // The OSM pedestrian way continues across the carriageway. Restore the
  // photographed asphalt in this span before placing the measured lines.
  if(apron){
    // At these driveway mouths the real curb flares across the sidewalk.
    for(let i=1;i<apron.length;i++){
      const [v0,left0,right0]=apron[i-1],[v1,left1,right1]=apron[i];
      const low=Math.min(left0,left1),high=Math.max(right0,right1);
      const tints=i===apron.length-1?['#8b8c88','#969691','#a09f96','#aba999']:['#868785'];
      for(let j=0;j<tints.length;j++){
        const a=v0+(v1-v0)*j/tints.length,b=v0+(v1-v0)*(j+1)/tints.length;
        strip(low,high,a-offset,b-offset,.05,tints[j],true);
      }
    }
  } else strip(start-.13,end+.13,-half-.24,half+.24,.05,'#868785',true);
  strip(start,end,-half,-half+.16,.077,line);
  strip(start,end,half-.16,half,.077,line);
  for(let i=0;i<count;i++){
    const u=first+(last-first)*i/(count-1);
    strip(u-.115,u+.115,-half+.15,half-.15,.078,line);
  }
}

function addShaferRack(paint,ground,surface) {
  const [x,z]=shaferRack;
  const pad=(u,v)=>[x+u,ground(x+u,z+v)+.15,z+v];
  const padCorners=[pad(-1.25,-2.05),pad(-1.25,2.05),pad(.8,2.05),pad(.8,-2.05)];
  paint.quad(...padCorners,'#b7b1a2');
  surface?.quad(...padCorners);
  const y=ground(x,z)+.15;
  // Galvanized parking rail alongside Shafer's west wall. The photographic
  // record locates the stand; its tubing and usable capacity are approximate.
  const rail='#a4aaa5';
  function tube(a,b) {
    const dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dy,dz);
    function pt(p,i) {
      const theta=i*Math.PI/3,s=.032*Math.sin(theta)/len;
      return [p[0]+.032*Math.cos(theta),p[1]+s*dz,p[2]-s*dy];
    }
    for(let i=0;i<6;i++)paint.quad(pt(a,i),pt(a,i+1),pt(b,i+1),pt(b,i),rail);
  }
  for(let i=0;i<4;i++){
    const center=z+(i-1.5)*.9;
    const profile=[[-.28,0],[-.28,.60],[-.21,.76],[0,.82],[.21,.76],[.28,.60],[.28,0]];
    for(let j=1;j<profile.length;j++) {
      const [u,h]=profile[j-1],[v,k]=profile[j];
      tube([x,y+h,center+u],[x,y+k,center+v]);
    }
  }
}

export function addCampusFixtures(paint,roads,walks,ground,surface) {
  for(const row of crossings)addCrossing(paint,row,[roads,walks],ground,surface);
  addShaferRack(paint,ground,surface);
}
