import assert from 'node:assert/strict';
import test from 'node:test';
import {curtainWall,exteriorCampus,exteriorChecks,sillBuried,wallSpikes,steepRoof} from '../tools/exterior-checks.mjs';

// The scripted exterior audit, pinned. Each College footprint may be no worse than
// it is today, on every side: a measure that is zero stays zero, and one that is not
// may only fall. Lower a ceiling when a fix lowers the measure.
// The ceilings are the published ones. When the surveyed 2 m ground replaced the 15 m grid, three steep-roof
// cells moved by 0.1 or 0.2 of a point (the survey cleaner trims a roof's skirt at the ground, so the same
// roof reads slightly differently) and were re-pinned here. Every other measure that the swap pushed over
// its ceiling is a fault and is listed, with what it is, in sinceSurvey below: it is not allowed for here.
// Columns: wall-top spikes, steep roof %, invisible-wall rays, walk-through rays,
// window heads above their wall, sills in the ground, worst entrance-to-door gap in metres.
// On 7 December the walk-through probe began ending a walk cut short by something solid
// one walking clearance (0.35 m) short of it, where a walker can stand; before, it stood
// against that thing and read the trim on it as a wall in front of the outline. Eleven
// footprints fell and their lines were lowered.
// Later on 7 December the probe gave the walker its body's width: when nothing is drawn
// on the centre line where a walk stops, a post or rail within the gap at either side
// of the walker, 0.35 m off the line, is what stopped it. Invisible-wall counts fell on
// thirteen footprints, most at open porches and arcades; no other measure moved.
// Then every ceiling was set to its measure, on every footprint, after the quad pass's
// fifth merge (a489c59). A line in sinceSurvey keeps its published ceiling as the target.
// Sills in the ground are 0 on every building: each exterior draws a window only where
// sillClears in dist/landscape-kit.js finds its sill 0.15 m over the ground at both jambs.
const ceilings={
  'campus-center'                           :[0,   36,   9,  6,  0,  0,     0],
  'claflin-hall+severance-hall+tower-court' :[0, 25.5,   3, 54,  0,  0,     0],
  'global-flora'                            :[0,  6.6,  92, 10,  0,  0,     0],
  'pomeroy-hall'                            :[0,   45,   0,  1,  0,  0,  0.04],
  'bates-hall+freeman-hall+mcafee-hall'     :[0,  0.1,   0, 19,  0,  0,     0],
  'shakespeare-house'                       :[0, 11.7,  64,  0,  0,  0,     0],
  'cheever-house'                           :[0, 34.4,  18,  0,  0,  0,     0],
  'cazenove-hall'                           :[0, 46.2,   0,  2,  0,  0,  0.04],
  'shepard-house'                           :[0, 14.9,   0, 57,  0,  0,     0],
  'shafer-hall'                             :[0, 47.1,   0,  2,  0,  0,  0.02],
  'beebe-hall'                              :[0, 44.7,   0,  0,  0,  0, 17.87],
  'weaver-house'                            :[0,   26,   8, 16,  0,  0,     0],
  'founders-hall+green-hall'                :[2, 25.4,   2, 21,  0,  0,     0],
  'collins-cinema+davis-museum'             :[0, 55.4,   1,  0,  0,  0,     0],
  'science-center'                          :[0, 30.3,   4, 26,  0,  0,     0],
  'zeta-alpha'                              :[0, 39.8,   5,  2,  0,  0,     0],
  'waban-house'                             :[0,    0,   0,  0,  0,  0,     0],
  'clapp-library'                           :[0, 15.2,   0, 28,  0,  0,     0],
  'billings-hall+schneider-center'          :[0,  4.2,   0, 14,  0,  0,     0],
  'stone-davis-hall'                        :[0,  0.1,   0,  0,  0,  0,     0],
  'fiske-house'                             :[0, 50.4,   0,  0,  0,  0,     0],
  'jewett-arts-center'                      :[0, 21.3,   0,  3,  0,  0,     0],
  'stone-center+health-services'            :[0, 28.1,   2,  4,  0,  0,     0],
  'alumnae-hall'                            :[0, 29.6,   0,  0,  0,  0,     0],
  'pendleton-east+pendleton-west'           :[4, 19.4,   0,  1,  0,  0, 12.08],
  'physical-plant'                          :[0, 29.9,   0,  0,  0,  0,     0],
  'munger-hall'                             :[0,  5.6,   0,  4,  0,  0,     0],
  'science-modulars'                        :[0,    0,   0,  0,  0,  0,     0],
  'east-lodge'                              :[0, 27.2,   0,  0,  0,  0,  0.08],
  'cedar-lodge'                             :[0, 25.2,   0,  0,  0,  0,     0],
  'keohane-sports-center'                   :[0, 16.3,   0,  5,  0,  0,  0.08],
  'presidents-house'                        :[0, 22.9,   0,  2,  0,  0,     0],
  'hallowell-house'                         :[0, 20.9,   0,  2,  0,  0,     0],
  'casa-cervantes'                          :[0, 10.6,   0,  3,  0,  0,     0],
  'child-study-center'                      :[0,  3.7,  10,  0,  0,  0,     0],
  'horton-house'                            :[0,   20,   0,  0,  0,  0,     0],
  'ridgeway-apartments'                     :[0,  0.6,   0, 19,  0,  0,     0],
  'structure-292'                           :[0, 18.4,   0,  0,  0,  0,     0],
  'french-house'                            :[0, 18.2,   0,  0,  0,  0,     0],
  'nehoiden-golf-house'                     :[0,    0,   3,  0,  0,  0,     0],
  'structure-35'                            :[1, 16.7,   0,  0,  0,  0,  0.07],
  'childrens-center'                        :[0,  6.8,   0,  1,  1,  0,     0],
  'college-club'                            :[0, 14.8,   0,  0,  0,  0,     0],
  'tau-zeta-epsilon'                        :[0, 11.3,   0,  2,  0,  0,     0],
  'homestead-instead'                       :[0,  7.1,   0,  0,  0,  0,     0],
  'whitin-observatory'                      :[0, 12.1,   0,  0,  0,  0,     0],
  'distribution-center'                     :[0, 10.3,   0,  0,  0,  0,     0],
  'services-building'                       :[0,  8.7,   0,  0,  0,  0,     0],
  'harambee-house'                          :[0,  3.3,   0,  0,  0,  0,     0],
  'west-lodge'                              :[0,    0,   0,  0,  0,  0,     0],
  'lake-house'                              :[0,    0,   0,  0,  0,  0,     0],
  'davis-garage'                            :[0,    5,   0,  0,  0,  0,     0],
  'dower-orchard'                           :[0,  2.1,   0,  1,  0,  0,     0],
  'slater-international-center'             :[0,    0,   0,  0,  0,  0,     0],
  'houghton-chapel'                         :[1,  1.2,   0,  1,  0,  0,  0.02],
  'structure-288'                           :[0,  3.1,   0,  0,  0,  0,  0.06],
  'butler-boathouse'                        :[0,  0.4,   0,  0,  0,  0,     0],
  'campus-police'                           :[0,  1.7,   0,  0,  0,  0,     0],
  'acorns-house'                            :[0,    0,   0,  0,  0,  0,     0],
  'continuing-education'                    :[0,    0,   0,  0,  0,  0,     0],
  'nehoiden-house'                          :[0,    0,   0,  0,  0,  0,  0.07],
  'structure-284'                           :[0,    0,   0,  0,  0,  0,  0.08],
  'structure-285'                           :[0,    0,   0,  0,  0,  0,  0.07],
  'structure-286'                           :[0,    0,   0,  0,  0,  0,  0.08],
  'structure-304'                           :[0,    0,   0,  0,  0,  0,  0.07],
  'structure-305'                           :[0,    0,   0,  0,  0,  0,  0.08],
  'structure-307'                           :[0,    0,   0,  0,  0,  0,  0.07],
  'structure-308'                           :[0,    0,   0,  0,  0,  0,  0.06],
  'structure-309'                           :[0,    0,   0,  0,  0,  0,  0.06],
};
// Faults the surveyed ground exposed and that are not yet fixed: [column, measure now, what it is].
// A listed measure may not grow, and its line must go once it is back under the ceiling above.
// SURVEY-REBUILD.md says what each needs.
const walked='the waist-height ray follows the ground and now meets trim drawn 1 to 6 m before the wall; not looked at one by one';
const stack='a window row placed from the ground now reaches over its surveyed wall top';
const sinceSurvey={
  'shepard-house':[[3,71,walked]],
  'founders-hall+green-hall':[[3,26,walked]],
  'keohane-sports-center':[[3,6,walked]],
  'ridgeway-apartments':[[3,25,walked]],
  'casa-cervantes':[[3,5,walked]],
  'college-club':[[4,1,stack]],
  'stone-davis-hall':[[2,1,'one ray at the dining link meets nothing drawn']]
};
const measures=[['spikes','wall-top spikes'],['steepRoof','% of roof steeper than 60 degrees'],['invisible','rays stopped short of any drawn wall'],
  ['through','rays reaching a drawn wall before the outline'],['headsAbove','window heads above their wall'],['sillsBelow','window sills in the ground'],['doorGap','m from a mapped entrance to a drawn door']];
