import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';

const asModule=source=>'data:text/javascript,'+encodeURIComponent(source);
const baseClass=asModule('export class DurableObject {}');
register(asModule(`export async function resolve(id,context,next) {
  return id==='cloudflare:workers'?{url:${JSON.stringify(baseClass)},shortCircuit:true}:next(id,context);
}`));
const {default:worker}=await import('../worker/index.js');
const api=path=>new Request('https://campus.test'+path);
const entry='<html><head></head><body></body></html>';
const assets={fetch:()=>new Response(entry,{headers:{'content-type':'text/html'}})};
const ns={get(){throw Error('readiness must not open objects')},idFromName(){throw Error('unnecessary namespace call')}};

test('status requires both namespace interfaces and leaves incomplete Worker pages static',async()=>{
  for(const broken of [undefined,{}, {idFromName(){}},{get(){}},{idFromName:true,get:true}]){
    for(const field of ['ROOMS','CAMPUS']){
      const env={ASSETS:assets,ROOMS:ns,CAMPUS:ns,[field]:broken};
      const status=await worker.fetch(api('/api/mp/status'),env,{});
      assert.equal(status.status,503);assert.deepEqual(await status.json(),{ok:false});
      for(const path of ['/','/index.html'])assert.equal(await (await worker.fetch(api(path),env,{})).text(),entry);
    }
  }
  const env={ASSETS:assets,ROOMS:ns,CAMPUS:ns};
  const ready=await worker.fetch(api('/api/mp/status'),env,{});
  assert.equal(ready.status,200);assert.deepEqual(await ready.json(),{ok:true});
  const me=await worker.fetch(api('/api/me'),env,{});
  assert.deepEqual(await me.json(),{user:null,auth:false,google:false});
});

test('title and play share a strict, retryable readiness probe; static pages do not fetch',async()=>{
  const {openTitleAccount,startOnline}=await import('../dist/online/index.js');
  const oldFetch=globalThis.fetch,oldDoc=globalThis.document;
  let marked=false,fetches=0,result;
  globalThis.document={querySelector:()=>marked,body:{dataset:{screen:'title'}}};
  globalThis.fetch=async(path,init)=>{
    assert.equal(path,'/api/mp/status');assert.equal(init.cache,'no-store');
    fetches++;return result();
  };
  try{
    assert.deepEqual(await Promise.all([openTitleAccount(),startOnline({})]),[false,null]);assert.equal(fetches,0);
    marked=true;
    const responses=[
      ()=>Response.json({ok:false}),()=>Response.json({ok:'true'}),()=>Response.json(null),
      ()=>Response.json({}),()=>Response.json({ok:true},{status:503}),
      ()=>new Response('{"ok":true}',{headers:{'content-type':'text/html'}}),
      ()=>new Response('{"ok":true}'),
      ()=>new Response('{"ok":true}',{headers:{'content-type':'application/jsonp'}}),
      ()=>new Response('<html>',{headers:{'content-type':'application/json'}}),()=>{throw Error('offline')},
    ];
    for(const [i,response] of responses.entries()){
      result=response;
      assert.deepEqual(await Promise.all([openTitleAccount(),startOnline({})]),[false,null]);
      assert.equal(fetches,i+1);
    }
    // On another screen, a successful title request leaves the dialog closed.
    // A repeated call shares that cached success and does not create a panel.
    document.body.dataset.screen='atlas';
    result=()=>new Response('{"ok":true}',{headers:{'content-type':'application/json; charset=utf-8'}});
    assert.equal(await openTitleAccount(),false);assert.equal(await openTitleAccount(),false);
    assert.equal(fetches,responses.length+1);
  }finally{globalThis.fetch=oldFetch;globalThis.document=oldDoc;}
});
