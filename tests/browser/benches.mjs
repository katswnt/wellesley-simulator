// All seat approaches in both renderers, then actual HUD and key gestures.
import assert from 'node:assert/strict';
import {launch,base,localSession} from './local-session.mjs';

const browser=await launch();
try{
  const sets=[];
  for(const canvas of [true,false]){
    const {page,errors}=await localSession(browser,canvas);
    await page.goto(base+'/?light=day&visit=science-center');
    await page.waitForSelector('body[data-screen="play"] .walking-minimap button',{timeout:90000});
    assert.equal(await page.locator('#play').getAttribute('aria-label'),canvas?'Campus walking map':'3D campus');
    const summary=await page.evaluate(async canvas=>{
      const {game,world}=window.session();
      const {benchPoint}=await import('/bench-sites.js');
      const failures=[];
      for(const b of world.benches){
        const [x,z]=b.access??benchPoint(b,0,.86);
        game.teleport(x,z,b.angle);game.update(.016,1);
        const sat=game.toggleSeat();
        game.update(.016,1);
        const s=game.state,arm=canvas?null:Math.hypot(s.x-world.camera.position.x,s.z-world.camera.position.z);
        if(!sat||s.bench!==b||!s.seated||s.move!=='sit'||s.speed||(!canvas&&arm<1.5))failures.push(['sit',b,arm]);
        if(sat)game.toggleSeat();
        game.update(.016,1);
        if(game.state.seated||game.state.move!=='ground'||Math.hypot(game.state.x-x,game.state.z-z)>.05)failures.push(['exit',b]);
      }
      const locations=world.benches.filter(b=>b.kind!=='path').map(b=>[b.name,b.x,b.z]);
      const seat=world.benches.find(b=>b.name==='Paramecium Pond Bench');
      game.teleport(...benchPoint(seat,0,.86),seat.angle);
      return {locations,failures,count:world.benches.length};
    },canvas);
    assert.deepEqual(summary.failures,[]);
    assert.ok(summary.count>=(canvas?31:168));
    sets.push(summary.locations);
    const button=page.locator('#benchAction');
    const seated=()=>page.evaluate(()=>window.session().game.state.seated);
    for(const [width,height] of [[320,568],[568,320]]){
      await page.setViewportSize({width,height});
      await button.waitFor();
      assert.equal(await button.getAttribute('aria-keyshortcuts'),'V');
      assert.match(await button.getAttribute('aria-label'),/Sit .*Paramecium Pond Bench/);
      await button.tap();assert.equal(await seated(),true);
      assert.match(await button.innerText(),/Stand up/);
      assert.match(await page.locator('#currentPlace').textContent(),/Paramecium Pond Bench .*Seated/);
      await button.tap();assert.equal(await seated(),false);
    }
    await page.keyboard.press('v');assert.equal(await seated(),true);
    await page.locator('#hudOptions summary').tap();
    await page.keyboard.press('v');assert.equal(await seated(),true);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.locator('#resumeGame').tap();
    await page.waitForFunction(()=>window.session().game.state.active);
    assert.equal(await seated(),true);
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(()=>!window.session().game.state.seated);
    await page.keyboard.up('ArrowUp');
    await button.focus();await page.keyboard.press('Enter');assert.equal(await seated(),true);
    await page.locator('#hudOptions summary').tap();
    await page.locator('#hoopMenu').tap();
    assert.equal(await seated(),false);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log((canvas?'Canvas':'3D')+' passed '+summary.count+' seats, phone gestures, keyboard, menus and race transfer');
  }
  assert.deepEqual(sets[1],sets[0],'named seats line up in both renderers');
}finally{await browser.close();}
