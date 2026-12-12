import assert from 'node:assert/strict';
import {launch,base,localSession} from './local-session.mjs';
const browser=await launch();
try{
  for(const canvas of [false,true]){
    const {page,errors}=await localSession(browser,canvas);
    await page.goto(base+'/?visit=academic-quad&light=day&season=summer&life=lively');
    await page.waitForFunction(()=>window.session?.().life?.people.length>0,null,{timeout:80000});
    if(!canvas)assert.equal(await page.evaluate(()=>window.session().game.cameraMode),'walk');
    const count=()=>page.evaluate(()=>window.session().life.people.length);
    const open=async()=>{
      await page.locator('#hudOptions summary').tap();
      await page.locator('#exploreMenu').tap();
    };
    const select=page.locator('#lifeLevel');
    const before=await count();
    await open();assert.equal(await select.inputValue(),'lively');
    await select.selectOption('off');
    await page.locator('#close').tap();
    await page.waitForFunction(()=>window.session().life.people.length===0);
    assert.equal(await count(),0);
    assert.equal(await page.evaluate(()=>localStorage.getItem('wellesley.campusLife')),'off');
    if(!canvas)await page.evaluate(()=>window.session().game.setCamera('lawn'));
    await open();await select.selectOption('quiet');
    await page.locator('.explore-choices button').filter({hasText:'Academic Quad'}).tap();
    await page.waitForFunction(()=>window.session().game.state.active&&window.session().life.people.length>0);
    const after=await count();
    if(!canvas)assert.equal(await page.evaluate(()=>window.session().game.cameraMode),'lawn');
    assert.ok(after<=before);
    await open();
    await page.locator('.explore-choices button').filter({hasText:'Class trees'}).tap();
    await page.waitForSelector('.tree-guide');
    await page.locator('#close').tap();
    await page.waitForFunction(()=>window.session().game.state.active);
    assert.deepEqual(errors,[]);
    console.log(canvas?'Canvas':'WebGL',{before,after});
    await page.close();
  }
}finally{await browser.close();}
