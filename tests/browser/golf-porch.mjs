import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve,sep,extname,join} from 'node:path';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(import.meta.dirname,'../../dist'),base=process.argv[2]||'https://campus.test/';
const captures=process.env.BROWSER_SCREENSHOTS,house='nehoiden-golf-house',porch=house+'-porch';
if(captures)await mkdir(captures,{recursive:true});
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
async function verify(phone){
  const name=phone?'phone':'desktop',context=await browser.newContext({viewport:phone?{width:390,height:844}:{width:960,height:640},isMobile:phone,hasTouch:phone});
  try{
    if(phone)await context.addInitScript(()=>{
      const native=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:native.call(this,type,...args);};
    });
    const page=await context.newPage(),errors=[];
    page.setDefaultTimeout(75000);page.on('pageerror',error=>errors.push(error.message));
    if(!process.argv[2])await page.route('**/*',async route=>{
      const url=new URL(route.request().url()),file=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
      if(url.origin!==new URL(base).origin||!file.startsWith(root+sep))return route.abort();
      try{await route.fulfill({body:await readFile(file),contentType:types[extname(file)]??'application/octet-stream'});}
      catch{await route.fulfill({status:404,body:''});}
    });
    const outdoors=page.locator('#nearbyDoor'),canvas=page.locator('#interiorViewport canvas[aria-label="Interior exploration view"]');
    const expectOutside=async()=>{
      await page.waitForFunction(()=>document.body.dataset.screen==='play');await outdoors.waitFor();assert.equal(await outdoors.textContent(),'Enter Nehoiden Golf House');
    };
    const expectPorch=async()=>{
      await canvas.waitFor();await page.waitForFunction(id=>document.querySelector('#wellesley-indoor-select')?.value===id&&!document.querySelector('#roomLoad')?.textContent,porch);
      assert.equal(await canvas.evaluate(c=>c.getContext('webgl2')?'WebGL':'Canvas'),phone?'Canvas':'WebGL');
    };
    await page.goto(new URL('?outside='+house,base).href,{waitUntil:'domcontentloaded'});await expectOutside();
    if(phone)await outdoors.tap();
    else{
      await page.locator('#viewport canvas').first().focus();await page.keyboard.down('w');
      try{await canvas.waitFor();}finally{await page.keyboard.up('w');}
    }
    await expectPorch();
    if(captures)await page.screenshot({path:join(captures,name+'-porch.png')});
    const about=page.locator('.room-facts');await about.locator('summary').click();
    assert.match(await about.innerText(),/enclosed interior layout and finishes remain unverified/);await about.locator('summary').click();
    if(phone){
      const touch=await context.newCDPSession(page),stick=await page.getByLabel('Indoor movement joystick').boundingBox();
      const x=stick.x+stick.width/2,y=stick.y+stick.height/2;
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-36}]});
      try{await expectOutside();}finally{await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    }else{
      await canvas.focus();await page.keyboard.down('w');
      try{await expectOutside();}finally{await page.keyboard.up('w');}
    }
    if(captures)await page.screenshot({path:join(captures,name+'-fairway-return.png')});
    await page.goto(new URL('?inside='+house+'&room='+porch,base).href,{waitUntil:'domcontentloaded'});await expectPorch();
    if(phone)await page.locator('#leaveBuilding').tap();else await page.locator('#leaveBuilding').click();
    await expectOutside();assert.deepEqual(errors,[]);
    console.log(name,'passed entrance, sheltered view, on-foot exit and direct-visit button return');
  }finally{await context.close();}
}
try{await verify(true);await verify(false);}finally{await browser.close();}
