import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {places} from '../../dist/places.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base=process.argv[2] || 'http://127.0.0.1:8787/';
const screenshots=process.env.BROWSER_SCREENSHOTS;
if(screenshots)await mkdir(screenshots,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || undefined,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
});

async function layout(page, label, selectors) {
  const issues=await page.evaluate(selectors=>{
    const problems=[];
    if(document.documentElement.scrollWidth>innerWidth+1)problems.push('horizontal overflow');
    for(const selector of selectors){
      const node=document.querySelector(selector);
      if(!node){problems.push('missing '+selector);continue;}
      const r=node.getBoundingClientRect();
      if(r.width<1 || r.height<1 || r.left<-.5 || r.right>innerWidth+.5 || r.top<-.5 || r.bottom>innerHeight+.5){
        problems.push(selector+' outside viewport '+JSON.stringify([r.left,r.top,r.right,r.bottom].map(Math.round)));
      }else{
        const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        if(!node.contains(top))problems.push(selector+' obscured by '+(top?.id||top?.className||top?.tagName));
      }
    }
    return problems;
  },selectors);
  assert.deepEqual(issues,[],label);
}
async function capture(page,name) {
  if(screenshots)await page.screenshot({path:join(screenshots,name+'.png'),timeout:30000});
}
async function cycle(page, action) {
  await action();
  await page.waitForFunction(()=>document.getElementById('bike').textContent.trim()==='Dismount');
  // Mounting takes 0.45 seconds of simulated time, with a per-frame integration cap.
  await page.evaluate(()=>new Promise(resolve=>{
    let simulated=0,last=performance.now();
    function tick(now){simulated+=Math.min((now-last)/1000,.05);last=now;if(simulated>.65)resolve();else requestAnimationFrame(tick);}
    requestAnimationFrame(tick);
  }));
  await action();
  await page.waitForFunction(()=>document.getElementById('bike').textContent.trim()==='Bicycle');
}
async function testDevice({name,width,height,mobile}) {
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  const page=await context.newPage();
  const errors=[];
  const failureMessages=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('crash',()=>errors.push('browser tab crashed'));
  page.on('console',msg=>{
    if(msg.type()==='error' || /shader error|context lost/i.test(msg.text()))errors.push(msg.text());
  });
  page.on('response',r=>{
    if(r.status()>=400 && new URL(r.url()).origin===new URL(base).origin)errors.push(r.status()+' '+new URL(r.url()).pathname);
  });
  page.setDefaultTimeout(30000);
  try{
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(count=>document.querySelectorAll('#destination option').length===count,places.length);
    const destinations=await page.locator('#destination option').evaluateAll(options=>options.map(option=>option.value));
    assert.deepEqual(destinations,places.map(place=>place.id),name+' lists each campus destination');
    await page.locator('#titlePlay').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('#title')?.dataset.live==='true',null,{timeout:90000});
    await layout(page,name+' title',['#titlePlay','#titleCustomize','#titleAtlas']);
    await capture(page,name+'-title');
    if(mobile){
      for(const viewport of [{width:320,height:568},{width:844,height:390}]){
        await page.setViewportSize(viewport);
        await layout(page,'phone title at '+viewport.width+'px',['#titlePlay','#titleCustomize','#titleAtlas']);
      }
      await page.setViewportSize({width,height});
    }
    await page.locator('#titleCustomize').click();
    const character=page.getByRole('dialog',{name:'Dress your explorer',exact:true});
    await character.waitFor();
    await character.locator('canvas').waitFor();
    const coat=character.getByRole('button',{name:'Coat: Spruce',exact:true});
    await coat.click();
    assert.equal(await coat.getAttribute('aria-pressed'),'true');
    await character.getByRole('button',{name:'Turn the explorer to the right'}).click();
    await capture(page,name+'-character');
    await character.getByRole('button',{name:'Done',exact:true}).click();
    await page.locator('#titleAtlas').click();
    await page.locator('#enter').waitFor({state:'visible'});
    await layout(page,name+' atlas',['#enter','#destination','#zoomIn']);
    const pins=await page.locator('#pins button').evaluateAll(buttons=>buttons.map(button=>button.dataset.id));
    assert.deepEqual(pins,destinations,name+' atlas pins match the destination picker');
    await page.locator('#destination').selectOption('lake-waban');
    await page.locator('#zoomIn').click();
    assert.equal(await page.locator('#zoomOut').isEnabled(),true);
    await page.locator('#resetMap').click();
    await page.locator('#enter').click();
    await page.waitForFunction(()=>!document.getElementById('play').hidden && !!document.querySelector('#viewport canvas') && document.getElementById('atlas').hidden,null,{timeout:90000});
    assert.equal(await page.locator('#play').getAttribute('aria-label'),'3D campus');
    const webgl=await page.locator('#viewport canvas').evaluate(canvas=>{
      const gl=canvas.getContext('webgl2') || canvas.getContext('webgl');
      return gl?{width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,error:gl.getError()}:null;
    });
    assert.ok(webgl?.width>0 && webgl.height>0,'WebGL drawing buffer');assert.equal(webgl.error,0);
    const hud=mobile?['[data-key="bike"]','[data-key="jump"]','.touch-run','#swing','#glide','[aria-label="Movement pad"]']:[];
    for(const selector of hud){
      const box=await page.locator(selector).boundingBox();
      assert.ok(box && box.width>=44 && box.height>=44,selector+' minimum touch target');
    }
    try{await layout(page,name+' play',['#hudOptions summary',...hud]);}catch(e){failureMessages.push(e.message);}
    await capture(page,name+'-play');
    if(mobile){
      const pad=page.getByLabel('Movement pad',{exact:true});
      const box=await pad.boundingBox();
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height*.2);
      await cycle(page,()=>page.locator('[data-key="bike"]').tap());
      await page.locator('[data-key="jump"]').tap();
    }else{
      await page.locator('#viewport canvas').click();
      await page.keyboard.down('w');
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await page.keyboard.up('w');
      await cycle(page,()=>page.keyboard.press('b'));
      await page.keyboard.press('Space');
    }
    const fullMap=page.locator('dialog.full-campus-map');
    if(mobile)await page.getByRole('button',{name:'Open campus map',exact:true}).tap();
    else await page.keyboard.press('m');
    await fullMap.waitFor();
    const mapCanvas=fullMap.locator('canvas');
    if(mobile)await mapCanvas.tap();else await mapCanvas.press('Space');
    const teleport=fullMap.locator('[data-go]');
    assert.ok(await teleport.isEnabled(), 'map click or Space sets a usable pin');
    const pinLabel=await fullMap.getByRole('status').innerText();
    const treeMode=fullMap.getByRole('button',{name:'Trees',exact:true});
    assert.equal(await treeMode.getAttribute('aria-pressed'),'false');
    await treeMode.click();
    assert.equal(await teleport.isVisible(),false);
    const treeList=fullMap.getByRole('combobox',{name:'Find an inventory tree'});
    assert.ok(await treeList.locator('option').count()>100);
    await fullMap.getByRole('button',{name:'Nearest to me'}).click();
    assert.match(await fullMap.getByRole('status').innerText(),/2021 lidar/);
    assert.match(await fullMap.getByRole('status').getByRole('link').getAttribute('href'),/FeatureServer\/\d+\/\d+$/);
    await mapCanvas.press('Enter');
    assert.ok(await fullMap.isVisible(),'tree identification keeps the travel pin separate');
    await treeList.selectOption({index:1});
    assert.match(await fullMap.getByRole('status').innerText(),/Estimated height/);
    await treeMode.click();
    assert.equal(await fullMap.getByRole('status').innerText(),pinLabel);
    assert.ok(await teleport.isEnabled());
    await fullMap.locator('[data-close]').click();
    await fullMap.waitFor({state:'hidden'});
    await page.getByRole('button',{name:'Open campus map',exact:true}).click();
    await fullMap.getByRole('combobox').selectOption('science-center');
    assert.match(await fullMap.getByRole('status').textContent(),/science center/i);
    await capture(page,name+'-map');
    await teleport.click();
    await fullMap.waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.querySelector('#currentPlace')?.textContent.includes('Science Center'));

    const menu=page.locator('#hudOptions');
    await menu.locator('summary').click();
    await layout(page,name+' game menu',['#settings','#light','#leave']);
    await page.locator('#light').selectOption('dusk');
    assert.equal(await page.locator('#light').inputValue(),'dusk');
    await page.locator('#settings').click();
    assert.equal(await page.getByRole('heading',{name:'Explorer settings'}).isVisible(),true);
    if(mobile){
      const abilities=page.locator('#preferences details').filter({hasText:'Movement abilities'});
      await abilities.locator('summary').click();
      for(const [label,id] of [['Web swing','swing'],['Gliding','glide']]){
        await abilities.getByLabel(label,{exact:true}).uncheck();
        await page.locator('#'+id).waitFor({state:'hidden'});
        await abilities.getByLabel(label,{exact:true}).check();
        await page.locator('#'+id).waitFor({state:'visible'});
      }
    }
    await page.locator('#close').click();
    if(mobile)assert.ok(await page.locator('#glide').isDisabled(),'glide unavailable on ground');
    if(await menu.getAttribute('open')===null)await menu.locator('summary').click();
    await page.locator('#leave').click();
    await page.locator('#atlasHome').click();
    await page.locator('#titlePlay').click();
    await page.waitForFunction(()=>document.body.dataset.screen==='play' && !document.getElementById('play').inert);
    // A comparison photo can be nearer a different landmark than its subject.
    const beebe = mobile ? ['facade=beebe-hall','Beebe Hall'] : ['visit=beebe-college-road','Beebe Hall from College Road'];
    await page.goto(new URL('?'+beebe[0]+'&light=day',base).href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(label=>document.getElementById('currentPlace')?.textContent===label,beebe[1]);
    await page.getByRole('button',{name:'Open campus map',exact:true}).click();
    await fullMap.locator('.full-map-controls select').selectOption('science-center');
    await teleport.click();
    await page.waitForFunction(()=>document.getElementById('currentPlace')?.textContent.includes('Science Center'));
    assert.deepEqual(failureMessages,[]);assert.deepEqual(errors,[],name+' console and requests');
    console.log(name+' passed at '+width+'×'+height+': '+JSON.stringify(webgl));
  }catch(error){
    await capture(page,name+'-failure').catch(()=>{});
    console.error(name+' failed:',error.stack || error.message,'console/errors:',errors,failureMessages);
    throw error;
  }finally{await context.close();}
}
try{
  const results=[];
  const devices=[
    {name:'desktop',width:1366,height:768,mobile:false},
    {name:'phone',width:390,height:844,mobile:true}
  ];
  for(const device of devices){
    try{await testDevice(device);}catch(e){results.push(device.name+': '+e.message);}
  }
  assert.deepEqual(results,[]);
}finally{await browser.close();}
