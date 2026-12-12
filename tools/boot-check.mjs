// Headless boot check, run before every deploy: node tools/boot-check.mjs [site URL]
// Without a URL it serves build/ itself under the response headers in vercel.json.
// On a desktop, a touch phone, and the same phone with WebGL refused, it opens the first
// screen, then enters the campus through the public ?visit= link and takes a few steps.
// A script error, console error, failed request or request to another origin fails it.
// Then tools/phone-layout.mjs walks a touch phone through every screen and window at six phone
// sizes; PHONE_SHOTS=<folder>/ keeps a screenshot of each.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {extname,resolve,sep} from 'node:path';
import {checkPhoneLayout} from './phone-layout.mjs';

const root=resolve(import.meta.dirname,'..'),site=resolve(root,'build');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.xml':'application/xml','.txt':'text/plain; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.avif':'image/avif','.woff2':'font/woff2'};
async function serve(){
  const rules=JSON.parse(await readFile(resolve(root,'vercel.json'),'utf8')).headers||[];
  const headers=Object.fromEntries(rules.filter(r=>r.source==='/(.*)').flatMap(r=>r.headers.map(h=>[h.key,h.value])));
  await readFile(resolve(site,'index.html')).catch(()=>{throw new Error('build/index.html is missing. Run npm run build first.');});
  const server=createServer(async(request,response)=>{
    let path=decodeURIComponent(new URL(request.url,'http://localhost').pathname);
    if(path.endsWith('/'))path+='index.html';
    const file=resolve(site,'.'+path);
    try{
      if(!file.startsWith(site+sep))throw new Error('outside build/');
      const body=await readFile(file);
      response.writeHead(200,{...headers,'content-type':types[extname(file)]||'application/octet-stream'}).end(body);
    }catch{response.writeHead(404,headers).end('Not found');}
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  return server;
}

const runs=[
  {name:'desktop',viewport:{width:1366,height:768}},
  {name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true},
  {name:'phone without WebGL',viewport:{width:390,height:844},isMobile:true,hasTouch:true,webgl:false}
];
// Waits for the page to draw `count` frames. A frame in software rendering can take two seconds,
// so a page that draws none for a minute is stuck, and the check says so instead of waiting forever.
const deadline=(promise,seconds,what)=>{
  let timer;
  const late=new Promise((_,fail)=>{timer=setTimeout(()=>fail(new Error(what+' did not finish within '+seconds+' seconds.')),seconds*1000);});
  return Promise.race([promise,late]).finally(()=>clearTimeout(timer));
};
const frames=(page,count)=>deadline(page.evaluate(count=>new Promise(done=>{
  const tick=()=>--count<0?done():requestAnimationFrame(tick);tick();
}),count),60,'Drawing '+count+' frames');
// One device takes under a minute locally and two on CI; past this its page is closed and the run fails.
const deviceSeconds=360;

async function boot(browser,base,{name,webgl=true,...device}){
  const context=await browser.newContext({...device,deviceScaleFactor:1}),page=await context.newPage(),problems=[],origin=new URL(base).origin;
  const activate=locator=>device.hasTouch?locator.tap():locator.click();
  const openSettings=async()=>{
    await activate(page.locator('#hudOptions summary'));
    await activate(page.locator('#settings'));
  };
  const local=url=>new URL(url).origin===origin;
  await context.route(url=>!local(url.href)&&/^https?:$/.test(url.protocol),route=>{problems.push('requested another origin: '+route.request().url());return route.abort();});
  page.on('pageerror',e=>problems.push('script error: '+e.message));
  page.on('crash',()=>problems.push('the tab crashed'));
  page.on('console',m=>{if(m.type()==='error'||/shader error|context lost/i.test(m.text()))problems.push('console: '+m.text());});
  page.on('response',r=>{if(r.status()>=400&&local(r.url()))problems.push(r.status()+' '+new URL(r.url()).pathname);});
  page.on('requestfailed',r=>{
    const reason=r.failure()?.errorText||'failed';
    if(local(r.url())&&!/ERR_ABORTED/.test(reason))problems.push(reason+' '+new URL(r.url()).pathname);
  });
  if(!webgl)await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...rest){return /^(experimental-)?webgl/.test(kind)?null:original.call(this,kind,...rest);};
  });
  page.setDefaultTimeout(120000);
  // Closing the page rejects whatever is still waiting on it, so a stuck device ends the run.
  let overdue=false;
  const watchdog=setTimeout(()=>{overdue=true;context.close().catch(()=>{});},deviceSeconds*1000);
  try{
    await page.goto(base,{waitUntil:'load'});
    await page.waitForLoadState('networkidle');
    if(!await page.evaluate(()=>document.body.innerText.trim().length))problems.push('the first screen shows no text');
    await page.goto(new URL('?visit=galen-stone-tower&light=day',base).href,{waitUntil:'load'});
    await page.waitForFunction(()=>document.body.dataset.screen==='play');
    await frames(page,5);
    // Block before the first audio-unlocking gesture so a slow bell import cannot
    // race the test. Normal loading is exercised separately by the phone layout check.
    const scripts=url=>url.pathname.endsWith('.js');
    if(webgl)await page.route(scripts,route=>route.abort('failed'));
    await page.keyboard.down('w');await frames(page,3);await page.keyboard.up('w');
    if(webgl){
      try{
        await openSettings();
        await page.locator('#outfitPreview canvas').waitFor({state:'visible',timeout:15000});
        const hair=page.getByLabel(/^Hair style/);
        await hair.selectOption('bun',{timeout:5000});
        const hairSummary=page.locator('#preferences summary').filter({hasText:/^Hair colour$/});
        const auburn=page.getByRole('button',{name:'Hair colour: Auburn',exact:true});
        const custom=page.getByLabel('Your own hair colour',{exact:true});
        await activate(hairSummary);
        await activate(auburn);
        await activate(page.locator('#close'));
        await openSettings();
        if(await hair.inputValue()!=='bun'||!await page.getByText('Keyboard controls',{exact:true}).isVisible())
          throw new Error('Explorer settings failed to reopen with the saved hairstyle and movement controls.');
        await activate(hairSummary);
        if(await auburn.getAttribute('aria-pressed')!=='true'||await custom.inputValue()!=='#a5673a')
          throw new Error('The in-game hair palette lost the selected preset.');
        await custom.fill('#735386');
        if(await auburn.getAttribute('aria-pressed')!=='false'||await page.evaluate(()=>JSON.parse(localStorage.getItem('wellesley.explorer')).hair)!=='#735386')
          throw new Error('The custom hair colour did not replace the in-game preset.');
        await activate(page.locator('#close'));
        await activate(page.locator('#hudOptions summary'));
        await activate(page.locator('#carillonMenu'));
        const consolePanel=page.locator('#carillonConsole[open]');
        await consolePanel.waitFor({state:'visible',timeout:15000});
        if(await consolePanel.locator('button[data-bell]').count()!==32)throw new Error('Incomplete carillon after a build change.');
        await activate(consolePanel.locator('.carillon-close'));
      }finally{await page.unroute(scripts);}
    }
    // Chunks that load after arrival get three seconds to fail.
    await page.waitForTimeout(3000);
    const view=await page.evaluate(()=>{
      const area=c=>{const r=c.getBoundingClientRect();return r.width*r.height;};
      const canvas=[...document.querySelectorAll('canvas')].filter(c=>area(c)>1).sort((a,b)=>area(b)-area(a))[0];
      if(!canvas)return null;
      const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
      return {width:canvas.width,height:canvas.height,webgl:!!gl,error:gl?gl.getError():0};
    });
    if(!view||!view.width||!view.height)problems.push('no campus view is drawn');
    else if(view.webgl!==webgl)problems.push(webgl?'the campus is not drawn with WebGL':'the campus still asked for WebGL');
    else if(view.error)problems.push('WebGL error '+view.error);
    if(name==='desktop'){
      const graphics=page.getByLabel(/^Graphics/);
      await openSettings();
      if(await graphics.inputValue({timeout:5000})!=='auto')throw new Error('Graphics did not default to Automatic.');
      // Graphics is the last row of the explorer window, below the fold on a laptop screen.
      await graphics.scrollIntoViewIfNeeded({timeout:15000});
      await graphics.selectOption('high',{timeout:15000});
      await page.reload();
      await page.waitForFunction(()=>document.body.dataset.screen==='play');
      await openSettings();
      if(await graphics.inputValue({timeout:5000})!=='high')throw new Error('Graphics did not keep the High setting after reload.');
    }
    console.log(name+': '+(problems.length?'FAILED':'entered the campus')+' '+JSON.stringify(view));
  }catch(error){
    problems.push(overdue?'did not finish within '+deviceSeconds+' seconds; the page is stuck or far too slow':error.message.split('\n')[0]);
    console.log(name+': FAILED');
  }finally{clearTimeout(watchdog);await context.close();}
  return problems.map(problem=>name+': '+problem);
}

const server=process.argv[2]?null:await serve();
const base=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const problems=[];
try{
  for(const run of runs)problems.push(...await boot(browser,base,run));
  const layout=await checkPhoneLayout(browser,base,{shots:process.env.PHONE_SHOTS||null});
  console.log('phone layout: '+(layout.length?'FAILED':'no overlaps, sideways scrolling, small targets or hidden controls'));
  problems.push(...layout);
}finally{await browser.close();server?.close();}
if(problems.length){
  console.error('Boot check failed at '+base+'\n'+[...new Set(problems)].map(p=>'  '+p).join('\n'));
  process.exit(1);
}
console.log('Boot check passed at '+base+': '+runs.length+' devices, no script errors, console errors or failed requests, and a clean phone layout.');
