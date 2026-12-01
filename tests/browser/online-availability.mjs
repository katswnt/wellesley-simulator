import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const [staticBase,workerBase]=process.argv.slice(2);
if(!staticBase||!workerBase) throw Error('Pass the static origin and a guest-only Worker origin.');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
async function play(page){
  await page.locator('#titlePlay').click();
  await page.waitForFunction(()=>document.body.dataset.screen==='play');
}
async function home(page){
  const gear=page.locator('#hudOptions');
  if(!await gear.evaluate(d=>d.open))await gear.locator('summary').click();
  await page.locator('#menuHome').click();
  await page.waitForFunction(()=>document.body.dataset.screen==='title');
}
try{
  const page=await browser.newPage({viewport:{width:760,height:540}});page.setDefaultTimeout(50000);
  const calls=[],sockets=[];
  page.on('request',req=>{if(new URL(req.url()).pathname.startsWith('/api/'))calls.push(new URL(req.url()).pathname);});
  page.on('websocket',ws=>sockets.push(ws.url()));
  await page.goto(staticBase);await page.locator('#titlePlay').waitFor();
  assert.equal(await page.locator('meta[name=mp]').count(),0);
  assert.ok(await page.locator('#titleAccount').isHidden());
  await play(page);assert.ok(await page.locator('#onlineBtn').isHidden());await home(page);
  assert.deepEqual(calls,[]);assert.deepEqual(sockets,[]);

  // Load the real marked game, preserving all normal title and viewport code.
  // Only the status response is changed to exercise proxy or service failures.
  await page.goto(workerBase);assert.equal(await page.locator('meta[name=mp]').count(),1);
  const panel=page.getByRole('dialog',{name:'Online campus',exact:true});
  const route='**/api/mp/status';let status='html';
  await page.route(route,r=>{
    if(status==='real')return r.continue();
    return r.fulfill({status:200,contentType:status==='html'?'text/html':'application/json',
      body:status==='html'?'<html>Service unavailable</html>':'{"ok":false}'});
  });
  await page.locator('#titleAccount').click();await page.getByText('Account service unavailable. Try again.').waitFor();
  assert.ok(await panel.isHidden());assert.deepEqual(calls,['/api/mp/status']);
  status='false';
  const failed=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/mp/status');
  await play(page);await (await failed).finished();assert.ok(await page.locator('#onlineBtn').isHidden());await home(page);
  assert.deepEqual(calls,['/api/mp/status','/api/mp/status']);
  status='real';
  await page.locator('#titleAccount').click();
  await panel.getByText('This campus is open to guests. Account sign-in is unavailable.').waitFor();
  await panel.getByRole('button',{name:'Close online panel'}).click();
  await play(page);
  const gear=page.locator('#hudOptions');
  if(!await gear.evaluate(d=>d.open))await gear.locator('summary').click();
  await page.locator('#onlineBtn').click();
  await panel.getByRole('button',{name:'Go online',exact:true}).waitFor();
  assert.equal(calls.filter(p=>p==='/api/mp/status').length,3);assert.deepEqual(sockets,[]);
  console.log('Static title/play made zero API requests. Worker title/play rejected HTML and false status, then recovered to opt-in guest play.');
}finally{await browser.close();}
