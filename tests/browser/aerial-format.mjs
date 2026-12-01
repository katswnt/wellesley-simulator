// Run with node tests/browser/aerial-format.mjs. Chromium's image-type emulation
// exercises native <picture> selection before the browser issues a request.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const files=new Map(await Promise.all(['aerial-photo.js','assets/campus-aerial.avif','assets/campus-aerial.webp'].map(async path=>
  ['/'+path,await readFile(new URL('../../dist/'+path,import.meta.url))])));
const requests=[];
let corrupt=[];
const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const file=files.get(path);
  if(!file){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Aerial selection</title>');return;}
  const ext=path.split('.').at(-1);
  res.setHeader('Content-Type',ext==='js'?'text/javascript':'image/'+ext);
  res.setHeader('Cache-Control','public, max-age=3600');
  if(ext!=='js')requests.push(ext);
  res.end(corrupt.includes(ext)?Buffer.alloc(file.length):file);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  for(const [title,disableAvif,broken,expected,loaded] of [
    ['Supported',false,[],['avif'],true],
    ['Unsupported',true,[],['webp'],true],
    ['Damaged AVIF',false,['avif'],['avif','webp'],true],
    ['Damaged fallback',true,['webp'],['webp'],false],
    ['Both damaged',false,['avif','webp'],['avif','webp'],false]
  ]){
    const context=await browser.newContext(),page=await context.newPage();
    try{
      if(disableAvif){
        const cdp=await context.newCDPSession(page);
        await cdp.send('Emulation.setDisabledImageTypes',{imageTypes:['avif']});
      }
      corrupt=broken;requests.length=0;
      await page.goto('http://127.0.0.1:'+server.address().port+'/');
      const result=await page.evaluate(async()=>{
        const {loadSurveyPhoto}=await import('/aerial-photo.js');
        const image=new Image();
        const done=new Promise((resolve,reject)=>{
          const timeout=setTimeout(()=>reject(Error('No terminal image event')),8000);
          const complete=ok=>{clearTimeout(timeout);resolve({ok,width:image.naturalWidth,url:image.currentSrc});};
          image.addEventListener('load',()=>complete(true));
          image.addEventListener('error',()=>{if(image.currentSrc.endsWith('.webp'))complete(false);});
        });
        loadSurveyPhoto(image);
        return done;
      });
      assert.equal(result.ok,loaded,title);
      assert.ok(result.url.endsWith('.'+expected.at(-1)),title);
      assert.equal(result.width,loaded?(expected.at(-1)==='avif'?2400:1440):0,title);
      if(loaded && !broken.length){
        // The public atlas selects the same URL and reuses the image cache.
        await page.setContent('<picture><source type="image/avif" srcset="/assets/campus-aerial.avif"><img src="/assets/campus-aerial.webp"></picture>');
        await page.locator('img').evaluate(async image=>{await image.decode();});
      }
      assert.deepEqual(requests,expected,title);
      console.log(title+' requested '+requests.join(', ')+' ('+requests.reduce((sum,ext)=>sum+files.get('/assets/campus-aerial.'+ext).length,0)+' bytes)');
    }finally{await context.close();}
  }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
