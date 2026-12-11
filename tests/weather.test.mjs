import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createCampusClock,readObservation,weatherKindOf,weatherKinds,snowFits} from '../dist/campus-time.js';
import {createWeather} from '../dist/weather.js';

test('a reported observation names its own kind of weather',()=>{
  assert.equal(weatherKindOf('Light Snow'),'snow');
  assert.equal(weatherKindOf('Rain Showers and Fog'),'rain');
  assert.equal(weatherKindOf('Mostly Cloudy'),null);
  const report={properties:{timestamp:new Date().toISOString(),textDescription:'Light Rain',cloudLayers:[{amount:'OVC'}]}};
  assert.equal(readObservation(report).kind,'rain');
});

test('the weather choice is kept on the device and reaches the campus',()=>{
  const store=new Map([['wellesley.liveWeather','0']]);
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};
  const calls=[],world={setTime:(phase,conditions)=>calls.push(conditions.weather)};
  const mode={value:'day'},label={},clockLabel={},choice={value:''};
  const clock=createCampusClock({world:()=>world,mode,clockLabel,weatherLabel:label,weatherChoice:choice,active:()=>true});
  assert.equal(choice.value,'clear');
  clock.tick(true);
  assert.equal(calls.at(-1),null,'clear weather passes nothing');
  for(const kind of ['snow','rain']) {
    choice.value=kind;choice.onchange();
    assert.equal(calls.at(-1).kind,kind);
    assert.equal(calls.at(-1).clouds,weatherKinds[kind].clouds);
    assert.equal(label.textContent,weatherKinds[kind].label);
    assert.equal(store.get('wellesley.weather'),kind);
  }
  // A second visit starts from the saved choice.
  const again={value:''};
  createCampusClock({world:()=>world,mode,clockLabel,weatherLabel:{},weatherChoice:again,active:()=>true});
  assert.equal(again.value,'rain');
  delete globalThis.localStorage;
});

test('snow covers sky-facing surfaces and clears again, without touching glass or water',()=>{
  const scene=new T.Scene();
  const roof=new T.MeshLambertMaterial(),glass=new T.MeshLambertMaterial({transparent:true}),lake=new T.MeshPhongMaterial();
  let ran=0;roof.onBeforeCompile=()=>{ran++;};
  for(const material of [roof,glass,lake])scene.add(new T.Mesh(new T.BufferGeometry(),material));
  const weather=createWeather(scene),camera=new T.PerspectiveCamera();
  assert.equal(weather.points.visible,false);
  weather.set('snow');
  assert.ok(roof.userData.weatherCover&&!glass.userData.weatherCover&&!lake.userData.weatherCover);
  // The cover is added after whatever the material already did to its shader.
  const shader={uniforms:{},fragmentShader:'void main() {\n#include <normal_fragment_maps>\n}'};
  roof.onBeforeCompile(shader);
  assert.equal(ran,1);
  assert.equal(shader.uniforms.weatherSnow,weather.uniforms.snow);
  assert.match(shader.fragmentShader,/^uniform float weatherSnow,weatherWet;/);
  assert.match(roof.customProgramCacheKey(),/weather/);
  for(let i=0;i<600;i++)weather.update(1/60,i/60,camera);
  assert.ok(weather.points.visible&&weather.uniforms.snow.value>.95&&weather.uniforms.wet.value<.01);
  weather.set('rain');
  for(let i=0;i<600;i++)weather.update(1/60,i/60,camera);
  assert.ok(weather.uniforms.wet.value>.95&&weather.uniforms.snow.value<.05);
  weather.set(null);
  for(let i=0;i<900;i++)weather.update(1/60,i/60,camera);
  assert.ok(!weather.points.visible&&weather.uniforms.wet.value<.01,'the air clears and the ground dries');
});

