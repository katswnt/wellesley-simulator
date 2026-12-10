import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lookoutsSource} from '../tools/build-exterior-lookouts.mjs';

// The lookout table is generated; a hand edit that the generator does not
// reproduce drifts away the next time the table is rebuilt.
test('dist/exterior-lookouts.js is what tools/build-exterior-lookouts.mjs writes',()=>{
  const file=readFileSync(new URL('../dist/exterior-lookouts.js',import.meta.url),'utf8');
  const made=lookoutsSource(),rows=t=>t.split('\n');
  const differ=rows(made).filter((line,i)=>line!==rows(file)[i]);
  assert.deepEqual(differ,[],'run node tools/build-exterior-lookouts.mjs, or move the hand-picked station into its stations table');
  assert.equal(file,made);
});
