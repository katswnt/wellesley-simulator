import test from 'node:test';
import assert from 'node:assert/strict';
import {validateReport} from '../api/_report.js';
import {cleanPosition,formatReportLink,parseReportLink} from '../dist/bug-report-shared.js';
import {buildReport} from '../dist/bug-report.js';
import {campusDestinations} from '../dist/destinations.js';
import {geo} from '../dist/map-data.js';
import {matchingRooms} from '../dist/room-directory.js';
import {createCampusClock} from '../dist/campus-time.js';

const report={submissionId:'offline-test',mode:'3d',description:'Footing near this door'};

test('all 76 current destinations allow a report with a working restore link',()=>{
  const places=campusDestinations(geo).filter(place=>place.id!=='whitin-house');
  assert.equal(places.length,76);
  for(const {id,target:[x,z]} of places){
    const position={x,z,yaw:.123,facing:.456,pitch:.17};
    const draft=buildReport({...report,position});
    assert.ok(draft,id);
    assert.ok(validateReport(draft).ok,id);
    assert.deepEqual(parseReportLink(formatReportLink(position).slice(1)),cleanPosition(position),id);
  }
});

test('a report without a spot must explicitly omit it and must send no coordinates',()=>{
  const position={x:900,z:1100,yaw:0,facing:0};
  assert.equal(cleanPosition(position),null);
  const draft=buildReport({...report,position,omitPosition:true});
  assert.equal(draft.position,null);
  assert.ok(!JSON.stringify(draft).includes('1100'));
  assert.equal(validateReport(draft).ok,true);
  assert.equal(formatReportLink(draft.position),null);
  for(const invalid of [{omitPosition:false},{omitPosition:undefined},{position},{position:undefined}]){
    assert.equal(validateReport({...draft,...invalid}).ok,false);
  }
  assert.equal(cleanPosition({...position,x:879.04,z:979.67}),null,'beyond the Nehoiden doorway');
});

test('the directory shares campus nicknames and ignores unrelated partial matches',()=>{
  for(const [query,id] of Object.entries({'art library':'jewett-arts-center','student center':'campus-center',
    TZE:'tau-zeta-epsilon',WZLY:'billings-hall','boat house':'butler-boathouse'})){
    assert.deepEqual(matchingRooms(query).map(result=>result.building.id),[id],query);
  }
  assert.ok(!matchingRooms('café').some(result=>result.building.id==='mcafee-hall'));
});

test('shared seasonal weather survives the opposite real season without replacing saved weather',t=>{
  const previous=globalThis.localStorage,store=new Map([['wellesley.weather','rain']]);
  globalThis.localStorage={getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)};
  t.after(()=>{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;});
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-07-20T19:00:00Z')});
  for(const choice of ['snow','after-snow']){
    for(const season of ['winter','summer']){
      t.mock.timers.setTime(Date.parse(season==='winter'?'2026-07-20T19:00:00Z':'2026-12-20T19:00:00Z'));
      const weatherChoice={},seasonChoice={value:season};
      const clock=createCampusClock({world:()=>null,mode:{value:'day'},clockLabel:{},weatherLabel:{},weatherChoice,
        initialWeather:choice,seasonChoice,sharedSeason:true,active:()=>true});
      clock.tick(true);
      assert.equal(weatherChoice.value,season==='winter'?choice:'clear');
      assert.equal(store.get('wellesley.weather'),'rain');
    }
  }
});
