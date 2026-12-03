import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {moonPhaseName,moonPosition,nightSky,sunPosition,wellesleyInstant} from '../dist/campus-time.js';
import {limitingMagnitude,nightBrightness,skyBrightnessAt,starShare} from '../dist/night-sky.js';
import {skyMap} from '../dist/sky-map.js';

const near=(value,expected,slack)=>assert.ok(Math.abs(value-expected)<=slack,value+' is not within '+slack+' of '+expected);

test('the moon stands where the naval observatory puts it over Wellesley',()=>{
  // U.S. Naval Observatory, Astronomical Applications API (celestial navigation
  // data for 42.2932 N, 71.3055 W, fetched 2 December 2026): the computed
  // altitude less the parallax in altitude, the azimuth, and the lit share.
  const observed=[
    // The total lunar eclipse of 14 March 2025, at its greatest.
    ['2025-03-14T06:59:00Z',41.669749-.684603,223.528493,1],
    ['2026-06-22T02:00:00Z',27.248319-.838602,235.906058,.52],
    ['2026-12-24T03:00:00Z',63.210255-.467197,115.420884,1]
  ];
  for(const [when,altitude,azimuth,fraction] of observed){
    const moon=moonPosition(new Date(when));
    near(moon.altitude,altitude,.4);near(moon.azimuth,azimuth,.5);near(moon.fraction,fraction,.01);
  }
});

test('the moon covers the sun at the height of the eclipse of 8 April 2024',()=>{
  // The partial eclipse at Boston was deepest at about 3:29 pm Eastern, with
  // 93 percent of the sun covered, so the two discs were all but concentric.
  // Without the moon's parallax they would stand most of a degree apart.
  const when=new Date('2024-04-08T19:29:00Z'),moon=moonPosition(when),sun=sunPosition(when);
  near(moon.altitude,sun.altitude,.3);
  near(moon.azimuth,(sun.azimuth+360)%360,.5);
  assert.ok(moon.fraction<.001);
});

test('the phase of the moon follows the published new, quarter and full moons',()=>{
  // U.S. Naval Observatory, phases of the moon for 2026 (universal time).
  const phases=[
    ['2026-01-18T19:52:00Z',0,'New moon'],['2026-05-31T08:45:00Z',.5,'Full moon'],
    ['2026-12-09T00:52:00Z',0,'New moon'],['2026-12-17T05:42:00Z',.25,'First quarter'],
    ['2026-12-24T01:28:00Z',.5,'Full moon'],['2026-12-30T18:59:00Z',.75,'Last quarter']
  ];
  for(const [when,phase,name] of phases){
    const moon=moonPosition(new Date(when));
    near((moon.phase-phase+1.5)%1,.5,.003);
    near(moon.fraction,(1-Math.cos(phase*2*Math.PI))/2,.01);
    assert.equal(moonPhaseName(moon.phase),name);
  }
  assert.equal(moonPhaseName(moonPosition(new Date('2026-12-13T12:00:00Z')).phase),'Waxing crescent');
  assert.equal(moonPhaseName(moonPosition(new Date('2026-12-21T00:00:00Z')).phase),'Waxing gibbous');
  assert.equal(moonPhaseName(moonPosition(new Date('2026-12-27T12:00:00Z')).phase),'Waning gibbous');
  assert.equal(moonPhaseName(moonPosition(new Date('2026-12-05T12:00:00Z')).phase),'Waning crescent');
});

test('the sky is given unit directions for the moon and for the true sun, below the horizon included',()=>{
  const sky=nightSky(new Date('2026-12-24T03:00:00Z'));
  near(Math.hypot(...sky.moon.direction),1,1e-9);near(Math.hypot(...sky.sun.direction),1,1e-9);
  // A full moon at ten at night is high in the east-south-east and the sun is far under the north.
  assert.ok(sky.moon.direction[1]>.85&&sky.moon.direction[0]>.3);
  assert.ok(sky.sun.direction[1]<-.8);
  // At full the moon faces the sun across the sky, which is what lights the whole disc.
  const facing=sky.moon.direction.reduce((sum,v,i)=>sum+v*sky.sun.direction[i],0);
  assert.ok(facing<-.98);
  assert.equal(sky.moon.name,'Full moon');
});