test('settled snow and freezing rain affect paths independently of the falling particles',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const surfaces=['pavement','canopy','exposed'].map(surface=>{
    const m=new T.MeshLambertMaterial();m.userData.weatherSurface=surface;
    scene.add(new T.Mesh(new T.BufferGeometry(),m));return m;
  });
  const cover=createWeather(scene),settle=()=>cover.update(20,20,camera);
  cover.set(null,'after-snow');settle();
  assert.equal(cover.kind,null);assert.equal(cover.points.visible,false);
  assert.ok(cover.uniforms.snow.value>.99&&cover.uniforms.ice.value>.99);
  const shaders=surfaces.map(m=>{
    const s={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <normal_fragment_maps>'};m.onBeforeCompile(s);return s;
  });
  assert.equal(shaders[0].uniforms.weatherIce,cover.uniforms.ice);
  assert.match(shaders[0].fragmentShader,/vWeatherSite.xz/);
  assert.ok(!shaders[1].uniforms.weatherIce&&!shaders[2].uniforms.weatherIce);
  assert.equal(new Set(surfaces.map(m=>m.customProgramCacheKey())).size,3);
  cover.set('rain','freezing-rain');settle();
  assert.ok(cover.points.visible&&cover.uniforms.snow.value<.001&&cover.uniforms.ice.value>.99);
  cover.set('rain');settle();assert.ok(cover.uniforms.ice.value<.001);
  cover.set(null);settle();assert.equal(cover.points.visible,false);
});

test('a shared post-storm scene leaves the stored weather choice intact and uses a clear sky',()=>{
  const store=new Map([['wellesley.weather','rain']]),original=globalThis.localStorage;
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  try{
    let wx;const weatherChoice={},world={setTime:(phase,conditions)=>{wx=conditions.weather;}};
    const args={world:()=>world,mode:{value:'day'},clockLabel:{},weatherLabel:{},weatherChoice,active:()=>true};
    createCampusClock({...args,initialWeather:'after-snow'}).tick(true);
    assert.equal(weatherChoice.value,'after-snow');assert.equal(wx.kind,null);assert.equal(wx.ground,'after-snow');
    assert.equal(wx.clouds,0);assert.equal(store.get('wellesley.weather'),'rain');
    for(const invalid of ['live','invalid','toString']){
      createCampusClock({...args,initialWeather:invalid}).tick(true);assert.equal(weatherChoice.value,'rain');
    }
    const observation=textDescription=>readObservation({properties:{timestamp:new Date().toISOString(),textDescription}});
    assert.equal(observation('Light Freezing Rain').ground,'freezing-rain');
    assert.equal(observation('Light Rain').ground,undefined);
    assert.equal(observation('Clear').ground,undefined);
  }finally{if(original)globalThis.localStorage=original;else delete globalThis.localStorage;}
});

test('snow chosen in winter does not carry into a summer chosen after it',()=>{
  const store=new Map();
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};
  const option=value=>({value,disabled:false});
  const calls=[],world={setTime:(phase,conditions)=>calls.push(conditions.weather)};
  const weather={value:'',options:['clear','rain','snow','after-snow','live'].map(option)},season={value:'winter'};
  const clock=createCampusClock({world:()=>world,mode:{value:'day'},clockLabel:{},weatherLabel:{},weatherChoice:weather,seasonChoice:season,active:()=>true});
  weather.value='snow';weather.onchange();
  assert.equal(calls.at(-1).kind,'snow');
  season.value='summer';season.onchange();
  assert.equal(weather.value,'clear','the snow stops');
  assert.equal(calls.at(-1),null,'and the summer campus is clear');
  assert.equal(store.get('wellesley.weather'),'clear');
  assert.deepEqual(weather.options.filter(o=>o.disabled).map(o=>o.value),['snow','after-snow'],'snow is not offered in summer');
  season.value='winter';season.onchange();
  assert.deepEqual(weather.options.filter(o=>o.disabled),[],'and is offered again in winter');
  clock.tick(true);
  // Following the date: from November to April it may snow.
  assert.equal(snowFits('today',new Date('2026-12-11T17:00:00Z')),true);
  assert.equal(snowFits('today',new Date('2026-04-20T17:00:00Z')),true);
  assert.equal(snowFits('today',new Date('2026-07-04T17:00:00Z')),false);
  assert.equal(snowFits('autumn'),false);assert.equal(snowFits('spring'),false);
  delete globalThis.localStorage;
});

test('the clock shows the date the campus shows: today, or a chosen season’s day',()=>{
  const store=new Map();
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};
  const date={},season={value:'summer'};
  const clock=createCampusClock({world:()=>({setTime(){}}),mode:{value:'day'},clockLabel:{},dateLabel:date,weatherLabel:{},weatherChoice:{value:''},seasonChoice:season,active:()=>true});
  clock.tick(true);
  assert.match(date.textContent,/Jul/);assert.match(date.textContent,/\b16\b/);
  season.value='today';season.onchange();
  const today=new Intl.DateTimeFormat(undefined,{timeZone:'America/New_York',weekday:'short',month:'short',day:'numeric'}).format(new Date());
  assert.equal(date.textContent,today);
  delete globalThis.localStorage;
});
