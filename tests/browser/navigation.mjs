// Run from a checkout with Playwright installed. Only serve files in dist, with no visitor room.
import assert from 'node:assert/strict';
import {geo} from '../../dist/map-data.js';
import {campusDestinations} from '../../dist/destinations.js';

import {launch,base,localSession} from './local-session.mjs';
const browser=await launch();
const places=campusDestinations(geo);
async function check(canvas){
  const mode=canvas?'Canvas':'WebGL';
  const {page,errors}=await localSession(browser,canvas);
  const tap=selector=>page.locator(selector).tap();
  const card=page.locator('.walk-directions'),mini='.walking-minimap button',map='.full-campus-map';
  const select=page.locator('.full-map-controls select'),status=page.locator('.full-map-controls [role=status]');
  const idInURL=()=>new URL(page.url()).searchParams.get('to');
  async function visit(query){
    await page.goto(base+'/?light=day&visit='+query);
    await page.waitForSelector('body[data-screen="play"] .walking-minimap button',{timeout:90000});
    assert.equal(await page.locator('#play').getAttribute('aria-label'),canvas?'Campus walking map':'3D campus');
  }
  async function ended(){
    assert.equal(idInURL(),null);
    assert.deepEqual(await page.evaluate(()=>{
      const {navigation,minimap}=window.session();
      return [navigation.current,minimap.trail];
    }),[null,null]);
  }
  async function direct(id){
    await tap(mini);
    await select.selectOption(id);
    assert.equal(await status.innerText(),geo.landmarks.find(l=>l.id===id).name);
    await tap(map+' [data-route]');
    await page.locator(map).waitFor({state:'hidden'});
    assert.equal(idInURL(),id);
    const expected=places.find(d=>d.id===id);
    await page.getByRole('region',{name:'Directions: '+expected.name,exact:true}).waitFor();
    assert.equal(await card.locator('[role=status]').getAttribute('aria-live'),'polite');
    const [x,z]=await page.evaluate(()=>window.session().minimap.trail.points.at(-1));
    assert.ok(Math.hypot(x-expected.target[0],z-expected.target[1])<.05,id);
  }
  await visit('science-center');
  await tap(mini);
  await select.selectOption('lake-waban');
  await tap(map+' [data-close]');await tap(mini);
  assert.equal(await select.inputValue(),'lake-waban');
  await select.selectOption('');
  for(let i=0;i<2;i++){
    assert.equal(await select.inputValue(),'');
    assert.equal(await status.innerText(),'Tap the map to place a pin.');
    for(const action of ['data-route','data-go'])assert.ok(await page.locator(map+' ['+action+']').isDisabled());
    await tap(map+' [data-close]');if(!i)await tap(mini);
  }
  assert.equal(geo.landmarks.length,13);
  for(const {id} of geo.landmarks)await direct(id);
  console.log(mode+' passed landmark selection, reset and 13 real map routes');
  for(const id of ['galen-stone-tower','lake-waban','hazard-quadrangle']){
    await visit(id+'&to='+id);
    await card.waitFor();
    assert.equal(await card.locator('[role=status]').textContent(),'You’ve reached '+places.find(d=>d.id===id).name+'.');
    await ended();
  }
  console.log(mode+' passed all three same-place links');
  await direct('clapp-library');
  await tap('#hudOptions summary');await tap('#hoopMenu');
  await page.waitForTimeout(2800);
  await ended();assert.ok(await card.isHidden());
  const hoopKey=canvas?'.hoop-prompt':'.touch-key[data-key="hoop"]';
  // Also approach the stand with new directions to exercise the walk-up path.
  await direct('clapp-library');
  await tap(hoopKey);await page.locator('.hoop-card').waitFor();
  await ended();
  const finish=async()=>{
    // Feed successive points on the actual lane through the game controller and race.
    const phase=await page.evaluate(()=>{
      const {hoop,game}=window.session(),{course}=hoop;
      for(let s=course.start.s-5;s<course.finish.s+2;s++){
        const {x,z,dx,dz}=course.at(s);
        game.teleport(x,z,Math.atan2(dx,dz));
        hoop.update(.5);
        if(hoop.run.phase==='down')hoop.update(3);
        if(hoop.run.phase==='done')break;
      }
      return hoop.run.phase;
    });
    assert.equal(phase,'done');
    await page.locator('.hoop-result').waitFor();
  };
  await finish();
  await tap('.hoop-result .primary');
  await ended();
  await tap(hoopKey);await finish();
  await tap('.hoop-result .paper-btn');
  await ended();assert.ok(await card.isHidden());
  assert.deepEqual(errors,[]);
  console.log(mode+' passed menu, walk-up, two finishes, retry and exit with zero page errors');
  await page.close();
}
try{for(const canvas of [true,false])await check(canvas);}finally{await browser.close();}
