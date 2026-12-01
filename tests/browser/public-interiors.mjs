import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base=process.argv[2] || 'http://127.0.0.1:8787/';
const output=process.env.BROWSER_SCREENSHOTS;
const rooms=[
  {building:'campus-center',id:'campus-center-tishman-commons',source:/wellesley.edu\/events\/community-craft-fair/},
  {building:'campus-center',id:'campus-center-main-stair',source:/Architectural-Record|archdaily.com/i},
  {building:'cazenove-hall',id:'cazenove-hall-drawing-room',source:/flickr.com\/photos/},
  {building:'pomeroy-hall',id:'pomeroy-hall-living-room',source:/faainc.com/},
  {building:'jewett-arts-center',id:'jewett-arts-center-art-gallery',source:/jewett|exhibition/i},
  {building:'davis-museum',id:'davis-museum-upper-gallery',source:/davis|moneo/i},
  {building:'whitin-observatory',id:'whitin-observatory-fitz-clark-dome',source:/whitin|fitzclark|observatory/i},
  {building:'whitin-observatory',id:'whitin-observatory-alvan-clark-dome',source:/whitin|alvanclark|observatory/i}
];
const viewport='#interiorViewport canvas[aria-label="Interior exploration view"]';
const picker='#wellesley-indoor-select';

async function paintedSample(page,canvas) {
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const box=await canvas.boundingBox();
  assert.ok(box?.width>250 && box.height>240,'room fills a usable viewport');
  const clip={
    x:Math.floor(box.x+box.width*.20),y:Math.floor(box.y+box.height*.36),
    width:Math.floor(box.width*.60),height:Math.floor(box.height*.44)
  };
  const data=(await page.screenshot({clip})).toString('base64');
  return page.evaluate(async raw=>{
    const img=new Image();
    img.src='data:image/png;base64,'+raw;
    await img.decode();
    const sample=document.createElement('canvas');
    sample.width=48;sample.height=32;
    const ctx=sample.getContext('2d');
    ctx.drawImage(img,0,0,48,32);
    const pixels=ctx.getImageData(0,0,48,32).data;
    const colors=[];
    for(let i=0;i<pixels.length;i+=4)colors.push((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));
    return colors;
  },data);
}

async function inspectRoom(page,mobile,name,room){
  const deep=new URL(base);
  deep.searchParams.set('building',room.building);
  deep.searchParams.set('room',room.id);
  await page.goto(deep.href,{waitUntil:'domcontentloaded'});
  await page.locator('#buildingDirectory').waitFor();
  await page.waitForFunction(id=>document.querySelector('#roomPick')?.value===id,room.id);
  assert.equal(await page.locator('#roomBuilding').inputValue(),room.building);
  const selectedName=await page.locator('#roomPick option:checked').textContent();
  await page.locator('#visitRoom').click();
  const canvas=page.locator(viewport);
  await page.waitForFunction(id=>{
    const status=document.querySelector('#roomLoad')?.textContent;
    return status?.includes('could not load') || (status==='' && document.querySelector('#wellesley-indoor-select')?.value===id);
  },room.id);
  assert.equal(await page.locator('#roomLoad').textContent(),'',room.id+' loaded');
  await canvas.waitFor();
  assert.ok(selectedName.includes(await page.locator(picker+' option:checked').textContent()));
  assert.equal(await canvas.evaluate(c=>c.getContext('webgl2')?'webgl':c.getContext('2d')?'canvas':null),mobile?'canvas':'webgl');
  const facts=page.locator('.room-facts');
  await facts.locator('summary').click();
  const links=await facts.locator('a').evaluateAll(as=>as.map(a=>a.href));
  assert.ok(links.some(url=>url.startsWith('https://') && room.source.test(url)),room.id+' lists a relevant public source');
  await facts.locator('summary').click();

  const before=await paintedSample(page,canvas);
  assert.ok(new Set(before).size>=8,room.id+' visible geometry');
  if(output)await page.screenshot({path:join(output,name+'-'+room.id+'.png')});

  const box=await canvas.boundingBox();
  const start={x:box.x+box.width*.53,y:box.y+box.height*.60};
  const end={x:start.x+box.width*.15,y:start.y+20};
  if(mobile) {
    const input=await page.context().newCDPSession(page);
    try {
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});
      await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[end]});
      await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } finally {await input.detach();}
  } else {
    await page.mouse.move(start.x,start.y);
    await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:3});await page.mouse.up();
  }
  const after=await paintedSample(page,canvas);
  const changed=before.filter((color,i)=>color!==after[i]).length;
  assert.ok(changed>before.length*.05,room.id+' responds to camera drag');
  if(room.id==='campus-center-main-stair'){
    for(const id of ['campus-center-210','campus-center-413','campus-center-tishman-commons']){
      await page.locator(picker).selectOption(id);assert.equal(await page.locator(picker).inputValue(),id);
      const changedRoom=await paintedSample(page,canvas);
      assert.ok(before.filter((s,i)=>s!==changedRoom[i]).length>before.length*.20,id+' remains a distinct room in the Wang Center');
    }
    await page.locator('#leaveBuilding').click();await page.locator('#nearbyDoor').waitFor();
    assert.match(await page.locator('#nearbyDoor').textContent(),/Wang|Campus Center/);
  }
  if(room.id.endsWith('alvan-clark-dome')){
    const other='whitin-observatory-fitz-clark-dome';
    await page.locator(picker).selectOption(other);
    assert.equal(await page.locator(picker).inputValue(),other);
    const otherDome=await paintedSample(page,canvas);
    assert.ok(before.filter((color,i)=>color!==otherDome[i]).length>before.length*.10,
      'The two refractors and dome rooms have distinct views from their entrances');
    await page.locator('#leaveBuilding').click();
    await page.locator('#nearbyDoor').waitFor();
    assert.match(await page.locator('#nearbyDoor').textContent(),/Whitin/);
    assert.equal(await canvas.count(),0,'exiting disposes the dome session');
  }
  console.log(name,room.id,new Set(before).size+' shades',Math.round(changed/before.length*100)+'% changed by camera drag');
}

if(output)await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || undefined,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
});
try {
  for(const mobile of [false,true]){
    const name=mobile?'phone':'desktop';
    const context=await browser.newContext(mobile?
      {viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true}:
      {viewport:{width:1100,height:720},deviceScaleFactor:1});
    if(mobile)await context.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind.includes('webgl')?null:original.call(this,kind,...args);
      };
    });
    const page=await context.newPage(),errors=[];
    page.setDefaultTimeout(30000);
    page.on('pageerror',e=>errors.push(e.message));
    try {
      for(const room of rooms)await inspectRoom(page,mobile,name,room);
      assert.deepEqual(errors,[]);
    } catch(error){
      if(output)await page.screenshot({path:join(output,name+'-failure.png')});
      console.error(name,errors);
      throw error;
    } finally {await context.close();}
  }
} finally {await browser.close();}
