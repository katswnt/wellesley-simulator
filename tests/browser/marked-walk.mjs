// Without a URL this serves the checked-out modules through Playwright's local
// request handler; supply a base URL to exercise a built or deployed copy.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {join,extname,resolve,sep} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'https://campus.test/';
const root=resolve(import.meta.dirname,'../../dist');
const captures=process.env.BROWSER_SCREENSHOTS;
if(captures)await mkdir(captures,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp',
  '.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json'};
try{
  for(const mobile of [true,false]){
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:960,height:640},hasTouch:mobile});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    if(!process.argv[2])await page.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==new URL(base).origin)return route.abort();
      const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
      if(!path.startsWith(root+sep))return route.abort();
      try{await route.fulfill({body:await readFile(path),contentType:types[extname(path)]||'application/octet-stream'});}
      catch{await route.fulfill({status:404});}
    });
    if(!mobile)await page.addInitScript(()=>{
      // Give software GPU screenshots a gap between frames while retaining
      // the production game, lighting, controller and camera.
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=callback=>raf(t=>{
        if(callback.name==='paint')setTimeout(()=>callback(performance.now()),180);
        else callback(t);
      });
    });
    if(mobile)await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind.includes('webgl')?null:original.call(this,kind,...args);
      };
    });
    await page.goto(new URL('?visit=davis-to-lulu&light=day',base).href);
    const hud=page.locator('.walk-directions'),mini=page.getByRole('button',{name:'Open campus map',exact:true});
    await hud.waitFor({state:'visible',timeout:60000});
    assert.match(await hud.textContent(),/Descend the steps/);
    await page.keyboard.down('KeyW');await page.waitForTimeout(750);await page.keyboard.up('KeyW');
    assert.ok(await hud.isVisible());
    if(captures)await page.screenshot({timeout:60000,path:join(captures,mobile?'walk-phone.png':'walk-desktop.png')});
    const diagram=page.locator('dialog.full-campus-map');
    await mini.click();await diagram.waitFor({state:'visible'});
    await diagram.getByRole('button',{name:'Fit marked walk'}).click();
    if(captures)await page.screenshot({timeout:60000,path:join(captures,mobile?'map-phone.png':'map-desktop.png')});
    await diagram.getByRole('button',{name:'End walk',exact:true}).click();
    assert.equal(await hud.isVisible(),false);
    const start=diagram.getByRole('link',{name:'Walk from Davis courtyard to Lulu'});
    assert.equal(await start.getAttribute('href'),'?visit=davis-to-lulu');
    await start.click();
    await hud.waitFor({state:'visible'});
    assert.equal(await diagram.isVisible(),false);
    await hud.getByRole('button',{name:'End marked walk'}).click();assert.equal(await hud.isVisible(),false);
    await mini.click();assert.ok(await diagram.getByRole('link',{name:'Walk from Davis courtyard to Lulu'}).isVisible());
    await diagram.getByRole('button',{name:'Close campus map'}).click();
    assert.equal(await page.locator('#play').isVisible(),true);
    assert.deepEqual(errors,[]);
    console.log('Marked walk passed on '+(mobile?'phone Canvas':'desktop WebGL')+' with zero page errors');
    await page.close();
  }
}finally{await browser.close();}
