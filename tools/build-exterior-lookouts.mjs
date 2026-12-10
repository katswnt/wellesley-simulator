// Find a public path viewpoint for each directory destination. These are
// simulator camera positions; the guide records the evidence for each facade.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {buildings} from '../dist/room-directory.js';
import {geo} from '../dist/map-data.js';
import {exteriorViews} from '../dist/exterior-views.js';
import {contains,extent} from '../dist/landscape-kit.js';

const sidewalks=[];
for(const p of geo.paths){
  if(!['footway','path','pedestrian','steps','service','residential','cycleway','unclassified','track'].includes(p.kind))continue;
  for(let i=1;i<p.points.length;i++){
    const [x,z]=p.points[i-1],[u,v]=p.points[i],steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/4));
    for(let j=0;j<steps;j++)sidewalks.push([x+(u-x)*j/steps,z+(v-z)*j/steps]);
  }
}
const blockers=geo.buildings.map(b=>({b,box:extent(b.poly)}));
const within=(x,z,[l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b;
const wallAt=(x,z,buildings)=>buildings.some(({b,box})=>within(x,z,box)&&contains(b.poly,x,z)&&!b.holes?.some(h=>contains(h,x,z)));
const clean=values=>values.map(v=>+v.toFixed(2));
function getView(b){
  const shell=geo.buildings[b.footprint],box=extent(shell.poly),w=box[2]-box[0],h=box[3]-box[1];
  const [x,z]=b.door,[cx,cz]=b.center;
  const [tx,tz]=[x+.32*(cx-x),z+.32*(cz-z)];
  const nx=(b.arrival[0]-x)/3.2,nz=(b.arrival[1]-z)/3.2;
  const range=Math.max(15,Math.min(45,Math.hypot(w,h)*.50));
  const nearby=blockers.filter(({box:[l,t,r,d]})=>r>x-95&&l<x+95&&t<z+95&&d>z-95);
  const other=nearby.filter(({b})=>b!==shell);
  const trees=geo.trees.filter(t=>Math.hypot(t[0]-x,t[1]-z)<95);
  let chosen=b.arrival,best=-Infinity;
  for(const pos of sidewalks){
    const [vx,vz]=pos,dx=vx-x,dz=vz-z,d=Math.hypot(dx,dz);
    if(d<5||d>85||wallAt(vx,vz,nearby))continue;
    const facing=(dx*nx+dz*nz)/d;
    if(facing<-.02)continue;
    let score=24*facing-Math.abs(d-range)*.9;
    const len=Math.hypot(tx-vx,tz-vz),ux=(tx-vx)/len,uz=(tz-vz)/len;
    // Nearby walls and trees close to the lens can hide the whole facade.
    for(let j=2;j<len-1;j+=2)if(wallAt(vx+j*ux,vz+j*uz,other)){score-=100;break;}
    for(const [ax,az] of trees){
      const a=(ax-vx)*ux+(az-vz)*uz,cross=Math.abs((ax-vx)*uz-(az-vz)*ux);
      if(a>-.8&&a<Math.min(len,8)&&cross<2.7)score-=(2.7-cross)*(8-a);
    }
    if(score>best){chosen=pos;best=score;}
  }
  const distance=Math.hypot(chosen[0]-tx,chosen[1]-tz);
  const pitch=-Math.min(.24,Math.atan2(Math.max(1,shell.height*.38-1.65),distance));
  return clean([...chosen,tx,tz,pitch]);
}
const featured={
  'founders-hall':'founders-hall-entry',
  'science-center':'science-center-exterior','whitin-house':'whitin-house-2023',
  'tau-zeta-epsilon':'tze-house','shakespeare-house':'shakespeare-house','global-flora':'global-flora-exterior',
  'tower-court':'tower-court-drive'
};
// Camera stations checked against identified photographs from the public-facing
// approach. The last value is the first-person pitch at normal walking height.
const stations={
  // West approach: keep the west entrance and crossing lantern distinct.
  'houghton-chapel':[30,200,76,192,-.17],
  // Across Alumnae Valley, facing the stepped west glazing and folded eave.
  'campus-center':[-328,-115,-292,-147,-.19],
  // Existing reviewed stations retained when regenerating the full lookout table.
  'french-house':[698.7,564.9,686.88,567.57,-.09],
  'green-hall':[-52,-8,16.6,22,-.2],
  'pendleton-east':[-3,-41,-12,-76,-.12],
  'shafer-hall':[-171.97,-212.54,-146.53,-227.39,-.11],
  // East terrace from its south paved margin, looking west at the three glazed storeys.
  'pendleton-west':[-62,-95.85,-73.08,-96.95,-.3],
  // The College housing photograph looks west across the Quad lawn at the arched entrance.
  'beebe-hall':[-185,-219,-217,-205,-.15],
  'cazenove-hall':[-173.21,-242.78,-197.43,-286.52,-.13],
  // Across the arts plaza, keep the cinema and its link to Davis together on a phone.
  'whitin-observatory':[233.8,-168.2,240.4,-192.3,-.19],
  'collins-cinema':[-121.6,-30.2,-148.2,-37.5,-.23],
  // The comparison spans the full elevation. The portico visit stands closer to the stair.
  'clapp-library':[-53.36,136.74,-61.7,160.45,-.17],
  'french-carriage-house':[686.13,532.4,663.8,548.3,-.07],
  'fiske-house':[538,-253,509,-253,-.13],
  'west-lodge':[-607.01,-291.6,-618.32,-279.5,-.091],
  'continuing-education':[-88.13,308.34,-94.75,296,-.09],
  'ridgeway-apartments':[733.25,-36.22,749.65,-21.55,-.15], 'shepard-house':[729,245.4,710.5,260.9,-.10],
  'cheever-house':[149.7,1043.6,172.48,1049.23,-.159], 'hallowell-house':[743.24,322.3,727.4,305.6,-.107],
  'horton-house':[658.9,220.5,670.2,234.63,-.161],
  'butler-boathouse':[-419.71,57.23,-412.53,70.40,-.055],
  'nehoiden-golf-house':[484,483,468.6,458.5,-.065],
  'harambee-house':[-104.3,276.2,-98,261.8,-.09], 'child-study-center':[547.9,-280.9,552,-258.9,-.09],
  // Southwest lawn: NIOST's oblique photo shows the west gable, north porch and south bay together.
  'waban-house':[217.5,750.8,238.4,742.6,-.115],
  'cedar-lodge':[635,271.9,633.35,290.5,-.08],
  'slater-international-center':[-136.83706,290.0342,-125.69063,286.26021,-.13], 'weaver-house':[263.1,266.9,263.7,282.9,-.14],
  'stone-center':[333.05,66.4,326.36,47.4,-.15], 'health-services':[282.45,29.55,295.4,24.4,-.16],
  'munger-hall':[-39.5,-250.2,-46.7,-273.5,-.12],
  'dower-orchard':[328,246,372,224,-.07], 'homestead-instead':[418,346,440,340,-.13],
  'zeta-alpha':[-54,292,-59.865,279.71,-.14], 'presidents-house':[191.6,532,222.5,528,-.14],
  'services-building':[-667,-211,-696,-232,-.05], 'science-modulars':[427,-31,412,-29,-.03],
  // From the Quad lawn by Shafer, facing Pomeroy's south front. The path search
  // picks a station against Cazenove's wall that looks along the front instead.
  'pomeroy-hall':[-163.7,-219.8,-146.82,-267.05,-.05]
};
function streetView(b){
  const v=exteriorViews[featured[b.id]];
  return v?[...v.arrival,...v.target,v.pitch]:stations[b.id]??getView(b);
}
// Stepping back on the same south approach keeps all three domes on a
// portrait screen. The reference photo station above suits a wider viewport.
const portrait={'whitin-observatory':[235.8,-154.6,239,-193,-.12]};
// The text of dist/exterior-lookouts.js; tests/exterior-lookouts.test.mjs
// checks the file still matches it.
export function lookoutsSource(){
  const entries=buildings.map(b=>[b.id,streetView(b)]).sort(([a],[b])=>a.localeCompare(b));
  return '// Generated from the mapped paths by tools/build-exterior-lookouts.mjs.\nexport const exteriorLookouts={\n'+entries.map(([id,row])=>'  '+JSON.stringify(id)+':'+JSON.stringify(row)).join(',\n')+'\n};\n'+
    'export const portraitLookouts='+JSON.stringify(portrait)+';\n';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  writeFileSync(new URL('../dist/exterior-lookouts.js',import.meta.url),lookoutsSource());
