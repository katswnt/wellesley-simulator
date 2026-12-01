import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:8787/';
const output=process.env.BROWSER_SCREENSHOTS;
const id='nehoiden-house',roomId=id+'-model-room';
const url=params=>new URL('?'+new URLSearchParams(params),base).href;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
if(output)await mkdir(output,{recursive:true});

async function run(phone){
  const device=phone?'phone':'desktop';
  const context=await browser.newContext({viewport:phone?{width:390,height:844}:{width:960,height:640},hasTouch:phone,isMobile:phone});
  try{
    if(phone)await context.addInitScript(()=>{
      const getContext=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind.includes('webgl')?null:getContext.call(this,kind,...args);
      };
    });
    const page=await context.newPage();page.setDefaultTimeout(55000);
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    const door=page.locator('#nearbyDoor'),canvas=page.locator('#interiorViewport canvas[aria-label="Interior exploration view"]');
    const expectDoor=async()=>{
      await door.waitFor();assert.equal(await door.textContent(),'Enter Nehoiden House');
    };
    const expectRoom=async()=>{
      await canvas.waitFor();
      await page.waitForFunction(id=>document.querySelector('#wellesley-indoor-select')?.value===id && document.querySelector('#roomLoad')?.textContent==='',roomId);
      const renderer=await canvas.evaluate(c=>c.getContext('webgl2')?'webgl':c.getContext('2d')?'canvas':null);
      assert.equal(renderer,phone?'canvas':'webgl');
    };
    await page.goto(url({outside:id}),{waitUntil:'domcontentloaded'});
    await expectDoor();
    if(output)await page.screenshot({path:join(output,device+'-exterior.png')});
    if(phone)await door.tap();
    else{
      await page.locator('#viewport').focus();await page.keyboard.down('w');
      try{await canvas.waitFor();}finally{await page.keyboard.up('w');}
    }
    await expectRoom();
    if(output)await page.screenshot({path:join(output,device+'-exhibit.png')});
    await page.locator('#leaveBuilding').click();await expectDoor();
    await page.goto(url({inside:id}),{waitUntil:'domcontentloaded'});await expectRoom();
    await page.goto(url({building:id,room:roomId}),{waitUntil:'domcontentloaded'});
    await page.waitForFunction(id=>document.querySelector('#roomPick')?.value===id,roomId);
    assert.equal(await page.locator('#roomBuilding').inputValue(),id);
    assert.deepEqual(errors,[]);console.log(device+' passed exterior arrival, entrance, exhibit, exit and both deep links');
  }finally{await context.close();}
}
try{await run(false);await run(true);}finally{await browser.close();}
