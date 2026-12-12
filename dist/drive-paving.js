import {greenDriveAprons} from './green-drive.js';
import {towerPlan,towerPassageLines} from './tower-court-passages.js';
import {driveColor} from './path-look.js';
import {roadLift} from './pavement-dimensions.js';
import {triangles} from './landscape-kit.js';

// These three ribbons already describe the entire surveyed Tower Court loop.
// Keep the ashlar building model separate from the pavement and its footing.
export function towerCourtLoop(p){
  if(p.kind!=='service')return false;
  const [west,,east]=towerPassageLines[0],at=(a,b)=>a[0]===b[0]&&a[1]===b[1];
  return at(p.points[0],west)||at(p.points[0],east)||at(p.points.at(-1),west);
}

// Carry the finish through the Green passages as far as the next open bend.
// Use the mapped way and bend rather than tinting a rectangle of the campus.
export function greenApproach(p,a,b){
  return p.osmWay===43317004&&a[1]>=-39.9||
    p.osmWay===9335491&&a[0]>1.6||
    p.osmWay===9335489&&b[1]<=74.1;
}

// Add aprons to the same priority pass as the ribbons. Subdivide before
// clipping so the triangulated slopes follow the lawn at the perimeter.
export function addDriveJunctions(joins,highways,ground){
  function apron(a,b,c){
    const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
    const ab=length(a,b),bc=length(b,c),ca=length(c,a);
    if(Math.max(ab,bc,ca)>2.5){
      if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a];
      else if(ca>ab&&ca>bc)[a,b,c]=[c,a,b];
      const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      apron(a,m,c);apron(m,b,c);
      return;
    }
    const face=[a,b,c].map(([x,z])=>[x,ground(x,z)+roadLift,z]);
    joins.push({face,priority:3,way:'green',batch:highways,color:driveColor});
  }
  for(const poly of greenDriveAprons)for(const face of triangles(poly))apron(...face);

  // The drive widens under the roof. The side arches stay aligned to the
  // same local frame as the portal masonry. Only this patch stays dry.
  const sheltered=highways.part('sheltered');
  function floor(u,v){
    const [x,z]=towerPlan(u,v);
    return [x,ground(x,z)+roadLift,z];
  }
  for(let i=0;i<4;i++)for(let j=0;j<5;j++){
    const u=-2.80+i*1.424,v=-7.39+j*1.38;
    const face=[floor(u,v),floor(u,v+1.38),floor(u+1.424,v+1.38),floor(u+1.424,v)];
    joins.push({face,priority:3,way:'tower',batch:sheltered,color:'#737472'});
  }
}
