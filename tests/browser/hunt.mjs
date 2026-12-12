import assert from 'node:assert/strict';
import {launch,base,localSession} from './local-session.mjs';
import {huntStops} from '../../dist/hunt-routes.js';
const browser=await launch();
try{
  for(const canvas of [true,false]){
    const {page,errors}=await localSession(browser,canvas,{mobile:canvas});
    const press=s=>page.locator(s).click({timeout:14000});
    await page.goto(base+'/?visit=scavenger-hunt&light=day&season=spring');
    await page.waitForSelector('#huntStart',{timeout:90000});
    await press('#huntStart');
    const note='On the path, <i>under the trees</i>.';
    await page.locator('#journalText').fill(note);
    const order=[3,0,5,2,1,4,7,6];
    for(const [number,index] of order.entries()){
      await press('[data-stop="'+index+'"]');
      assert.equal(await page.locator('.journal-hint').count(),1);
      await press('.journal-route');
      await page.waitForFunction(()=>window.session().game.state.active);
      await page.evaluate(([x,z])=>window.session().game.teleport(x,z),huntStops[index].target);
      await press('#cardPrompt');
      assert.equal(await page.locator('#panelHeading').textContent(),huntStops[index].name);
      if(number===0){
        const saving=page.waitForEvent('download');
        await press('.journal-save');const file=await saving;
        assert.equal(file.suggestedFilename(),'wellesley-'+huntStops[index].id+'.png');
        assert.equal(await file.failure(),null);
        await page.locator('#journalText').fill('First stop');
      }
      await press('.journal-home');
      assert.equal(await page.locator('.journal-item.found').count(),number+1);
      assert.equal(await page.locator('#journalText').inputValue(),note);
    }
    assert.match(await page.locator('.journal h3').textContent(),/eight postcards/);
    await page.reload();await page.waitForSelector('.journal-item.found',{timeout:90000});
    assert.equal(await page.locator('.journal-item.found').count(),8);
    assert.equal(await page.locator('#journalText').inputValue(),note);
    await press('[data-stop="3"]');
    assert.equal(await page.locator('#journalText').inputValue(),'First stop');
    await press('.journal-home');await press('.journal-reset summary');await press('.journal-reset button');
    assert.equal(await page.locator('.journal-item.found').count(),0);
    assert.deepEqual(errors,[]);
    console.log(canvas?'Canvas':'3D','eight non-sequential routes, cards, download, notes, reload and restart passed');
    await page.close();
  }
}finally{await browser.close()}
