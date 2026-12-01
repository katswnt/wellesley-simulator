import test from 'node:test';
import assert from 'node:assert/strict';
import {campusTime,readObservation} from '../dist/campus-time.js';

test('campus clock uses Eastern time and the seasonal solar altitude',()=>{
  assert.equal(campusTime(new Date('2026-06-21T16:00:00Z')).label,'12:00 PM');
  assert.equal(campusTime(new Date('2026-12-21T17:00:00Z')).label,'12:00 PM');
  assert.equal(campusTime(new Date('2026-06-21T23:00:00Z')).phase,'day');
  assert.equal(campusTime(new Date('2026-12-21T23:00:00Z')).phase,'night');
  assert.ok(campusTime(new Date('2026-06-21T12:00:00Z')).direction[0]>0);
});

test('weather accepts recent station observations and preserves missing temperatures',()=>{
  const now=Date.UTC(2026,11,1,12),properties={timestamp:new Date(now-600000).toISOString(),textDescription:'Cloudy',cloudLayers:[{amount:'OVC'}],temperature:{unitCode:'wmoUnit:degC',value:0}};
  assert.equal(readObservation({properties},now).label,'Cloudy · 32°F');
  properties.temperature.value=null;
  assert.equal(readObservation({properties},now).label,'Cloudy');
  assert.equal(readObservation({properties},now+4*3600000),null);
});
