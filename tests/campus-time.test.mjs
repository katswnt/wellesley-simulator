import test from 'node:test';
import assert from 'node:assert/strict';
import {campusTime,readObservation,sunPosition} from '../dist/campus-time.js';

test('the sun stands where an almanac puts it over Wellesley',()=>{
  const near=(value,expected,slack)=>assert.ok(Math.abs(value-expected)<slack,value+' is not within '+slack+' of '+expected);
  // Solar noon: due south, at 90 - latitude + declination.
  const june=sunPosition(new Date('2026-06-21T16:47:00Z')),december=sunPosition(new Date('2026-12-21T16:43:00Z'));
  near(june.altitude,71.15,.3);near(Math.abs(june.azimuth),180,1);
  near(december.altitude,24.27,.3);near(Math.abs(december.azimuth),180,1);
  near(sunPosition(new Date('2026-03-20T16:53:00Z')).altitude,47.7,.5);
  // Published sunset and sunrise times put the sun's centre 0.83 degrees below the horizon.
  near(sunPosition(new Date('2026-06-22T00:25:00Z')).altitude,-.83,.5);
  near(sunPosition(new Date('2026-12-21T21:15:00Z')).altitude,-.83,.5);
  const sunrise=sunPosition(new Date('2026-09-22T10:32:00Z'));
  near(sunrise.altitude,-.83,.5);near(sunrise.azimuth,90,2);
  // Low sun is dusk on both sides of the day, and the vector is a unit one pointing east, up, south.
  assert.equal(campusTime(new Date('2026-09-22T10:32:00Z')).phase,'dusk');
  assert.equal(campusTime(new Date('2026-06-22T00:25:00Z')).phase,'dusk');
  const noon=campusTime(new Date('2026-12-21T16:43:00Z')).direction;
  near(Math.hypot(...noon),1,1e-9);assert.ok(noon[2]>.9&&noon[1]>.4&&Math.abs(noon[0])<.02);
  assert.ok(campusTime(new Date('2026-06-21T21:00:00Z')).direction[0]<-.5,'the afternoon sun is in the west');
});

test('campus clock uses Eastern time and the seasonal solar altitude',()=>{
  assert.equal(campusTime(new Date('2026-06-21T16:00:00Z')).label,'12:00 PM');
  assert.equal(campusTime(new Date('2026-12-21T17:00:00Z')).label,'12:00 PM');
  assert.equal(campusTime(new Date('2026-06-21T23:00:00Z')).phase,'day');
  assert.equal(campusTime(new Date('2026-12-21T23:00:00Z')).phase,'night');
  assert.ok(campusTime(new Date('2026-06-21T12:00:00Z')).direction[0]>0);
  // The hour the residence hall lights go by: Eastern, summer and winter, and never 24.
  assert.equal(campusTime(new Date('2026-06-21T16:00:00Z')).hour,12);
  assert.equal(campusTime(new Date('2026-12-22T03:30:00Z')).hour,22.5);
  assert.equal(campusTime(new Date('2026-12-21T05:00:00Z')).hour,0);
});

test('weather accepts recent station observations and preserves missing temperatures',()=>{
  const now=Date.UTC(2026,11,1,12),properties={timestamp:new Date(now-600000).toISOString(),textDescription:'Cloudy',cloudLayers:[{amount:'OVC'}],temperature:{unitCode:'wmoUnit:degC',value:0}};
  assert.equal(readObservation({properties},now).label,'Cloudy · 32°F');
  properties.temperature.value=null;
  assert.equal(readObservation({properties},now).label,'Cloudy');
  assert.equal(readObservation({properties},now+4*3600000),null);
});
