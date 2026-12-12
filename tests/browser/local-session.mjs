// Run on local files only. Nothing leaves the browser, including visitor data.
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(import.meta.dirname,'../../dist');
export const base='http://127.0.0.1';
const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp',
  '.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json'};
export const launch=()=>chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});

export async function localSession(browser,canvas,{mobile=true}={}){
  const errors=[];
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1080,height:740},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(url.origin!==base||route.request().method()!=='GET'||!path.startsWith(root+sep))return route.abort();
    let body;
    try{body=await readFile(path);}catch{return route.fulfill({status:404});}
    // A test-only view of the real session to check endpoints and advance through the race.
    if(url.pathname==='/app.js')body=body.toString()+'\nwindow.session=()=>({game,navigation,minimap,hoop,world,life});';
    await route.fulfill({body,contentType:types[extname(path)]||'application/octet-stream'});
  });
  await page.addInitScript(canvas=>{
    if(canvas){
      const context=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind.includes('webgl')?null:context.call(this,kind,...args);
      };
    }else{
      // Retain the real renderer's world, controller and HUD. Skip expensive software GPU draws.
      for(const gl of [window.WebGLRenderingContext,window.WebGL2RenderingContext].filter(Boolean))
        for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'])
          if(gl.prototype[name])gl.prototype[name]=function(){};
    }
  },canvas);
  return {page,errors};
}