const {rows}=exteriorChecks();

test('every College footprint is measured, on every side',()=>{
  assert.equal(rows.length,72);
  assert.equal(new Set(rows.flatMap(r=>r.ids)).size,81);
  for(const key of Object.keys(ceilings))assert.ok(rows.some(r=>r.key===key),key+' is no longer a College footprint');
  // A check that goes blind passes every ceiling, so the coverage is pinned as well.
  const sum=key=>rows.reduce((n,r)=>n+r[key],0);
  assert.ok(sum('rays')>=23000,sum('rays')+' collision rays');
  // Clapp's plain side walls used to be lined with more than 250 invented panes.
  const clappWindows=rows.find(r=>r.key==='clapp-library').windows;
  assert.ok(clappWindows>=130,clappWindows+' window panes measured at the library');
  assert.ok(sum('windows')-clappWindows>=4770,'window coverage across the other College footprints');
  assert.ok(rows.filter(r=>r.windows).length>=60,'windows are found on 60 footprints');
  assert.ok(rows.filter(r=>r.doors!==null).length>=19,'doors can be told on 19 footprints');
  assert.ok(sum('passageRays')>=700,'registered passages are left open, not counted');
  for(const r of rows)assert.ok(r.rays>0||r.key==='whitin-house',r.key+' has collision rays');
});

