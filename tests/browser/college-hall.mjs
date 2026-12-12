import assert from 'node:assert/strict';
import {launch,base,localSession} from './local-session.mjs';
import {collegeHallAnchors} from '../../dist/college-hall-site.js';
const browser=await launch();
try{
  for(const canvas of [true,false]){
    const {page,errors}=await localSession(browser,canvas);
    await page.goto(base+'/?visit=college-hall&light=day');
    const select=page.locator('#hallTour select');
    await select.waitFor({timeout:90000});
    const position=()=>page.evaluate(()=>{const {x,z,yaw,pitch,cameraMode}=window.session().game.state;return [x,z,yaw,pitch,cameraMode];});
    const before=await position();
    await page.locator('.hall-toggle').tap();
    await page.waitForSelector('#hallChart canvas');
    assert.equal(await page.locator('.hall-toggle').getAttribute('aria-pressed'),'true');
    for(const [i,stop] of collegeHallAnchors.entries()){
      await select.selectOption(String(i));
      assert.equal(await page.locator('.hall-caption p').innerText(),stop.detail);
      if(canvas){
        await page.waitForFunction(()=>document.querySelector('.hall-still')?.naturalWidth>0);
      }else if(stop.compare){
        await page.locator('.hall-era').tap();
        assert.equal(await page.locator('.hall-year').textContent(),'Today');
        await page.locator('.hall-era').tap();
      }
    }
    await page.locator('.hall-read').tap();
    await page.waitForSelector('.hall-book[open]');
    await page.locator('.hall-close').tap();
    await page.locator('.hall-exit').tap();
    await page.waitForFunction(()=>window.session().game.state.active);
    assert.deepEqual(await position(),before);assert.deepEqual(errors,[]);
    console.log(canvas?'Illustrated':'3D','all viewpoints and return passed');
    await page.close();
  }
}finally{await browser.close()}
