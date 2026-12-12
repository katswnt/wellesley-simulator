// Offline. Exercise the real menus, year picker and map-only fallback.
import assert from 'node:assert/strict';
import {launch,base,localSession} from './local-session.mjs';
const browser=await launch();
try{
  for(const canvas of [true,false]){
    const {page,errors}=await localSession(browser,canvas,{mobile:canvas});
    const click=selector=>page.locator(selector).click();
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('wellesley.explorer')));
    const year=page.getByLabel('Class year',{exact:true});
    const menu=async item=>{await click('#hudOptions summary');await click(item);};
    await page.goto(base+'/');
    await page.waitForFunction(()=>typeof window.session==='function',null,{timeout:90000});
    await click('#titleCustomize');
    await year.selectOption('2030',{timeout:90000});
    assert.equal((await saved()).coat,'#522398');
    await click('.od-done');
    await page.goto(base+'/?classTree=2000&light=day&season=summer');
    await page.waitForSelector('#classTree',{timeout:90000});
    assert.equal(await page.locator('#play').getAttribute('aria-label'),canvas?'Campus walking map':'3D campus');
    assert.match(await page.locator('#classTree').innerText(),/2000/);
    await click('#classTree');
    assert.match(await page.locator('.tree-guide article').innerText(),/Black tupelo/);
    await click('.tree-guide .primary');
    await menu('#settings');
    assert.equal(await year.inputValue(),'2030');
    await page.getByLabel('Wear class colour on').selectOption('shoes');
    assert.equal((await saved()).coat,'#0f3d8c');
    assert.equal((await saved()).shoes,'#522398');
    await click('.class-colours button');
    assert.equal((await saved()).shoes,'#4a3327');
    await year.selectOption('1966');
    await click(canvas?'.od-done':'#close');
    await menu('#exploreMenu');
    await page.locator('.explore-choices button').filter({hasText:'Class trees'}).click();
    await page.locator('.tree-guide select').selectOption('1966');
    assert.match(await page.locator('.tree-guide article').innerText(),/Your year/);
    await click('.tree-guide .primary');
    await page.waitForFunction(()=>window.session().navigation.current?.name==='Class of 1966 tree');
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Class traditions passed in '+(canvas?'Canvas':'3D'));
  }
}finally{await browser.close();}
