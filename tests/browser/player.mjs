// Offline interaction checks. No report is submitted.
import assert from 'node:assert/strict';
import {launch,base,localSession} from './local-session.mjs';
const browser=await launch();
async function check(canvas){
  const mode=canvas?'Canvas':'WebGL';
  const {page,errors}=await localSession(browser,canvas,{mobile:false});
  const click=selector=>page.locator(selector).click(),key=k=>page.keyboard.press(k);
  const menu=async item=>{await click('#hudOptions summary');await click(item);};
  const state=()=>page.evaluate(()=>{const {pace,riding,x,z,active}=window.session().game.state;return {pace,riding,x,z,active};});
  const dialogs=()=>page.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id||d.className));
  await page.clock.setFixedTime(new Date('2026-07-20T19:00:00Z'));
  await page.addInitScript(()=>localStorage.setItem('wellesley.weather','rain'));
  await page.goto(base+'/?visit=galen-stone-tower&season=winter&weather=after-snow&light=day');
  await page.waitForSelector('body[data-screen=play] .walking-minimap button',{timeout:90000});
  assert.equal(await page.locator('#play').getAttribute('aria-label'),canvas?'Campus walking map':'3D campus');
  assert.equal(await page.locator('#season').inputValue(),'winter');
  assert.equal(await page.locator('#weather').inputValue(),'after-snow');
  assert.equal(await page.evaluate(()=>localStorage.getItem('wellesley.weather')),'rain');
  if(!canvas){
    // Watch the actual sky clock while the game runs and the OS preference changes.
    const sky=()=>page.evaluate(async()=>{
      const uniforms=window.session().world.scene.children.find(o=>o.material?.uniforms?.cloudSun).material.uniforms;
      const start=uniforms.clock.value;
      for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);
      return uniforms.clock.value-start;
    });
    assert.equal(await sky(),0);
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert.ok(await sky()>0);
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await sky(),0);
  }
  const start=await state();
  await click('#hudOptions summary');await key('b');await key('5');await key('Escape');
  assert.deepEqual(await dialogs(),[]);assert.deepEqual(await state(),start);
  await menu('#settingsMenu');await click('#soundWindow');
  await key('5');await key('b');await key('Escape');
  assert.deepEqual(await dialogs(),['settingsWindow']);
  await key('5');await key('b');await key('Escape');
  assert.deepEqual(await dialogs(),[]);assert.deepEqual(await state(),start);
  await click('.walking-minimap button');
  for(const s of ['.full-map-controls select','.tree-picker select']){
    if(s.includes('tree'))await click('.tree-toggle');
    await page.locator(s).focus();await key('m');
    assert.deepEqual(await dialogs(),['full-campus-map']);
  }
  await click('.full-campus-map [data-find]');await key('ArrowDown');
  await key('b');await key('5');await key('ArrowDown');
  assert.equal((await state()).active,false);
  await key('Escape');await page.waitForFunction(()=>window.session().game.state.active);
  assert.deepEqual(await dialogs(),[]);assert.deepEqual(await state(),start);
  await menu('#browseBuildings');await page.waitForFunction(()=>document.activeElement?.id==='roomSearch');
  await page.keyboard.type('student center');
  assert.equal(await page.locator('#roomBuilding').inputValue(),'campus-center');
  await click('#walkToDoor');await page.locator('.walk-directions').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('to'),'campus-center');
  await click('.walk-directions button');
  console.log(mode+' passed season, nested dialogs, native type-ahead, search and Buildings');
  await menu('#settingsMenu');await click('#soundWindow');
  for(const name of ['#volume','#mixCarillon']){
    await page.locator(name).focus();await key('Home');
  }
  await key('Escape');await key('Escape');
  await menu('#carillonMenu');
  const notice=page.locator('.carillon-sound');
  assert.match(await notice.innerText(),/Master volume is zero/);
  await click('.carillon-sound button');
  assert.match(await notice.innerText(),/Carillon volume is zero/);
  assert.equal(await page.locator('#mixCarillon').inputValue(),'0');
  await click('.carillon-sound button');assert.ok(await notice.isHidden());
  assert.notEqual(await page.locator('#mixCarillon').inputValue(),'0');
  await key('Escape');
  await menu('#reportBug');await page.locator('#bugText').fill('Test draft stays here');
  await click('#bugOmit');await key('Escape');
  await menu('#reportBug');
  assert.equal(await page.locator('#bugText').inputValue(),'Test draft stays here');
  await click('#bugMove');assert.ok(await page.locator('#bugOmit').isVisible());
  await key('Escape');
  if(!canvas){
    await menu('#settings');await page.locator('#outfitPreview canvas').waitFor();
    await page.getByText('Keyboard controls',{exact:true}).click();
    await page.getByLabel('Mount or dismount').selectOption('KeyJ');
    await page.getByLabel('Drop from ledge, or dive').selectOption('Digit5');
    await key('Escape');await menu('#settingsMenu');await click('#controlsWindow');
    const shortcut=async name=>page.locator('.keyline').filter({hasText:name}).locator('kbd').textContent();
    assert.equal(await shortcut('Bicycle'),'J');
    assert.equal(await shortcut('Dive / surface'),'5 / Space');
    assert.equal(await page.locator('.keyline').filter({hasText:'Sprint'}).count(),0);
    await key('Escape');await page.waitForFunction(()=>window.session().game.state.active);
    await key('j');assert.equal((await state()).riding,true);await key('j');
  }
  assert.deepEqual(errors,[]);
  console.log(mode+' passed sound restoration, report draft and control checks');
  await page.close();
}
try{for(const canvas of [true,false])await check(canvas);}finally{await browser.close();}
