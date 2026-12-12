import {stoneDavisForecourtLevel} from './stone-davis-site.js';
import {sampleGrid} from './swimming.js';

// Use the mapped vertices, in their original order. Only the short sections
// listed here are graded. A replacement way without the same endpoints gets
// the original terrain. Distances, widths and levels are in metres.
export function approachGrades(grid,paths=[]){
  if(grid.step>2)return [];
  const profiles=[];
  function section(kind,a,b,shoulder,options={}){
    const same=(p,q)=>p[0]===q[0]&&p[1]===q[1];
    for(const path of paths){
      if(path.kind!==kind)continue;
      const points=path.points;
      const first=points.findIndex(p=>same(p,a));
      if(first===-1)continue;
      const last=points.findIndex((p,i)=>i>first&&same(p,b));
      if(last===-1)continue;
      const line=[];
      function add(x,z){
        const raw=sampleGrid(grid,x,z);
        line.push([x,z,options.level?.(x,z,raw)??raw]);
      }
      for(let i=first;i<=last;i++){
        const [x,z]=points[i];
        if(i!==first&&options.interval){
          // Retain long, real crests instead of flattening a whole hillside.
          const [u,v]=points[i-1],n=Math.ceil(Math.hypot(x-u,z-v)/options.interval);
          for(let j=1;j<n;j++)add(u+(x-u)*j/n,v+(z-v)*j/n);
        }
        add(x,z);
      }
      profiles.push({line,shoulder,...options});
      return;
    }
  }
  // Keep the two lake paths at their own grades. They share one elevation
  // only at the fork below Lake House. Do not fill the surveyed water bed.
  section('path',[-385.7,91.4],[-322.8,148.4],2.6,{shore:true});
  section('path',[-324.4,141.2],[-385.4,107.7],2.6,{shore:true});
  section('path',[-391.4,51.3],[-385.7,91.4],2.45,{shore:true});
  section('path',[-295.3,156.3],[-259.4,168.5],2.5,{shore:true});
  // Alumnae Valley, Daffodil Hill and Whitin. The elevations inside
  // these bends sample the steep bank rather than the narrow footway.
  section('footway',[-401.2,9.3],[-354.6,-27.1],2.9,{shore:true});
  section('footway',[163,276.3],[237.2,265],2.7);
  section('footway',[225.4,-245.5],[183.2,-227.3],2.75);

  // The outer edge of each turnaround needs a level shoulder for the
  // curb, including at stations where the grid diagonal crosses a bend.
  section('service',[-187.7,-48.8],[-214.8,-52.3],3.45);
  section('service',[-210.4,-43.4],[-193.5,-46.1],3.05);
  section('service',[-421.3,-278.1],[-465.9,-294.2],3.85);
  section('service',[354.6,56.9],[304.4,41.4],3.9);
  section('service',[430.6,61.4],[456.7,103.4],3.55);
  section('service',[456.7,103.4],[456.7,103.4],3.95);
  section('service',[-358.7,111.9],[-375.1,75.2],3.65);
  section('service',[-399.6,16.3],[-397.8,40.1],3.55,{shore:true});
  section('service',[-409,26.4],[-416.7,27.1],3.2,{shore:true});
  section('service',[424.7,335.4],[414.1,340.7],3.4);
  // The fieldstone wall and the foot of the drive share the surveyed
  // Stone-Davis forecourt. Carry that plane into the turn so parking
  // triangles never span a step where we leave the wall's footprint.
  section('service',[201.3,194.1],[244.8,188.3],3.55,{
    join(x,z,level){
      const weight=Math.max(0,Math.min(1,(z-198)/2,(x-205)/6,(221-x)/3));
      return level+(stoneDavisForecourtLevel(x,z)-level)*weight;
    }
  });
  section('service',[267.6,266.2],[267.6,266.2],3.3);
  section('service',[596.5,-221.3],[620.6,-207.5],3.55);
  // Both drives share one sloped plane where the uphill fork diverges.
  section('service',[429.9,-103.3],[440.5,-128.3],3.15);
  section('service',[434.1,-111.6],[455.8,-121.1],3.25,
    {interval:6,level:(x,z,y)=>x<443?46.31+(x-434.1)*.055:y});
  section('service',[584.2,-61.2],[587.6,-43.9],3.45);
  section('service',[426.7,1],[425.9,-95.8],2.75,{interval:12});
  section('footway',[416.9,-6.4],[421,-94.3],2.15,{interval:9});
  section('service',[699.4,-123.2],[648,-145.7],3.55,{interval:10});

  // The route through the Washington Street bend includes two sidewalks.
  section('primary',[378.8,452.2],[443.1,382.1],7.4);
  section('service',[-8,-145.3],[25.2,-138.4],2.65);
  section('residential',[-866.3,752.4],[-888.6,714.9],7.4,{interval:8});
  section('residential',[-888.6,714.9],[-942.9,586.3],7.5,{interval:8});

  // At Weston the survey contains bare rail-cut ground at the abutments.
  // Extend the measured deck onto the adjacent road and footway, without
  // grading the railway underneath it. Both ends share a nearly level apron.
  const weston=paths.find(p=>p.osmWay===9335328&&p.bridge);
  const walk=paths.find(p=>p.osmWay===851927578&&p.bridge);
  if(weston?.deckElevation&&walk?.deckElevation){
    const top=weston.deckElevation;
    section('secondary',[480.9,-378.5],[496.3,-357.6],7.45,
      {level:(x,z,y)=>x>=496?top:x>=490?top-.42:y});
    section('secondary',[532.1,-305.3],[512.9,-333.2],7.3,
      {level:(x,z,y)=>x<=513?top:y});
    section('footway',[485.9,-381.2],[498.6,-363.7],2.4,
      {level:(x,z,y)=>x>498?walk.deckElevation:y});
    // The south sidewalk turns away from the road. Stay on the same
    // plane until it bends past the guard, then ease into the verge.
    section('footway',[520.3,-332.1],[523.1,-327.9],1.94,
      {level:(x,z,y)=>x<521?walk.deckElevation:47.13});
    section('footway',[527.3,-321.8],[538.1,-312.6],1.85,
      {level:(x,z,y)=>x>=530&&x<535?45.9-(x-530)*.09:y});
  }
  return profiles;
}
