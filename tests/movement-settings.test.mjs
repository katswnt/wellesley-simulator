import assert from 'node:assert/strict';
import test from 'node:test';
import {
  movementDefaults, assignBinding, loadMovementSettings, saveMovementSettings
} from '../dist/movement-settings.js';

test('custom movement layouts persist without changing the defaults', () => {
  let saved=null;
  globalThis.localStorage={getItem:()=>saved,setItem:(_,value)=>{saved=value;}};
  const current=loadMovementSettings();
  assert.deepEqual(current,movementDefaults);
  assert.ok(assignBinding(current,'left','KeyL'));
  assert.ok(assignBinding(current,'right','KeyA'));
  assert.ok(assignBinding(current,'left','KeyD'));
  current.abilities.ledge=false;
  assert.ok(saveMovementSettings(current));
  assert.deepEqual(loadMovementSettings(),current);
  assert.equal(movementDefaults.bindings.left,'KeyA');
  assert.equal(movementDefaults.abilities.ledge,true);
});

test('reserved inputs and conflicting bindings leave the active layout intact', () => {
  const settings=structuredClone(movementDefaults);
  for (const key of ['ArrowUp','Escape','KeyM','KeyY','Enter','Tab','F5','KeyW','Space','ShiftLeft'])
    assert.equal(assignBinding(settings,'bike',key),false,key);
  assert.equal(assignBinding(settings,'unknown','KeyJ'),false);
  assert.deepEqual(settings,movementDefaults);
  assert.ok(assignBinding(settings,'run','ShiftRight'));
  assert.equal(settings.bindings.run,'ShiftLeft');
  assert.equal(assignBinding(settings,'drop','ShiftRight'),false);
  assert.ok(assignBinding(settings,'run','KeyU'));
  assert.equal(assignBinding(settings,'drop','KeyU'),false);
  assert.ok(assignBinding(settings,'drop','ShiftRight'));
  assert.equal(assignBinding(settings,'run','ShiftLeft'),false);
});

test('the layout holds only walking, the bicycle, the camera and the ledge', () => {
  assert.deepEqual(Object.keys(movementDefaults.bindings).sort(),
    ['back','bike','drop','forward','jump','left','lookLeft','lookRight','right','run','view','wave']);
  assert.deepEqual(movementDefaults.abilities,{ledge:true});
  // A layout saved by an earlier release may name actions that no longer exist.
  globalThis.localStorage={getItem:()=>JSON.stringify({
    bindings:{jump:'KeyR',web:'KeyJ',glide:'KeyT',wallrun:'KeyU',charge:'KeyG',drop:'KeyX'},
    abilities:{web:false,glide:true,doublejump:true,wallrun:true,charge:true,ledge:false}})};
  const restored=loadMovementSettings();
  assert.deepEqual(restored.bindings,{...movementDefaults.bindings,jump:'KeyR',drop:'KeyX'});
  assert.deepEqual(restored.abilities,{ledge:false});
});

test('only the map shortcuts are withheld from the letter keys', () => {
  const settings=structuredClone(movementDefaults);
  const taken=new Set(Object.values(movementDefaults.bindings));
  const free=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(letter=>'Key'+letter).filter(code=>!taken.has(code));
  const accepted=free.filter(code=>assignBinding(settings,'bike',code));
  assert.deepEqual(free.filter(code=>!accepted.includes(code)),['KeyM','KeyY']);
  assert.ok(accepted.includes('KeyN')&&accepted.includes('KeyT')&&accepted.includes('KeyG'));
  assert.ok(assignBinding(settings,'bike','Slash'));
  globalThis.localStorage={getItem:()=>JSON.stringify({bindings:{bike:'KeyN',drop:'KeyT',view:'Slash'}})};
  const restored=loadMovementSettings().bindings;
  assert.deepEqual([restored.bike,restored.drop,restored.view],['KeyN','KeyT','Slash']);
});

test('corrupt or unavailable storage yields usable controls', () => {
  let saved='{';
  globalThis.localStorage={getItem:()=>saved,setItem:()=>{ throw Error('quota'); }};
  assert.deepEqual(loadMovementSettings(),movementDefaults);
  saved=JSON.stringify({bindings:{bike:'KeyW',forward:'Enter',left:'KeyL'},abilities:{ledge:'off'}});
  const restored=loadMovementSettings();
  assert.equal(restored.bindings.bike,'KeyB');
  assert.equal(restored.bindings.forward,'KeyW');
  assert.equal(restored.bindings.left,'KeyL');
  assert.equal(restored.abilities.ledge,true);
  saved=JSON.stringify({abilities:{ledge:false}});
  assert.equal(loadMovementSettings().abilities.ledge,false);
  assert.equal(saveMovementSettings(restored),false);
  globalThis.localStorage={getItem(){throw Error('blocked');}};
  assert.deepEqual(loadMovementSettings(),movementDefaults);
});

test('the wave takes H, unless a layout saved before it gave H to something else', () => {
  assert.equal(movementDefaults.bindings.wave,'KeyH');
  globalThis.localStorage={getItem:()=>JSON.stringify({bindings:{jump:'KeyH',bike:'KeyA',left:'KeyB'}})};
  const restored=loadMovementSettings().bindings;
  assert.deepEqual([restored.jump,restored.bike,restored.left],['KeyH','KeyA','KeyB'],'the visitor’s own keys stand');
  assert.equal(restored.wave,'KeyF','the wave moves to the first free letter');
  assert.equal(new Set(Object.values(restored)).size,Object.keys(restored).length,'no key does two things');
});
