import assert from 'node:assert/strict';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base=process.argv[2] || 'http://127.0.0.1:8787/';
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || undefined,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
});
try {
  const page=await browser.newPage({viewport:{width:920,height:640},deviceScaleFactor:1});
  const sockets=[],errors=[];
  page.on('websocket',socket=>{
    if(new URL(socket.url()).pathname!=='/api/mp/ws')return;
    sockets.push(socket);
    socket.on('framereceived',({payload})=>{
      if(typeof payload!=='string' || !payload.startsWith('{'))return;
      const message=JSON.parse(payload);
      if(['err','full','welcome'].includes(message.t))
        console.log('Room',new URL(socket.url()).searchParams.get('room'),message.t,message.code||'');
    });
  });
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(30000);
  await page.goto(base,{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('meta[name="mp"]').count(),1,'Use the Worker variant for this test');
  await page.locator('#titleAccount').click();
  const panel=page.getByRole('dialog',{name:'Online campus',exact:true});
  await panel.waitFor();
  await panel.getByRole('heading',{name:'Account',exact:true}).waitFor();
  assert.equal(sockets.length,0,'showing account settings preserves guest privacy');
  await panel.getByRole('button',{name:'Close online panel'}).click();
  await page.locator('#titlePlay').click();
  await page.waitForFunction(()=>document.body.dataset.screen==='play');
  const menu=page.locator('#hudOptions');
  await menu.locator('summary').click();
  await page.locator('#onlineBtn').click();
  assert.equal(sockets.length,0,'entering the game keeps multiplayer opt-in');
  const joined=page.waitForEvent('websocket',{predicate:socket=>new URL(socket.url()).pathname==='/api/mp/ws'});
  await panel.getByRole('button',{name:'Go online',exact:true}).click();
  const first=await joined;
  await panel.getByRole('button',{name:'Campus chat',exact:true}).waitFor();
  await panel.getByRole('button',{name:'Close online panel'}).click();
  if(await menu.getAttribute('open')===null)await menu.locator('summary').click();
  const closed=first.waitForEvent('close');
  await page.locator('#menuHome').click();
  await closed;
  assert.ok(await page.locator('#titlePlay').isVisible());
  assert.ok(sockets.every(socket=>socket.isClosed()),'no live sockets on return to title');
  const rejoined=page.waitForEvent('websocket',{predicate:socket=>new URL(socket.url()).pathname==='/api/mp/ws'});
  await page.locator('#titlePlay').click();
  await rejoined;
  if(await menu.getAttribute('open')===null)await menu.locator('summary').click();
  await page.locator('#onlineBtn').click();
  await panel.getByRole('button',{name:'Campus chat',exact:true}).waitFor();
  assert.equal(sockets.filter(socket=>!socket.isClosed()).length,1,'one live room after re-entry');
  assert.deepEqual(errors,[]);
  console.log('Worker browser passed title account, guest privacy, opt-in multiplayer, title disconnect and play reconnect.');
} finally {await browser.close();}
