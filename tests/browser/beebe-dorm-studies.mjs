import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve,sep,extname,join} from 'node:path';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(import.meta.dirname,'../../dist'),base=process.argv[2]||'https://campus.test/';
const captures=process.env.BROWSER_SCREENSHOTS;
if(captures)await mkdir(captures,{recursive:true});
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const cases=[['beebe-double','string-light-double'],['beebe-pipes','pipe-bedroom'],['beebe-eaves','eaves-bedroom']];
async function inspect(phone){
  const device=phone?'phone':'desktop',context=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1000,height:720},isMobile:phone,hasTouch:phone});
  try{
    if(phone)await context.addInitScript(()=>{
      const native=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:native.call(this,type,...args);};
    });
    const page=await context.newPage(),errors=[];
    page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));
    if(!process.argv[2])await page.route('**/*',async route=>{
      const url=new URL(route.request().url()),file=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
      if(url.origin!==new URL(base).origin||!file.startsWith(root+sep))return route.abort();
      try{await route.fulfill({body:await readFile(file),contentType:types[extname(file)]??'application/octet-stream'});}
      catch{await route.fulfill({status:404,body:''});}
    });
    const picker=page.locator('#wellesley-indoor-select'),canvas=page.locator('#interiorViewport canvas[aria-label="Interior exploration view"]');
    const ready=id=>page.waitForFunction(value=>document.querySelector('#wellesley-indoor-select')?.value===value&&!document.querySelector('#roomLoad')?.textContent,id);
    const hall=()=>page.getByText('About this hall',{exact:true}).waitFor({timeout:35000});
    const capture=async name=>{if(captures)await page.screenshot({path:join(captures,device+'-'+name+'.png')});};
    for(const [key,id] of cases){
      await page.goto(new URL('?visit='+key,base).href,{waitUntil:'domcontentloaded'});await ready('beebe-hall-'+id);
      assert.equal(await canvas.evaluate(c=>c.getContext('webgl2')?'WebGL':'Canvas'),phone?'Canvas':'WebGL');
      assert.match(await page.locator('.room-note').textContent(),/Alum photographs/);await capture(key);
      const facts=page.locator('.room-facts');await facts.locator('summary').click();assert.match(await facts.innerText(),/illustrative/);await facts.locator('summary').click();
      if(phone){
        const cdp=await context.newCDPSession(page),box=await page.locator('.room-stick').boundingBox();
        const x=box.x+box.width/2,y=box.y+box.height/2;
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+35}]});
        try{await hall();}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
      }else{
        await canvas.focus();await page.keyboard.down('s');
        try{await hall();}finally{await page.keyboard.up('s');}
      }
      await picker.selectOption('beebe-hall-bedroom-and-hall');await ready('beebe-hall-bedroom-and-hall');
      await picker.selectOption('beebe-hall-'+id);await ready('beebe-hall-'+id);
      console.log(device,key,'entered, crossed its doorway, returned through picker');
    }
    await page.goto(new URL('?visit=beebe-double-prints',base).href,{waitUntil:'domcontentloaded'});
    await ready('beebe-hall-string-light-double');await capture('beebe-double-prints');
    await page.locator('#leaveBuilding').click();await page.waitForFunction(()=>document.body.dataset.screen==='play');
    assert.deepEqual(errors,[]);console.log(device,'alternate print-wall view and return to campus passed');
  }finally{await context.close();}
}
try{await inspect(false);await inspect(true);}finally{await browser.close();}
