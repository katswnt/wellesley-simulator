import {geo} from './map-data.js';
import {roadLift} from './pavement-dimensions.js';

// Museum-side sidewalk visible from both ends of the service drive, July 2017.
// The forecourt end is flush sandstone aggregate. At the parking bend the
// narrow concrete strip drops to the existing drive instead of ending in a step.
const [wallSouth,wallNorth]=geo.buildings[46].poly.slice(6,8);
const wallX=z=>wallSouth[0]+(wallNorth[0]-wallSouth[0])*(z-wallSouth[1])/(wallNorth[1]-wallSouth[1]);
const straightRows=Array.from({length:19},(_,i)=>{
  const z=-47.2-i*.975,inner=wallX(z)-.025;
  return [z,inner,inner+1.87,.185];
});
const rows=[
  // Blend in beneath the existing plaza surface before the seam.
  [-41.1,-128.64,-126.64,roadLift+.001],[-42.25,-128.03,-126.03,.126],
  [-43.45,-127.6,-125.55,.15],
  [-44.55,-126.50,-124.34,.177],[-46.1,-126.1,-124.0,.177],
  ...straightRows,
  [-65.9,-120.97,-118.88,.176],[-67.3,-121.36,-118.57,.163],
  [-68.7,-121.54,-118.54,.132],[-70.0,-121.55,-118.76,roadLift+.004],
  [-71.2,-121.60,-119.4,roadLift+.004]
];

const insideRow=([z,x])=>[x,z];
const outsideRow=([z,,x])=>[x,z];
export const davisAccessPlan=[...rows.map(insideRow),...rows.map(outsideRow).reverse()];

export function davisAccessPaving(x,z){
  if(x< -128.65||x> -118.5||z>rows[0][0]||z<rows.at(-1)[0])return false;
  const i=rows.findIndex(row=>row[0]<=z);
  if(i===0)return x>=rows[0][1]&&x<=rows[0][2];
  const [az,ax,ax2]=rows[i-1],[bz,bx,bx2]=rows[i],t=(z-az)/(bz-az);
  return x>=ax+(bx-ax)*t&&x<=ax2+(bx2-ax2)*t;
}

export function addDavisAccessWalk(batch,surface,ground){
  function vertices([z,inner,outer,lift]){
    const current=ground(outer,z);
    return [
      [inner,ground(inner,z)+lift,z],
      [outer,current+lift,z],
      [outer,current+roadLift-.013,z]
    ];
  }
  let previous=vertices(rows[0]);
  for(let i=1;i<rows.length;i++){
    const next=vertices(rows[i]);
    const deck=[previous[0],previous[1],next[1],next[0]];
    const concrete=i%3===0?'#c9c4b8':'#c4bfb3';
    batch.quad(...deck,concrete);
    surface.quad(...deck);
    if(rows[i][0]< -47.2)batch.quad(previous[1],previous[2],next[2],next[1],'#aaa498');
    previous=next;
  }
}