test('no College exterior is worse than its ceiling',()=>{
  const worse=[];
  for(const r of rows)measures.forEach(([key,label],k)=>{
    const ceiling=(ceilings[r.key]||[])[k]||0,listed=(sinceSurvey[r.key]||[]).find(([column])=>column===k),value=r[key]||0;
    const limit=listed?listed[1]:ceiling;
    if(value>limit+(Number.isInteger(limit)&&key!=='steepRoof'&&key!=='doorGap'?0:.051))worse.push(`${r.key}: ${value} ${label}, ceiling ${limit}`);
    if(listed&&value<=ceiling)worse.push(`${r.key}: ${label} is back under its ceiling; take it out of sinceSurvey`);
    if(listed&&listed[1]<=ceiling)worse.push(`${r.key}: ${label} is listed at or under its ceiling`);
  });
  assert.deepEqual(worse,[]);
  for(const key of Object.keys(sinceSurvey))assert.ok(ceilings[key],key+' is listed but has no ceiling');
});

// The rule in sillClears holds everywhere, on footprints outside the College list too.
test('no window anywhere on campus has its sill in the ground',()=>{
  const buried=exteriorCampus().windows.filter(sillBuried).map(w=>`${w.kind} at ${w.a.map(v=>v.toFixed(1)).join(', ')}`);
  assert.deepEqual(buried,[]);
});

test('the wall-top and roof measures read a survey as described',()=>{
  // A level ring with one sample 3 m high, over a flat slab and one upright triangle of equal area.
  const survey={v:[0,100,0, 100,100,0, 100,130,100, 0,100,100, 0,200,0],t:[0,1,2, 0,1,4],edges:[[0,1,2,3]]};
  assert.equal(wallSpikes(survey),1);
  assert.equal(wallSpikes({...survey,v:survey.v.map((n,i)=>i===7?100:n)}),0);
  assert.equal(steepRoof({v:[0,0,0,100,0,0,0,0,100,0,100,0],t:[0,1,2,0,1,3]}),50);
  assert.equal(steepRoof(null),null);
});

// The 2013 assessor photo shows an open veranda in front of the enclosed house.
test('Cheever veranda stays open while its rear-wall windows have backing',()=>{
  const row=rows.find(r=>r.key==='cheever-house');
  assert.equal(row.headsAbove,0);
  assert.equal(row.bareHeads.length,0);
  // 18 rays cross the open veranda and meet nothing; the other 9 that once did stop at a
  // veranda post within the walker's width, since the probe gave the walker its body.
  assert.equal(row.rayNotes.filter(([x,z,,note])=>z>1062&&z<1067&&note==='nothing drawn').length,18);
});

// The Campus Center's and the Science Center's glass is the wall itself. It is counted as
// panes and rows of kind 'curtain wall', owned by its footprint, and skips the heads check.
test('curtain walls are counted as glass, owned, and not asked for a wall behind them',()=>{
  assert.ok(curtainWall('Wang Campus Center curtain walls'));
  assert.ok(curtainWall('Science Center · lab and timber curtain walls'));
  assert.ok(!curtainWall('TZE · pleated burgundy stage curtains'));
  const curtain=exteriorCampus().windows.filter(w=>w.kind==='curtain wall');
  for(const key of ['campus-center','science-center']){
    const row=rows.find(r=>r.key===key),own=curtain.filter(w=>w.owner===row.footprint);
    assert.ok(own.length>=150,`${own.length} curtain-wall panes at ${key}`);
    assert.equal(row.headsAbove,0);
  }
  assert.deepEqual(curtain.filter(w=>w.owner<0).map(w=>w.a.map(v=>+v.toFixed(1))),[]);
});
