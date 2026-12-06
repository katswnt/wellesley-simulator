import assert from 'node:assert/strict';
import test from 'node:test';
import {drawnFloors,limits} from '../tools/audit-drawn-floors.mjs';

// Slater's portico was drawn as a slab on the lawn: a walker and a bicycle passed through its
// edge, and on the surveyed ground it hung over the grass. The footing audit could not see it,
// because it had no footing. This reads what is drawn beside every College building against
// what the walker stands on. node tools/audit-drawn-floors.mjs prints the pieces.
// Each building may be no worse than it is today: pieces a walker passes through and their
// square metres, slabs hovering over the lawn and theirs. Lower a line when a repair lowers it,
// and take it out at nothing. SURVEY-REBUILD.md says what each is, as far as it has been looked at.
const ceilings={
  'Casa Cervantes'                                :[1,  3.6, 0,    0],
  'Cheever House'                                 :[1,  7.7, 0,    0],
  'Clapp Library'                                 :[1,    1, 2,  3.3],
  // 213.4 before the plaza vestibule and glazing base were modelled (4fedef5), which drew
  // 5.9 m² more floor that the walker is not yet given. The repair is footing under them.
  // Lowered from [2,219.3,2,3.8] when the merge of Codex's December 3 work into staging measured it.
  // Lowered again from 219.3 by the merge of Codex's playtest repairs (to af69c5f), which measured 217.7.
  'Collins Cinema / Davis Museum'                 :[1,217.7, 1,  2.3],
  // Lowered when the merge of Codex's playtest repairs (to af69c5f) into staging measured it.
  'Founders Hall / Green Hall'                    :[5,  9.9, 2, 10.3],
  'Global Flora Conservatory'                     :[5,176.1, 2,  2.7],
  // Lowered when the merge of Codex's playtest repairs (to af69c5f) into staging measured it.
  'Homestead and Instead (historic)'              :[1,  4.1, 0,    0],
  // 32.5 before the walks' joined ends: the mitred end of the walk at (-134, -25) lies over
  // 0.3 m² more of a floor the walk already crossed. The repair is the floor under that walk.
  // Lowered to 31.1 by the merge of Codex's playtest repairs (to af69c5f).
  'Jewett Arts Center'                            :[8, 31.1, 0,    0],
  'Lulu Chow Wang Campus Center'                  :[1,  3.4, 0,    0],
  'Modular buildings'                             :[4, 53.2, 2, 26.1],
  'Pendleton East / Pendleton West'               :[1,  1.7, 3, 30.8],
  'Physical Plant'                                :[1,  1.1, 0,    0],
  'President’s House'                             :[3,  3.7, 0,    0],
  'Ridgeway Apartments'                           :[1,    2, 0,    0],
  'Science Center'                                :[4,105.6, 2,  5.6],
  'Services Building'                             :[2, 11.4, 0,    0],
  // Lowered when the merge of Codex's playtest repairs (to af69c5f) into staging measured it.
  'Simpson Cottage · Wellesley Centers for Women / Vivian A. Kao ’04 Health and Counseling Center':[3,3.1,1,1.5],
  'Waban House'                                   :[1,  1.7, 0,    0]
};
const {pieces}=drawnFloors(),measured=new Map();
for(const p of pieces){
  const row=measured.get(p.building)||measured.set(p.building,[0,0,0,0]).get(p.building),at=p.fault==='through'?0:2;
  row[at]++;row[at+1]+=p.area;
}

test('no building draws more floor that a walker passes through, or more slab over the lawn, than is listed',()=>{
  const over=[];
  for(const [building,row] of measured){
    const ceiling=ceilings[building]||[0,0,0,0];
    row.forEach((value,i)=>{
      if(value>ceiling[i]+(i%2?.05:0))over.push(`${building}: ${['pieces passed through','m² passed through','hovering slabs','m² hovering'][i]} ${+value.toFixed(1)}, ceiling ${ceiling[i]}`);
    });
  }
  assert.deepEqual(over,[]);
  assert.deepEqual(limits,{lattice:.25,reach:8,shin:.15,chest:1.2,clear:.05,under:1,level:.98,same:.04,piece:1});
});

test('a listed building still has what its line allows for',()=>{
  // A line for a building that is now clean must go, so the list only shrinks.
  assert.deepEqual(Object.keys(ceilings).filter(building=>!measured.has(building)),[]);
  assert.ok(Object.keys(ceilings).length<=18,'a new line needs a repair, not a place in the list');
});

test('Slater’s portico, where this began, is clean',()=>{
  // On the build the owner rode through, the audit reads 12.8 m² passed through and 10.9 m² hovering here.
  assert.deepEqual(pieces.filter(p=>p.building==='Slater International Center'),[]);
});
