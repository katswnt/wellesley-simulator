// Offline. Enter the virtual lake view, then walk the arboretum path in each renderer.
import assert from 'node:assert/strict';
import {base,launch,localSession} from './local-session.mjs';
const browser=await launch();
try{
  for(const canvas of [true,false]){
    const {page,errors}=await localSession(browser,canvas,{mobile:canvas});
    const click=selector=>page.locator(selector).click();
    const explore=async name=>{
      await click('#hudOptions summary');await click('#exploreMenu');
      await page.locator('.explore-choices button').filter({hasText:name}).click();
    };
    await page.goto(base+'/?visit=hunnewell-topiary&light=day&season=spring');
    await page.waitForFunction(()=>document.querySelector('.topiary-view img')?.naturalWidth>0,null,{timeout:90000});
    assert.equal(await page.locator('#play').getAttribute('aria-label'),canvas?'Campus walking map':'3D campus');
    const spot=()=>page.evaluate(()=>{
      const {x,z,yaw,pitch}=window.session().game.state;
      return {x,z,yaw,pitch};
    });
    const start=await spot();
    assert.ok(Math.hypot(start.x+18,start.z-439)<1);
    assert.match(await page.locator('.topiary-view').innerText(),/private/);
    const zoom='.topiary-view button';
    assert.equal(await page.locator(zoom).isVisible(),!canvas);
    if(!canvas){
      await click(zoom);assert.ok(await page.locator('.topiary-view canvas').isVisible());
      await click(zoom);
    }
    assert.deepEqual(await spot(),start);
    await click('#close');
    await explore('Tupelo Point');
    await page.waitForFunction(()=>window.session().game.state.z===434);
    await click('#landscapeInfo');await click('#close');
    await explore('H. H. Hunnewell Arboretum');
    await page.waitForFunction(()=>window.session().game.state.x===358.9);
    await click('#landscapeInfo');
    assert.equal(await page.locator('.garden-walks button').count(),3);
    await page.getByRole('button',{name:'Azalea Hill'}).click();
    await page.waitForFunction(()=>window.session().navigation.current?.name==='Azalea Hill');
    assert.equal(await page.evaluate(()=>window.session().navigation.startAt({x:-93.5,z:748.5})),false);
    await click('.walking-minimap button');
    const select=page.locator('.full-map-controls select');
    await select.selectOption('hunnewell-topiary');
    await click('.full-campus-map [data-route]');
    await page.waitForFunction(()=>window.session().navigation.current?.id==='hunnewell-topiary');
    assert.deepEqual(await page.evaluate(()=>window.session().minimap.trail.points.at(-1)),[-18,439]);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Landscape views and directions passed in '+(canvas?'Canvas':'3D'));
  }
}finally{await browser.close();}
