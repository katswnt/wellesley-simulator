import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createCampusClock,readObservation,weatherKindOf,weatherKinds} from '../dist/campus-time.js';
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
