import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {phoneSizes,hudPieces} from '../tools/phone-layout.mjs';

// The owner tried the walk on a phone with other visitors on 11 December 2026: "a lot isn't
// optimized for mobile". The headless phone check in the boot check measures the real layout;
// these tests hold the rules it rests on.
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const rule=(css,selector)=>{
  const at=css.indexOf(selector+'{');
  assert.ok(at>=0&&!/[\w\])*-]/.test(css[at-1]??''),'the sheet has a rule for '+selector);
  return css.slice(at+selector.length+1,css.indexOf('}',at));
};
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

test('the notch and home bar are one setting: the touch controls and the atlas bars use the page’s inset variables',async()=>{
  const css=await read('dist/styles.css');
  // env() is read once, into --pad-*, so the phone check can stand in for a notch by setting them.
  assert.equal(css.match(/env\(safe-area-inset/g).length,4);
  assert.match(rule(css,'body[data-screen]'),/--pad-t:env\(safe-area-inset-top,0px\)/);
  const pad=css.slice(css.indexOf('.touch-pad {'),css.indexOf('.touch-knob'));
  assert.match(pad,/left:calc\(14px \+ var\(--pad-l\)\);bottom:calc\(36px \+ var\(--pad-b\)\)/);
  assert.match(rule(css,'.touch-run '),/left:calc\(154px \+ var\(--pad-l\)\);bottom:calc\(40px \+ var\(--pad-b\)\)/);
  assert.match(rule(css,'.touch-actions '),/right:calc\(12px \+ var\(--pad-r\)\)/);
  // The atlas header grows by the notch instead of sitting under it, and the footer by the home bar.
  assert.match(rule(css,'\n#atlasHeader'),/box-sizing:content-box;padding-top:var\(--pad-t\)/);
  assert.match(rule(css,'\n#atlasFooter'),/box-sizing:content-box;padding-bottom:var\(--pad-b\)/);
  assert.match(rule(css,'#atlasHeader>:first-child,.intro'),/margin-left:var\(--pad-l\)/);
  assert.match(rule(css,'#atlasHeader>:last-child,.rose,.zoom'),/margin-right:var\(--pad-r\)/);
});

test('on a touch screen every text box takes 16 px text, so iOS does not zoom the page into it',async()=>{
  const [css,map,html]=await Promise.all([read('dist/styles.css'),read('dist/campus-map.js'),read('dist/index.html')]);
  const touch=media(css,'any-pointer:coarse');
  for(const selector of ['.select-wrap select','.preference select','.game-window select'])
    assert.match(rule(touch,selector),/font-size:16px/,selector);
  assert.match(touch,/\.carillon-tunes select\{min-height:44px;font-size:16px\}/);
  assert.match(media(map,'any-pointer:coarse'),/\.full-campus-map select\{font-size:16px\}/);
  // The page's own text boxes are 16 px everywhere.
  assert.deepEqual([...html.matchAll(/<(?:input|textarea)[^>]*\bid="(\w+)"/g)].map(m=>m[1]).filter(id=>!/^(volume|mix|bird)/.test(id)),
    ['roomSearch','visitorName','placeSearch','bugText','bugShot']);
  assert.match(rule(css,'#roomForm :is(input,select)'),/font:400 16px/);
  assert.match(rule(css,'.name-field input'),/font:500 16px/);
  assert.match(rule(css,'#placeSearch'),/font:400 16px/);
  assert.match(rule(css,'#bugReport textarea,#bugReport input[type=file]'),/font:400 16px/);
});

test('on a touch screen the Menu rows, title links, atlas controls, close buttons and colour swatches are 44 px',async()=>{
  const [css,map]=await Promise.all([read('dist/styles.css'),read('dist/campus-map.js')]);
  const touch=media(css,'any-pointer:coarse');
  const tall=rule(touch,'.hud-options-list>*,#titleCustomize,.reel-links :is(a,button),.atlas-sources a,.guide-row summary,.small-button,.paper-btn,#atlasHome');
  assert.equal(tall,'min-height:44px');
  assert.equal(rule(touch,':is(#close,.carillon-close,#help,#sound)'),'width:44px;height:44px');
  assert.equal(rule(touch,'.zoom button'),'width:44px;height:44px');
  assert.match(rule(touch,'.pin'),/min-width:44px;min-height:44px;justify-content:flex-end/,'a pin grows upward, so its point stays on its place');
  assert.match(rule(touch,'.outfit-colours .od-swatches'),/minmax\(44px,1fr\)/);
  // The small credit links keep their look and gain touch above and below.
  assert.equal(rule(touch,'.reel-credit a'),'padding-block:14px;margin-block:-14px');
  assert.match(rule(touch,'body[data-screen="play"] #osmCredit'),/padding-bottom:32px;margin-bottom:-32px/,'the credit at the top of the walk reaches down, not into the notch');
  assert.equal(rule(touch,'#atlasFooter button'),'padding-top:30px;margin-top:-30px','About the map reaches up, not into the home bar');
  assert.match(media(map,'any-pointer:coarse'),/\.full-campus-map :is\(button,select\),\.full-campus-map label\.map-orientation\{min-height:44px\}/);
  // A baton is a 44 px target too: the clavier is as wide as that needs, and scrolls sideways.
  assert.match(touch,/\.clavier\{min-width:940px\}\.baton\.sharp\{margin:0 1px\}/);
  assert.match(rule(css,'.carillon-tunes select'),/min-width:0;max-width:100%/,'a long tune name cannot push the console sideways');
});

test('door prompts, notes and the hoop prompt stand in one column, so two never lie on one another',async()=>{
  const [css,html,app]=await Promise.all([read('dist/styles.css'),read('dist/index.html'),read('dist/app.js')]);
  const column=html.slice(html.indexOf('<div id="playNotes">'),html.indexOf('</div>',html.indexOf('<div id="playNotes">')));
  for(const id of ['nearbyDoor','arcadeDoor','towerConsole','interiorsSoon','carillonNote','paceHint','crewNote','lakeWarning'])
    assert.match(column,new RegExp('id="'+id+'"'),id+' is in the column');
  assert.match(rule(css,'#playNotes'),/position:absolute;.*display:flex;flex-direction:column-reverse;.*pointer-events:none/);
  assert.match(rule(css,'#playNotes>button'),/pointer-events:auto/,'a door prompt in the column can still be tapped');
  // Nothing in the column is placed on its own any more.
  for(const selector of ['#towerConsole','.hoop-caption'])assert.doesNotMatch(rule(css,selector),/position:absolute|bottom:/,selector);
  assert.match(rule(css,'.hoop-prompt'),/position:static/);
  assert.match(app,/createHoopRolling\(\{container:\$\('play'\),promptHost:\$\('playNotes'\)/);
  // Both races, the 3D one and the map one for a phone without WebGL, pass the column on.
  for(const file of ['dist/hoop-rolling.js','dist/hoop-map.js']){
    const race=await read(file);
    assert.match(race,/createHoopRolling\(\{container,promptHost,/,file);
    assert.match(race,/createHoopActivity\(\{container,promptHost,/,file);
  }
  // On a phone the column keeps left of the map card, whatever the card's width.
  assert.match(css,/#playNotes\{left:calc\(10px \+ var\(--pad-l\)\);right:calc\(20px \+ var\(--pad-r\) \+ var\(--card-w\)\)/);
});

test('on a short touch screen Wave leaves the right edge to the keys, and the race card goes under the Menu',async()=>{
  const css=await read('dist/styles.css');
  const short=media(css,'max-height:460px');
  assert.match(short,/\.touch-controls #play \.actions\{top:auto;right:auto;left:50%;bottom:calc\(10px \+ var\(--pad-b\)\)/);
  assert.match(short,/\.touch-controls \.hoop-card\{left:calc\(10px \+ var\(--pad-l\)\);right:auto\}/);
  assert.match(rule(css,'.touch-controls .hoop-card'),/top:calc\(64px \+ var\(--pad-t\)\)/,'upright, the race card sits below Wave');
  assert.match(rule(css,'.touch-controls #play:has(.hoop-card:not([hidden])) .walk-directions'),/display:none/);
});

test('the outfitting desk and the rooms indoors keep inside the notch and take touch-sized controls',async()=>{
  const [desk,rooms]=await Promise.all([read('dist/character.js'),read('dist/interiors.js')]);
  for(const [name,css] of [['desk',desk],['rooms',rooms]])assert.doesNotMatch(css,/env\(safe-area/,name+' reads the page’s --pad insets');
  assert.match(desk,/dialog\.outfit-desk\[open\]\{padding:var\(--pad-t,0px\) var\(--pad-r,0px\) var\(--pad-b,0px\) var\(--pad-l,0px\)\}/);
  assert.match(desk,/@media\(any-pointer:coarse\)\{\.outfit-desk button\{min-height:44px\}\}/);
  assert.match(rooms,/\.room-world select\{min-height:44px;font-size:16px\}/);
});

test('the boot check walks a touch phone through every screen at six phone sizes, upright and on its side',async()=>{
  const boot=await read('tools/boot-check.mjs');
  assert.match(boot,/import \{checkPhoneLayout\} from '\.\/phone-layout\.mjs'/);
  assert.match(boot,/problems\.push\(\.\.\.layout\)/);
  assert.deepEqual(phoneSizes.map(p=>p.width+'×'+p.height),['375×812','390×844','430×932','844×390','320×568','568×320']);
  for(const phone of phoneSizes){
    const {t,r,b,l}=phone.safe,upright=phone.height>phone.width;
    if(Math.min(phone.width,phone.height)===320)assert.deepEqual(phone.safe,{t:0,r:0,b:0,l:0});
    else assert.ok(upright?t>0&&b>0:l>0&&r>0&&b>0,phone.name+' stands in for a notch and a home bar');
  }
  for(const piece of ['#mapCard','.touch-pad','.touch-run','.touch-actions','#play .actions','#playNotes','#play .walk-directions','.hoop-card'])
    assert.ok(hudPieces.includes(piece),piece+' is among the pieces that must not overlap');
});
