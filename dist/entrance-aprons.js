import {triangles} from './landscape-kit.js';
import {outsidePaving} from './paving-junction.js';
import {parkingSites} from './parking-sites.js';
import {drape} from './surface-fit.js';
import {foundersApronEnd,foundersPortal} from './green-side-steps.js';
import {modularEntryPlan} from './modulars-entry-site.js';

// These yards meet mapped walks and drives. Cut them together in makeGrounds
// so the foot surface follows the same triangles as the visible pavement.
export function addEntranceAprons(geo,ground,forecourt,walks,roads){
  const mix=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t];
  const length=([x,z],[u,v])=>Math.hypot(x-u,z-v);
  // The Services yard and Science drop-off run into surveyed lots. Trim
  // the concrete to the asphalt, including the notch in the Science lot.
  function lot(id){
    const site=parkingSites.find(p=>p.osmWay===id);
    if(!site)return [];
    return triangles(site.poly).map(([a,b,c])=>
      (b[0]-a[0])*(c[1]-a[1])>(c[0]-a[0])*(b[1]-a[1])?[a,b,c]:[a,c,b]);
  }
  const yard=lot(43840567),drop=lot(43840550);
  function strip(a,b,c,d,way,batch,color,lift,priority,masks=[]){
    // Sample the terrain along both axes, including under long ramps.
    const spacing=way===foundersPortal ? .55 : 1.5;
    const nx=Math.ceil(Math.max(length(a,c),length(b,d))/spacing);
    const nz=Math.ceil(Math.max(length(a,b),length(c,d))/spacing);
    const point=(i,j)=>mix(mix(a,c,i/nx),mix(b,d,i/nx),j/nz);
    function emit(...corners){
      let pieces=[corners.map(([x,z])=>[x,ground(x,z)+lift,z])];
      for(const ring of masks)pieces=pieces.flatMap(piece=>outsidePaving(piece,ring));
      for(const piece of pieces)for(let k=1;k+1<piece.length;k++){
        const face=[piece[0],piece[k],piece[k+1]];
        forecourt.push({face,way,priority,batch,color,apron:true});
      }
    }
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const p=point(i,j),q=point(i+1,j+1);
      drape(p,point(i+1,j),q,ground,emit);
      drape(p,q,point(i,j+1),ground,emit);
    }
  }
  function alongWall(poly,i,width,batch,color,lift,priority,masks){
    const a=poly[i],b=poly[(i+1)%poly.length],scale=width/length(a,b);
    const outer=([x,z])=>[x+(b[1]-a[1])*scale,z-(b[0]-a[0])*scale];
    strip(a,outer(a),b,outer(b),a,batch,color,lift,priority,masks);
  }

  // Join the Quad walk at grade. A short strip of turf previously split
  // the north door's approach where the terrain rises towards the Quad.
  const quad=foundersPortal.point;
  strip(quad(-1.72,foundersPortal.front),quad(1.72,foundersPortal.front),quad(-1.87,foundersApronEnd),quad(1.87,foundersApronEnd),
    foundersPortal,walks,'#686b67',.078,1.5);

  // The overhead image resolves the light concrete apron widening into the
  // curved drop-off. Short strips keep its surface on the sloping terrain.
  const apron=[[[250,-118.1],[252.2,-115.9]],[[250.3,-121.8],[253.4,-116.7]],
    [[252.2,-123.3],[256.9,-117.9]],[[253.8,-123.4],[257.8,-118.1]],[[256.3,-122.9],[259.9,-119.9]]];
  const science=geo.buildings.find(b=>b.name==='Science Center');
  if(science){
    for(let n=1;n<apron.length;n++)
      strip(...apron[n-1],...apron[n],apron,walks,n%2?'#c2bfb4':'#bdbbb0',.075,3,drop);
    // Both garden approaches between the laboratory wings.
    for(const i of [6,7,8,9,10,18,19,20])
      alongWall(science.poly,i,i===8||i===19?7:3.25,walks,'#b9b7aa',.068,3);
  }
  // The Services Building photo and orthophoto show a paved strip along
  // both long sides. Keep it below the asphalt where the drive turns in.
  const services=geo.buildings.find(b=>b.name==='Services Building');
  if(services)for(const i of [0,1,2,5])
    alongWall(services.poly,i,4,roads,'#a8a399',.075,1.5,yard);

  // A single 17 m gravel panel used to bridge a dip in front of the ramp.
  if(geo.buildings.some(b=>b.name==='Modular buildings')){
    const {entry,right,rampStart}=modularEntryPlan(ground);
    const at=(s,n)=>{const [x,,z]=entry.point(s,0,n);return [x,z];};
    const start=Math.min(-1.2,rampStart);
    strip(at(start,.04),at(start,4.4),at(right+1.2,.04),at(right+1.2,4.4),
      entry,walks,'#b9b6a8',.042,.5);
  }
}
