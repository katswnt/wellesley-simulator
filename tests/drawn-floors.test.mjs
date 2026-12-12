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
// Some remaining hits are intentionally level furniture, window ledges,
// planting and mortar under the Pendleton pavers. Keep sampling all of them.
const ceilings={
  'Clapp Library'                                 :[0,  0, 2,  3.3],
  'Collins Cinema / Davis Museum'                 :[0,  0, 1,  2.3],
  'Global Flora Conservatory'                     :[0,  0, 2,  2.7],
  'Pendleton East / Pendleton West'               :[0,  0, 3, 30.8],
  'President’s House'                             :[3,3.7, 0,    0],
  'Simpson Cottage · Wellesley Centers for Women / Vivian A. Kao ’04 Health and Counseling Center':[0,0,1,1.5],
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
  assert.ok(Object.keys(ceilings).length<=6,'a new line needs a repair, not a place in the list');
});

test('Slater’s portico, where this began, is clean',()=>{
  // On the build the owner rode through, the audit reads 12.8 m² passed through and 10.9 m² hovering here.
  assert.deepEqual(pieces.filter(p=>p.building==='Slater International Center'),[]);
});
