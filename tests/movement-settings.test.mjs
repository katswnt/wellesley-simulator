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
  current.abilities.web=false;
  assert.ok(saveMovementSettings(current));
  assert.deepEqual(loadMovementSettings(),current);
  assert.equal(movementDefaults.bindings.left,'KeyA');
  assert.equal(movementDefaults.abilities.web,true);
});

test('reserved inputs and conflicting bindings leave the active layout intact', () => {
  const settings=structuredClone(movementDefaults);
  for (const key of ['ArrowUp','Escape','KeyH','KeyM','KeyY','Enter','Tab','F5','KeyW','Space','ShiftLeft'])
    assert.equal(assignBinding(settings,'bike',key),false,key);
  assert.equal(assignBinding(settings,'unknown','KeyJ'),false);
  assert.deepEqual(settings,movementDefaults);
  assert.ok(assignBinding(settings,'wallrun','ShiftRight'));
  assert.ok(assignBinding(settings,'run','ShiftRight'));
  assert.equal(settings.bindings.wallrun,'ShiftLeft');
  assert.equal(settings.bindings.run,'ShiftLeft');
  assert.equal(assignBinding(settings,'charge','ShiftRight'),false);
  assert.ok(assignBinding(settings,'run','KeyU'));
  assert.ok(assignBinding(settings,'wallrun','KeyU'));
  assert.ok(assignBinding(settings,'charge','ShiftRight'));
  assert.equal(assignBinding(settings,'run','ShiftLeft'),false);
});

test('only the circuit and map shortcuts are withheld from the letter keys', () => {
  const settings=structuredClone(movementDefaults);
  const taken=new Set(Object.values(movementDefaults.bindings));
  const free=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(letter=>'Key'+letter).filter(code=>!taken.has(code));
  const accepted=free.filter(code=>assignBinding(settings,'bike',code));
  assert.deepEqual(free.filter(code=>!accepted.includes(code)),['KeyH','KeyM','KeyY']);
  assert.ok(accepted.includes('KeyN')&&accepted.includes('KeyT'));
  assert.ok(assignBinding(settings,'bike','Slash'));
  globalThis.localStorage={getItem:()=>JSON.stringify({bindings:{bike:'KeyN',glide:'KeyT',view:'Slash'}})};
  const restored=loadMovementSettings().bindings;
  assert.deepEqual([restored.bike,restored.glide,restored.view],['KeyN','KeyT','Slash']);
});

test('corrupt or unavailable storage yields usable controls', () => {
  let saved='{';
  globalThis.localStorage={getItem:()=>saved,setItem:()=>{ throw Error('quota'); }};
  assert.deepEqual(loadMovementSettings(),movementDefaults);
  saved=JSON.stringify({bindings:{bike:'KeyW',forward:'Enter',left:'KeyL'},abilities:{glide:false,web:'off'}});
  const restored=loadMovementSettings();
  assert.equal(restored.bindings.bike,'KeyB');
  assert.equal(restored.bindings.forward,'KeyW');
  assert.equal(restored.bindings.left,'KeyL');
  assert.equal(restored.abilities.glide,false);
  assert.equal(restored.abilities.web,true);
  assert.equal(saveMovementSettings(restored),false);
  globalThis.localStorage={getItem(){throw Error('blocked');}};
  assert.deepEqual(loadMovementSettings(),movementDefaults);
});