test('a fixed hour is found on today\'s Wellesley clock, in summer and winter time',()=>{
  assert.equal(wellesleyInstant(new Date('2026-12-02T23:00:00Z'),22).toISOString(),'2026-12-03T03:00:00.000Z');
  assert.equal(wellesleyInstant(new Date('2026-07-02T03:00:00Z'),22).toISOString(),'2026-07-02T02:00:00.000Z');
  assert.equal(wellesleyInstant(new Date('2026-07-02T15:00:00Z'),18.75).toISOString(),'2026-07-02T22:45:00.000Z');
});

test('a brighter sky, the moon and the twilight each hide stars',()=>{
  // A sky quality meter's reading turns into the faintest star the eye can find.
  near(limitingMagnitude(21.5),6.4,.15);near(limitingMagnitude(18),4,.15);
  assert.ok(limitingMagnitude(16.6)<limitingMagnitude(19.5));
  const dark=starShare(skyMap.darkest),bright=starShare(skyMap.brightest);
  assert.ok(dark>bright*5,'the darkest square measured shows several times the stars of the brightest');
  assert.ok(dark<1&&bright>0);
  const full={altitude:60,fraction:1},thin={altitude:60,fraction:.05},set={altitude:-10,fraction:1};
  assert.ok(starShare(19,{moon:full})<starShare(19)*.5,'a high full moon hides more than half');
  near(starShare(19,{moon:thin}),starShare(19),.002);
  assert.equal(starShare(19,{moon:set}),starShare(19));
  assert.ok(nightBrightness(19,{moon:full})<19);
  assert.ok(starShare(19,{sunAltitude:-6})<.001,'almost no stars at the end of civil twilight');
  assert.ok(starShare(19,{sunAltitude:-10})<starShare(19,{sunAltitude:-18}));
  assert.equal(starShare(19,{overcast:true}),0);
  assert.ok(starShare(19,{clouds:.8})<starShare(19));
});

test('sky brightness comes from the measured squares nearby and the campus median elsewhere',()=>{
  const {west,north,cell,columns,rows,tenths,typical,darkest,brightest}=skyMap;
  assert.equal(tenths.length,columns*rows);
  // In the middle of a block of measured squares the answer lies within their range.
  for(let index=0;index<tenths.length;index++){
    if(!tenths[index])continue;
    const value=skyBrightnessAt(west+(index%columns+.5)*cell,north+(Math.floor(index/columns)+.5)*cell);
    assert.ok(value>=brightest&&value<=darkest);
    near(value,tenths[index]/10,1.2);
  }
  // Far from any reading, out on the lake or off the map, it is the campus median.
  assert.equal(skyBrightnessAt(-600,900),typical);
  assert.equal(skyBrightnessAt(5000,5000),typical);
  // The darkest and brightest squares still differ once their neighbours are weighed in.
  const at=target=>{const i=tenths.indexOf(Math.round(target*10));return skyBrightnessAt(west+(i%columns+.5)*cell,north+(Math.floor(i/columns)+.5)*cell);};
  assert.ok(at(darkest)-at(brightest)>.8);
});

test('the sky map keeps a coarse grid of medians and nothing about any one reading',()=>{
  const source=readFileSync(new URL('../dist/sky-map.js',import.meta.url),'utf8');
  assert.ok(source.length<3000);
  assert.equal(skyMap.cell,100);
  // Tenths of a magnitude within the range a sky quality meter reads, or 0 for too few readings.
  for(const value of skyMap.tenths)assert.ok(value===0||(Number.isInteger(value)&&value>=140&&value<=220));
  assert.ok(skyMap.tenths.filter(Boolean).length>40);
  // No coordinates, names, notes, dates or identifiers from the survey rows.
  assert.ok(!/INITIALS|Creator|GlobalID|InOrOut|OBJECTID|CreationDate|-71\.\d|42\.\d{3}/.test(source));
  const builder=readFileSync(new URL('../tools/build-sky-map.mjs',import.meta.url),'utf8');
  assert.match(builder,/outFields:'LIGHT_POLLUTION_READING,InOrOut'/);
  assert.match(builder,/fewest=3/);
});
