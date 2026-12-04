import test from 'node:test';
import assert from 'node:assert/strict';
import {studyPoint,studyMid,studyHeight,studyRise,studyBands,studyPaving} from '../dist/child-study-entry-site.js';
test('Child Study stair rises continuously from toe to pictured landing',()=>{
 const ground=()=>45;
 const h=d=>studyHeight(...studyPoint(studyMid,d),ground);
 assert.equal(h(3),null);
 assert.equal(h(2.4),45+.18);
 assert.equal(h(1.2),45+studyRise);
 assert.equal(h(0),45+studyRise);
 assert.equal(studyHeight(...studyPoint(-1,1.2),ground),null);
 assert.equal(studyPaving(...studyPoint(studyMid,3)),true);
 assert.equal(studyPaving(...studyPoint(studyMid,4)),false);
 assert.ok(studyBands.every(b=>b.rise<=studyRise));
});
