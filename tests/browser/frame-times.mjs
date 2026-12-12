// Measures real browser frame intervals including the game loop and HUD.
// Run on a local build, with no other benchmarks or tests running. See README.md.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=new URL(process.argv[2]||'http://127.0.0.1:8787/');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(base.hostname),'Use a local preview.');
const args=process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:[];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args});
const results=[];
try{
  for(const [name,width,height,quality] of [['desktop',1024,720,'high'],['phone',390,844,'auto']]){
    const phone=name==='phone';
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,
      isMobile:phone,hasTouch:phone,reducedMotion:'no-preference'});
    try{
      const page=await context.newPage(),errors=[];
      page.setDefaultTimeout(90000);
      page.on('pageerror',e=>errors.push(e.message));
      await context.route(url=>url.origin!==base.origin&&/^https?:$/.test(url.protocol),r=>r.abort());
      await page.addInitScript(q=>localStorage.setItem('wellesley.graphicsQuality',q),quality);
      await page.goto(new URL('?visit=galen-stone-tower&light=day&season=summer',base).href);
      await page.waitForSelector('body[data-screen=play] #viewport canvas');
      await page.waitForLoadState('networkidle');
      const renderer=await page.evaluate(()=>{
        const gl=document.querySelector('#viewport canvas').getContext('webgl2');
        if(!gl)throw new Error('No WebGL 2 context');
        const debug=gl.getExtension('WEBGL_debug_renderer_info');
        return gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL||gl.RENDERER);
      });
      if(/swiftshader|llvmpipe|software/i.test(renderer))throw new Error('A GPU is required for comparable frame timings. Found '+renderer);
      for(const activity of ['still','turn']){
        if(activity==='turn')await page.keyboard.down('e');
        const {deltas,start,end}=await page.evaluate(async()=>{
          const canvas=document.querySelector('#viewport canvas'),size=()=>[canvas.width,canvas.height];
          const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
          for(let i=0;i<60;i++)await frame();
          const deltas=[],start=size();
          let last=await frame();
          for(let i=0;i<240;i++){
            const now=await frame();
            deltas.push(now-last);
            last=now;
          }
          if(!canvas.isConnected||canvas.getContext('webgl2').isContextLost()||document.body.dataset.screen!=='play')
            throw new Error('Gameplay or rendering stopped during the sample');
          return {deltas,start,end:size()};
        });
        if(activity==='turn')await page.keyboard.up('e');
        const intervals=deltas.slice().sort((a,b)=>a-b);
        assert.ok(intervals[0]>0&&start[0]>0&&start[1]>0);
        const pct=p=>+intervals[Math.ceil(p*intervals.length)-1].toFixed(2);
        const fps=+(1000*deltas.length/deltas.reduce((a,b)=>a+b)).toFixed(1);
        results.push({name,width,height,quality,activity,renderer,start,end,frames:deltas.length,
          fps,medianMs:pct(.5),p95Ms:pct(.95),maxMs:pct(1),over50ms:intervals.filter(n=>n>50).length});
      }
      assert.deepEqual(errors,[]);
    }finally{await context.close();}
  }
  console.log(JSON.stringify({chromium:browser.version(),results},null,2));
}finally{await browser.close();}
