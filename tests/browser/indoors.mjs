import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.argv[2] || 'http://127.0.0.1:8787/';
const output = process.env.BROWSER_SCREENSHOTS;
if (output) await mkdir(output,{recursive:true});
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || undefined,
  // The first exit builds the entire outdoor campus. As in frame-times,
  // let Chromium use Metal on macOS instead of rasterizing it on the CPU.
  args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:
    ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
});
const indoors = '#interiorViewport canvas[aria-label="Interior exploration view"]';
const picker = '#wellesley-indoor-select';

async function capture(page,name) {
  if (output) await page.screenshot({path:join(output,name+'.png')});
}
async function verifyRoomPixels(page) {
  const canvas = page.locator(indoors);
  const size = await canvas.boundingBox();
  const clip = {
    x:Math.floor(size.x+size.width*.19), y:Math.floor(size.y+size.height*.36),
    width:Math.floor(size.width*.62), height:Math.floor(size.height*.47)
  };
  const image = (await page.screenshot({clip})).toString('base64');
  const palette = await page.evaluate(async encoded=>{
    const img = new Image();
    img.src = 'data:image/png;base64,'+encoded;
    await img.decode();
    const sample = document.createElement('canvas');
    sample.width=100;sample.height=65;
    const ctx = sample.getContext('2d');
    ctx.drawImage(img,0,0,sample.width,sample.height);
    const bytes = ctx.getImageData(0,0,sample.width,sample.height).data;
    const colors = new Set();
    for (let i=0;i<bytes.length;i+=4) colors.add((bytes[i]>>4)*256+(bytes[i+1]>>4)*16+(bytes[i+2]>>4));
    return colors.size;
  },image);
  assert.ok(palette>=12,'Rendered walls, floor and furnishings, measured '+palette+' shades');
}
async function openRoom(page,roomId) {
  await page.locator('#visitRoom').click();
  await page.locator('body[data-screen="interior"] '+indoors).waitFor();
  await page.waitForFunction(id=>document.querySelector('#wellesley-indoor-select')?.value===id,roomId);
  await page.waitForFunction(()=>document.querySelector('#roomLoad')?.textContent==='');
}
async function checkTouchTarget(locator) {
  const visible = await locator.evaluate(el=>{
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    const hit=document.elementFromPoint(x,y);
    return r.width>=40 && r.height>=40 && el.contains(hit);
  });
  assert.ok(visible, 'Touchable '+await locator.getAttribute('id'));
}
async function throughHall(page,mobile,destination) {
  const expectRoom=()=>page.waitForFunction(id=>document.querySelector('#wellesley-indoor-select').value===id,destination,{timeout:35000});
  if (mobile) {
    const stick=page.locator('.room-stick');
    await checkTouchTarget(stick);
    const box=await stick.boundingBox();
    const cdp=await page.context().newCDPSession(page);
    const point={x:box.x+box.width/2,y:box.y+box.height*.87,id:1};
    try {
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await expectRoom();
    } finally {
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
    }
  } else {
    await page.locator(indoors).focus();
    await page.keyboard.down('s');
    try {await expectRoom();} finally {await page.keyboard.up('s');}
  }
}
async function run(name,mobile) {
  const context=await browser.newContext(mobile?{viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true}:{viewport:{width:1024,height:690},deviceScaleFactor:1});
  if (mobile) await context.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return kind.includes('webgl')?null:original.call(this,kind,...args);
    };
  });
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(25000);
  try {
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.locator('#titleBuildings').click();
    const directory=page.locator('#buildingDirectory');
    await directory.waitFor();
    await page.locator('#roomBuilding option').first().waitFor({state:'attached'});
    assert.ok(await page.locator('#roomBuilding option').count()>=30);
    await page.locator('#roomSearch').fill('unlisted-XYZ');
    assert.ok(await page.locator('#visitDoor').isDisabled());
    assert.ok(await page.locator('#visitRoom').isDisabled());
    await page.locator('#roomSearch').fill('founders 102');
    assert.equal(await page.locator('#roomBuilding').inputValue(),'founders-hall');
    assert.match(await page.locator('#roomPick option:checked').textContent(),/102/);
    await capture(page,name+'-classroom-directory');
    const academic=await page.locator('#roomPick').inputValue();
    const deep=new URL(base);deep.searchParams.set('building','founders-hall');deep.searchParams.set('room',academic);
    await page.goto(deep.href,{waitUntil:'domcontentloaded'});
    await directory.waitFor();
    await page.waitForFunction(id=>document.querySelector('#roomPick')?.value===id,academic);
    assert.equal(await page.locator('#roomBuilding').inputValue(),'founders-hall');
    await openRoom(page,academic);
    const indoorSelect=page.locator(picker);
    const roomOptions=await indoorSelect.locator('option').evaluateAll(opts=>opts.map(o=>o.value));
    assert.ok(roomOptions.length>4,'Multiple pages of classroom interiors');
    await indoorSelect.selectOption(roomOptions.at(-1));
    assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Interior exploration view');
    // Rooms face each other in pairs. Start at the classroom doorway we
    // searched for. The first entry can be El Table, whose camera faces
    // diagonally across the café, away from the center of its doorway.
    const index=roomOptions.indexOf(academic);
    assert.ok(index>=0,'Founders 102 is in the room picker');
    const opposite=roomOptions[index%2===0?index+1:index-1];
    assert.ok(opposite,'Founders 102 has a room across the hall');
    await indoorSelect.selectOption(academic);
    const renderer=await page.locator(indoors).evaluate(c=>c.getContext('webgl2')?'webgl':c.getContext('2d')?'canvas':null);
    assert.equal(renderer,mobile?'canvas':'webgl');
    await verifyRoomPixels(page);await capture(page,name+'-academic');
    await throughHall(page,mobile,opposite);
    assert.equal(await indoorSelect.inputValue(),opposite,'Walked out of Founders 102 and into its neighbor');
    await page.locator('#leaveBuilding').click();
    const nearby=page.locator('#nearbyDoor');
    await nearby.waitFor();
    assert.match(await nearby.textContent(),/Founders Hall/);
    assert.equal(await page.locator('.room-world').count(),0,'Indoor canvas and controls disposed on exit');
    await nearby.click();await page.locator(indoors).waitFor();
    await page.locator('#leaveBuilding').click();
    await nearby.waitFor();
    await page.locator('#hudOptions summary').click();await page.locator('#browseBuildings').click();
    await directory.waitFor();await page.locator('#roomBuilding').selectOption('french-house');
    await page.locator('#visitDoor').click();
    await page.waitForFunction(()=>document.querySelector('#nearbyDoor')?.textContent.includes('French House')&&!document.querySelector('#nearbyDoor').hidden);
    await nearby.click();await page.locator(indoors).waitFor();
    await page.waitForFunction(()=>document.querySelector('#roomLoad')?.textContent==='');
    const bedroom=await indoorSelect.locator('option').evaluateAll(opts=>opts.find(o=>/single/i.test(o.textContent))?.value);
    assert.ok(bedroom,'French House single room');
    await indoorSelect.selectOption(bedroom);await verifyRoomPixels(page);
    await capture(page,name+'-residence');
    await page.locator('#leaveBuilding').click();await nearby.waitFor();
    const menu=page.locator('#hudOptions');
    if (!(await menu.evaluate(n=>n.open))) await menu.locator('summary').click();
    await page.locator('#browseBuildings').click();await directory.waitFor();
    await page.locator('#roomBuilding').selectOption('global-flora');
    await page.locator('#roomPick').selectOption('global-flora-wet');
    await openRoom(page,'global-flora-wet');
    assert.equal(await indoorSelect.locator('option').count(),3);
    await verifyRoomPixels(page);await capture(page,name+'-conservatory');
    for(const biome of ['global-flora-dry','global-flora-camellia']){
      await indoorSelect.selectOption(biome);
      await page.locator('.room-facts summary').click();
      assert.match(await page.locator('.room-facts').innerText(),/published planting map|published|2021/i);
      await page.locator('.room-facts summary').click();
    }
    if(!mobile){
      await page.locator(indoors).evaluate(canvas=>{
        const gl=canvas.getContext('webgl2');
        const extension=gl?.getExtension('WEBGL_lose_context');
        if(!extension)throw Error('WebGL context loss extension missing');
        extension.loseContext();
      });
      const software=page.locator('#interiorViewport canvas[aria-hidden="true"]');
      await software.waitFor();
      // Hit-test the normally input-transparent software surface to detect whether
      // its paint layer covers the room selector after an unexpected context loss.
      const pickerOnTop=await software.evaluate(layer=>{
        const select=document.querySelector('#wellesley-indoor-select');
        const box=select.getBoundingClientRect(),original=layer.style.pointerEvents;
        layer.style.pointerEvents='auto';
        try {return select.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));}
        finally {layer.style.pointerEvents=original;}
      });
      assert.ok(pickerOnTop,'Room selector paints above the recovered renderer');
      await indoorSelect.selectOption('global-flora-dry');
      await verifyRoomPixels(page);
      await capture(page,name+'-context-recovery');
    }
    await page.locator('#leaveBuilding').click();
    // The signed arbor is the exterior-only Visitor Center entrance.
    // It must not offer a walk-in door to the conservatory biomes.
    await page.waitForFunction(()=>document.body.dataset.screen==='play'&&
      document.querySelector('#currentPlace')?.textContent==='Botanic Gardens Visitor Center');
    assert.ok(await nearby.isHidden(),'No interior threshold at the Visitor Center arbor');
    assert.equal(await page.locator('.room-world').count(),0);
    assert.ok(await directory.isHidden());
    assert.deepEqual(errors,[]);
    console.log(name+': directory, deep link, physical room transition, academic/residence/conservatory rendering, exterior arrival and re-entry passed');
  } catch(e) {
    await capture(page,name+'-failure').catch(err=>console.warn('Could not capture failed screen',err.message));
    console.error(name,await page.locator('#roomLoad').textContent(),errors);
    throw e;
  } finally {await context.close();}
}
try {
  await run('indoor-desktop',false);
  await run('indoor-phone',true);
} finally {await browser.close();}
