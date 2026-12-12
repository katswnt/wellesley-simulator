import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import * as THREE from '../dist/vendor/three.module.min.js';
import {createGame} from '../dist/game.js';

const read=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8');
// The body of the first rule in the sheet, or in a block of it, with exactly this selector.
const rule=(css,selector)=>{
  const at=css.indexOf(selector+'{');
  assert.ok(at>=0&&!/[\w\])*]/.test(css[at-1]??''),'the sheet has a rule for '+selector);
  return css.slice(at+selector.length+1,css.indexOf('}',at));
};
// The contents of every @media block with exactly this query, joined.
const media=(css,query)=>{
  const open='@media('+query+'){',blocks=[];
  for(let at=css.indexOf(open);at>=0;at=css.indexOf(open,at+1)){
    let depth=0,i=at+open.length-1;
    for(const from=i;i<css.length;i++){
      if(css[i]==='{')depth++;
      else if(css[i]==='}'&&--depth===0){blocks.push(css.slice(from+1,i));break;}
    }
  }
  assert.ok(blocks.length,'the sheet has a block for '+query);
  return blocks.join('\n');
};

test('every select in the game windows takes one styled rule, at touch size on a touch screen',async()=>{
  const [html,css]=await Promise.all([read('index.html'),read('styles.css')]);
  const windows=[...html.matchAll(/<dialog id="\w+" class="game-window"[\s\S]*?<\/dialog>/g)].map(m=>m[0]).join('');
  const selects=[...windows.matchAll(/<select id="(\w+)"/g)].map(m=>m[1]);
  assert.deepEqual(selects,['pace','light','season','weather']);
  const shared=rule(css,'.game-window select');
  // A native select takes the system's colours unless both are given.
  assert.match(shared,/background-color:#[0-9a-f]{6}/);assert.match(shared,/(^|;)color:var\(--ink\)/);
  assert.match(shared,/touch-action:manipulation/);
  // The longest choice is cut short instead of widening the row past the window.
  assert.match(shared,/min-width:0/);assert.match(shared,/text-overflow:ellipsis/);
  const touch=rule(media(css,'any-pointer:coarse'),'.game-window select');
  assert.match(touch,/min-height:44px/);assert.match(touch,/font-size:16px/);
  // No rule picks the selects out one by one, which is how Weather came to be left unstyled.
  for(const id of selects)assert.doesNotMatch(css,new RegExp('#'+id+'\\b'),'#'+id+' is styled by the shared rule alone');
});

test('the Menu is short: time and weather open from the clock, settings and Find a place have their own homes',async()=>{
  const [html,app,map]=await Promise.all([read('index.html'),read('app.js'),read('campus-map.js')]);
  const menu=html.match(/<div class="hud-options-list">([\s\S]*?)<\/div>/)[1];
  assert.ok([...menu.matchAll(/<button /g)].length<=10,'ten rows or fewer');
  assert.doesNotMatch(menu,/<select|type="range"|id="findPlace"|id="soundWindow"/);
  // The clock on the map card is a button, named for what it does, that opens Time and weather.
  assert.match(html,/<button id="timeButton" class="campus-weather" type="button" aria-haspopup="dialog">[\s\S]*?change time, season and weather<\/span><\/button>/);
  assert.match(app,/\$\('timeButton'\)\.onclick=\(\)=>openWindow\('timeWindow'\)/);
  assert.match(app,/\$\('settingsMenu'\)\.onclick=\(\)=>openWindow\('settingsWindow'\)/);
  // Find a place opens from the campus map.
  assert.match(map,/data-find aria-haspopup="dialog"/);
  assert.match(app,/onFindPlace:\(\)=>navigation\?\.open\(\)/);
});

test('on a short screen the touch keys stack on top of the map card in one column',async()=>{
  const [html,css,app]=await Promise.all([read('index.html'),read('styles.css'),read('app.js')]);
  assert.match(html,/<div id="hudCorner">\s*<aside id="mapCard"[\s\S]*?<\/aside>\s*<\/div>/,'the corner holds the map card');
  assert.match(app,/callbacks\.keysHost=\$\('hudCorner'\)/,'both games put their touch keys in the corner');
  // On a tall screen the corner has no box, so the card and the keys keep their own places.
  assert.equal(rule(css,'#hudCorner'),'display:contents');
  const short=media(css,'max-height:460px'),corner=rule(short,'#hudCorner');
  assert.match(corner,/display:flex;flex-direction:column/);
  assert.match(corner,/right:calc\(14px \+ var\(--pad-r\)\);bottom:calc\(14px \+ var\(--pad-b\)\)/,'the corner respects the safe area');
  // The corner's own box must not swallow a look drag beside the card.
  assert.match(corner,/pointer-events:none/);
  const child=rule(short,'#hudCorner>*');
  assert.match(child,/position:static/);assert.match(child,/pointer-events:auto/);
  assert.match(rule(short,'#hudCorner .touch-actions'),/flex-direction:row-reverse/);
  assert.ok(css.indexOf('#hudCorner>*{')>css.indexOf('#mapCard{position:absolute'),'the column rule comes after the card’s own placement');
  assert.doesNotMatch(css,/\.touch-key\[data-key="dive"\]\{position:absolute/,'no key is placed by hand over the card');
});

test('the view shows a focus ring for the keyboard only, inside its edge, and is not focused by a link straight in',async()=>{
  const [css,app]=await Promise.all([read('styles.css'),read('app.js')]);
  assert.equal(rule(css,'#viewport:focus-visible'),'outline:3px solid #c47838;outline-offset:-3px');
  assert.doesNotMatch(css,/#viewport[^{}]*\{[^}]*outline:(none|0)/);
  assert.match(app,/const fromControl=Boolean\(document\.activeElement&&document\.activeElement!==document\.body\);/);
  assert.match(app,/if\(fromControl\)\$\('viewport'\)\.focus\(\{preventScroll:true\}\)/);
  // The map's button sits in a frame that clips, so its ring is drawn inside too.
  assert.equal(rule(css,'.walking-minimap button:focus-visible'),'outline-offset:-3px');
});

// The pose of everything in the scene: the walker's joints are the only parts that turn while it stands.
function stance(scene){
  const turns=[];
  scene.traverse(node=>turns.push(node.rotation.x.toFixed(4),node.rotation.y.toFixed(4),node.rotation.z.toFixed(4)));
  return turns.join();
}
function standing(reduced){
  class Element extends EventTarget{
    style={};clientWidth=540;clientHeight=380;hidden=false;
    setAttribute(){} append(){} prepend(){} remove(){} getContext(){return null;}
  }
  globalThis.document=new Element();document.createElement=()=>new Element();document.body=new Element();
  globalThis.window=new EventTarget();
  window.matchMedia=query=>Object.assign(new EventTarget(),{matches:reduced&&query==='(prefers-reduced-motion: reduce)'});
  globalThis.localStorage={getItem:()=>null,setItem(){}};
  const canvas=new Element();new Element().append(canvas);canvas.parentElement=new Element();
  const world={scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(55,1.4,.18,1500),renderer:{domElement:canvas},
    geo:{bounds:[-800,-800,800,800],buildings:[],paths:[],campus:[],woods:[],greens:[],landmarks:[],water:[]},
    groundHeight:()=>0,canWalk:()=>true,findSpawn:(x,z)=>({x,z}),titleView(){}};
  const game=createGame(world);
  let frame=0;
  const run=count=>{for(let i=0;i<count;i++)game.update(1/60,frame++/60);};
  return {game,run,pose:()=>stance(world.scene),key:(type,code)=>window.dispatchEvent(Object.assign(new Event(type),{code}))};
}

test('the walker stands still under reduced motion and still strides when walked',()=>{
  for(const reduced of [false,true]){
    const {game,run,pose,key}=standing(reduced);
    try{
      game.start({x:0,z:0,yaw:0});run(120);
      const first=pose();run(45);const second=pose();run(100);const third=pose();
      if(reduced){assert.equal(second,first,'no sway a moment later');assert.equal(third,first,'no slow look around');}
      else assert.ok(second!==first&&third!==second,'with no preference the walker breathes and looks about');
      key('keydown','KeyW');run(40);const stride=pose();run(9);
      assert.notEqual(pose(),stride,'walking moves the legs whatever the setting');
      assert.ok(game.state.speed>3);
    }finally{game.dispose();}
  }
});
