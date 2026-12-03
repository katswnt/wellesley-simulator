import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {REPORT_LIMITS,REPORT_BODY_MAX,SCREENSHOT_BASE64_MAX,RECEIPT_PATTERN,normalizeAngle,onPlayableCampus,cleanPosition,formatReportLink,parseReportLink} from '../dist/bug-report-shared.js';
import {checkScreenshotFile,fitWithin,buildReport,sendReport} from '../dist/bug-report.js';
import {handleReport,newReceipt,receiptPath,reportIdentity,validateReport} from '../api/_report.js';

const here=import.meta.dirname;
const spot={x:258.456,z:-155.2,yaw:1.5708,facing:-2.5};
const spot3d={...spot,pitch:-.4236};
const jpeg=(size=64)=>{
  const bytes=Buffer.alloc(size,7);
  bytes.set([0xFF,0xD8,0xFF,0xE0]);bytes.set([0xFF,0xD9],size-2);
  return bytes.toString('base64');
};
const good=(extra={})=>({version:1,submissionId:'0f8fad5b-d9cb-469f-a165-70867728950e',description:'The door at Founders will not open.',mode:'3d',position:spot,...extra});

// A request as the Function sees it. Plain objects keep every header exactly as written.
function request(body,{method='POST',headers={},raw=false}={}){
  const text=raw?body:JSON.stringify(body);
  return {method,url:'https://wellesleysimulator.katswint.com/api/bug-report',
    headers:new Headers({'content-type':'application/json',...headers}),
    body:text===undefined?null:new Response(text).body};
}
function storage({fail=false,pathname=true}={}){
  const calls=[],objects=new Map(),reads=[];
  return {calls,reads,objects,put:async(path,body,options)=>{
    calls.push({path,body,options});
    if(fail)throw new Error('store down');
    if(objects.has(path))throw Object.assign(new Error('already exists'),{name:'BlobPreconditionFailedError'});
    objects.set(path,body);
    return pathname?{pathname:path}:{};
  },get:async(path,options)=>{
    reads.push({path,options});
    const body=objects.get(path);
    return body===undefined?null:{stream:new Response(body).body,blob:{size:Buffer.byteLength(body)}};
  }};
}
const run=async(req,store=storage())=>{
  const response=await handleReport(req,{put:store.put,get:store.get});
  return {status:response.status,headers:response.headers,body:await response.json(),store};
};

test('camera yaw, avatar facing and WebGL pitch round-trip independently',()=>{
  assert.equal(normalizeAngle(Math.PI*3),Math.PI);
  assert.ok(Math.abs(normalizeAngle(-Math.PI*2.5)+Math.PI/2)<1e-9);
  assert.deepEqual(cleanPosition(spot),{x:258.46,z:-155.2,yaw:1.571,facing:-2.5});
  const link=formatReportLink(spot);
  assert.equal(link,'/?at=258.46,-155.2,1.571,-2.5');
  assert.deepEqual(parseReportLink(link.slice(1)),cleanPosition(spot));
  assert.equal(formatReportLink(spot3d),'/?at=258.46,-155.2,1.571,-2.5,-0.424');
  assert.deepEqual(parseReportLink('?at=258.46,-155.2,1.571,-2.5,-0.424'),cleanPosition(spot3d));
  assert.deepEqual(parseReportLink('?at=0,0,3.141,-3.141'),{x:0,z:0,yaw:3.141,facing:-3.141});
  // A heading a hair past a half turn is accepted and wrapped to the equivalent heading.
  assert.deepEqual(parseReportLink('?at=0,0,3.142,0'),{x:0,z:0,yaw:-3.141,facing:0});
});

test('restore links are validated strictly',()=>{
  for(const search of ['','?at=','?at=1,2,3','?at=1,2,3,4,5,6','?at=a,2,0,0','?at=1e3,2,0,0','?at=1,2,0,Infinity','?at=NaN,0,0,0',
    '?at=5001,0,0,0','?at=0,-5001,0,0','?at=0,0,4,0','?at=0,0,0,-4','?at=1,2,0,0&at=3,4,0,0','?at=1,,0,0','?at=0x10,0,0,0','?at=1.2345,0,0,0','?at= 1,0,0,0','?at=100000,0,0,0']){
    assert.equal(parseReportLink(search),null,search);
  }
  assert.equal(formatReportLink({x:Infinity,z:0,yaw:0,facing:0}),null);
  assert.equal(formatReportLink({x:0,z:0,yaw:0}),null);
  assert.equal(formatReportLink(null),null);
  assert.equal(onPlayableCampus(900,1100),false,'inside the DEM rectangle but beyond the campus outline');
  assert.equal(parseReportLink('?at=900,1100,0,0'),null);
  assert.equal(parseReportLink('?at=258,-155,0,0,1.121'),null);
  assert.equal(parseReportLink('?at=258,-155,0,0,-0.951'),null);
});

test('limits agree with each other',()=>{
  assert.ok(SCREENSHOT_BASE64_MAX>=REPORT_LIMITS.screenshotBytes*4/3);
  assert.ok(REPORT_BODY_MAX>SCREENSHOT_BASE64_MAX+REPORT_LIMITS.descriptionMax*6,'room for the longest description');
  assert.ok(REPORT_BODY_MAX<4_500_000,'under the Vercel Function request limit');
  assert.ok(REPORT_LIMITS.screenshotEdge<=2048);
});

test('receipts are opaque, well formed and different each time',()=>{
  const seen=new Set();
  for(let i=0;i<500;i++){
    const receipt=newReceipt();
    assert.match(receipt,RECEIPT_PATTERN);
    seen.add(receipt);
  }
  assert.equal(seen.size,500);
  assert.equal(newReceipt(Buffer.alloc(10)),'WSB-0000-0000-0000-0000');
  assert.equal(newReceipt(Buffer.alloc(10,255)),'WSB-ZZZZ-ZZZZ-ZZZZ-ZZZZ');
  assert.equal(receiptPath('WSB-0000-0000-0000-0000'),'bug-reports/WSB-0000-0000-0000-0000.json');
});

test('a valid report is stored once, privately, in a single object, and acknowledged with its receipt',async()=>{
  const store=storage();
  const result=await run(request(good({screenshot:{type:'image/jpeg',data:jpeg()}}),{headers:{
    'user-agent':'Secret Browser 9','x-forwarded-for':'203.0.113.9','x-vercel-ip-city':'Wellesley',cookie:'who=me',referer:'https://wellesleysimulator.katswint.com/?at=1,1,0,0'}}),store);
  assert.equal(result.status,201);
  assert.equal(result.headers.get('cache-control'),'no-store');
  assert.match(result.body.receipt,RECEIPT_PATTERN);
  assert.deepEqual(Object.keys(result.body),['receipt']);
  assert.equal(store.calls.length,1,'one put for the report and its screenshot together');
  const [{path,body,options}]=store.calls;
  assert.equal(path,receiptPath(result.body.receipt));
  assert.equal(options.access,'private');
  assert.equal(options.allowOverwrite,false);
  assert.equal(options.addRandomSuffix,false);
  assert.equal(options.contentType,'application/json');
  const record=JSON.parse(body);
  assert.deepEqual(Object.keys(record).sort(),['description','digest','link','mode','position','receipt','receivedAt','schema','screenshot','submissionId']);
  assert.equal(record.receipt,result.body.receipt);
  assert.equal(record.link,'/?at=258.46,-155.2,1.571,-2.5');
  assert.equal(record.screenshot.type,'image/jpeg');
  assert.match(record.digest,/^[a-f0-9]{64}$/);
  assert.ok(!Number.isNaN(Date.parse(record.receivedAt)));
  for(const secret of ['Secret Browser','203.0.113.9','Wellesley','who=me'])assert.ok(!body.includes(secret),'nothing about the sender is kept: '+secret);
});

test('a report without a screenshot stores null for it',async()=>{
  const {status,store}=await run(request(good()));
  assert.equal(status,201);
  assert.equal(JSON.parse(store.calls[0].body).screenshot,null);
});

test('a lost response retries to the same private report and receipt',async()=>{
  const store=storage(),first=await run(request(good()),store);
  assert.equal(first.status,201);
  const retry=await run(request(good()),store);
  assert.equal(retry.status,200);
  assert.deepEqual(retry.body,first.body);
  assert.equal(store.objects.size,1);
  assert.equal(store.calls.length,2,'both requests attempt a create-only write');
  assert.deepEqual(store.reads,[{path:receiptPath(first.body.receipt),options:{access:'private',useCache:false}}]);
  const prior=JSON.parse(store.objects.values().next().value);
  assert.equal(prior.receipt,first.body.receipt);
  const changed=await run(request(good({description:'A different problem on the same draft.'})),store);
  assert.equal(changed.status,201);
  assert.notEqual(changed.body.receipt,first.body.receipt);
  assert.equal(store.objects.size,2);
  assert.deepEqual(reportIdentity(validateReport(good()).value),reportIdentity(validateReport(good()).value));
});

test('a retry recovers a stored receipt when Blob reports a generic write error',async()=>{
  const store=storage(),first=await run(request(good()),store);
  store.put=async()=>{throw new Error('Could not create blob');};
  const retry=await run(request(good()),store);
  assert.equal(retry.status,200);
  assert.equal(retry.body.receipt,first.body.receipt);
  assert.equal(store.objects.size,1);
});

test('a conflict is acknowledged only after matching the private stored digest',async()=>{
  const store=storage(),first=await run(request(good()),store),path=receiptPath(first.body.receipt);
  const prior=JSON.parse(store.objects.get(path));
  store.objects.set(path,JSON.stringify({...prior,digest:'0'.repeat(64)}));
  const mismatch=await run(request(good()),store);
  assert.equal(mismatch.status,503);
  assert.deepEqual(mismatch.body,{error:'storage_unavailable'});
  store.objects.set(path,JSON.stringify({...prior,description:'A different stored report.'}));
  const altered=await run(request(good()),store);
  assert.equal(altered.status,503,'a copied digest cannot make changed content look like a safe retry');
  store.objects.delete(path);
  store.put=async()=>{throw Object.assign(new Error('conflict'),{name:'BlobPreconditionFailedError'});};
  const missing=await run(request(good()),store);
  assert.equal(missing.status,503);
  assert.equal(missing.body.receipt,undefined);
});

test('success is only reported once private storage has confirmed',async()=>{
  const down=await run(request(good()),storage({fail:true}));
  assert.equal(down.status,503);
  assert.equal(down.body.receipt,undefined);
  assert.deepEqual(down.body,{error:'storage_unavailable'});
  const silent=await run(request(good()),storage({pathname:false}));
  assert.equal(silent.status,503);
  assert.equal(silent.body.receipt,undefined);
});

test('only POST is accepted',async()=>{
  for(const method of ['GET','PUT','DELETE','PATCH','HEAD','OPTIONS']){
    const store=storage();
    const result=await run(request(undefined,{method}),store);
    assert.equal(result.status,405,method);
    assert.equal(result.headers.get('allow'),'POST');
    assert.equal(store.calls.length,0);
  }
  const source=await readFile(here+'/../api/bug-report.js','utf8');
  assert.match(source,/export function POST\(/);
  assert.doesNotMatch(source,/export (?:async )?function (?:GET|PUT|DELETE|PATCH|HEAD|OPTIONS)\b|export default/);
  assert.match(source,/from '@vercel\/blob'/);
});

test('requests from another site or in another format are refused',async()=>{
  const cross=await run(request(good(),{headers:{origin:'https://evil.example'}}));
  assert.equal(cross.status,403);
  assert.equal(cross.store.calls.length,0);
  assert.equal((await run(request(good(),{headers:{origin:'null'}}))).status,403);
  assert.equal((await run(request(good(),{headers:{origin:'https://wellesleysimulator.katswint.com'}}))).status,201);
  assert.equal((await run(request(good(),{headers:{origin:'https://preview.vercel.app',host:'preview.vercel.app'}}))).status,201);
  assert.equal((await run(request(JSON.stringify(good()),{raw:true,headers:{'content-type':'text/plain'}}))).status,415);
  assert.equal((await run(request(JSON.stringify(good()),{raw:true,headers:{'content-type':'application/json; charset=utf-8'}}))).status,201);
});

test('malformed and unexpected input never reaches storage',async()=>{
  const cases={
    notJson:request('{nope',{raw:true}),
    emptyBody:request('',{raw:true}),
    array:request([]),
    nullBody:request('null',{raw:true}),
    extraField:request(good({email:'a@example.com'})),
    version:request(good({version:2})),
    noId:request(good({submissionId:'x'})),
    idChars:request(good({submissionId:'../../etc/passwd'})),
    noText:request(good({description:undefined})),
    textType:request(good({description:{}})),
    short:request(good({description:'  hi  '})),
    long:request(good({description:'x'.repeat(REPORT_LIMITS.descriptionMax+1)})),
    control:request(good({description:'bad\u0000text here'})),
    mode:request(good({mode:'vr'})),
    noPosition:request(good({position:undefined})),
    farAway:request(good({position:{...spot,x:9000}})),
    nanPosition:request(good({position:{...spot,yaw:'1'}})),
    shotShape:request(good({screenshot:'data'})),
    shotExtra:request(good({screenshot:{type:'image/jpeg',data:jpeg(),name:'me.jpg'}})),
    shotNull:request(good({screenshot:null})),
    shotBase64:request(good({screenshot:{type:'image/jpeg',data:'****'.repeat(10)}})),
    shotLength:request(good({screenshot:{type:'image/jpeg',data:jpeg().slice(0,-1)}})),
  };
  for(const [name,req] of Object.entries(cases)){
    const result=await run(req);
    assert.equal(result.status,400,name);
    assert.equal(result.store.calls.length,0,name);
  }
});

test('description limits are inclusive and measured after trimming',async()=>{
  const exact=await run(request(good({description:'  '+'y'.repeat(REPORT_LIMITS.descriptionMax)+'  '})));
  assert.equal(exact.status,201);
  assert.equal(JSON.parse(exact.store.calls[0].body).description.length,REPORT_LIMITS.descriptionMax);
  assert.equal((await run(request(good({description:'12345'})))).status,201);
  assert.equal((await run(request(good({description:'1234'})))).status,400);
  const lines=validateReport(good({description:'one\r\ntwo\tthree'}));
  assert.equal(lines.value.description,'one\ntwo\tthree');
});

test('unsupported and oversized screenshots are rejected with the right status',async()=>{
  const png=Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A,1,2,3,4]).toString('base64');
  for(const shot of [{type:'image/png',data:png},{type:'image/jpeg',data:png},{type:'image/svg+xml',data:jpeg()},{type:'image/jpeg',data:Buffer.from('FFD8FF').toString('base64')}]){
    const result=await run(request(good({screenshot:shot})));
    assert.equal(result.status,415,shot.type);
    assert.equal(result.store.calls.length,0);
  }
  const truncated=Buffer.alloc(64,7);truncated.set([0xFF,0xD8,0xFF]);
  assert.equal((await run(request(good({screenshot:{type:'image/jpeg',data:truncated.toString('base64')}})))).status,415,'a JPEG cut short is refused');
  const huge=jpeg(REPORT_LIMITS.screenshotBytes+3000);
  assert.equal((await run(request(good({screenshot:{type:'image/jpeg',data:huge}})))).status,413);
  const atLimit=Buffer.alloc(REPORT_LIMITS.screenshotBytes,7);atLimit.set([0xFF,0xD8,0xFF]);atLimit.set([0xFF,0xD9],atLimit.length-2);
  assert.equal((await run(request(good({screenshot:{type:'image/jpeg',data:atLimit.toString('base64')}})))).status,201,'a screenshot exactly at the limit is accepted');
});

test('the body is bounded whether or not a length is declared',async()=>{
  const streamed=await run(request('{"version":1,"pad":"'+'a'.repeat(REPORT_BODY_MAX)+'"}',{raw:true}));
  assert.equal(streamed.status,413);
  assert.equal(streamed.store.calls.length,0);
  const declared=await run({...request(good()),headers:new Headers({'content-type':'application/json','content-length':String(REPORT_BODY_MAX+1)})});
  assert.equal(declared.status,413);
  assert.equal(declared.store.calls.length,0);
});

test('a storage failure does not echo details back',async()=>{
  const result=await run(request(good()),{calls:[],put:async()=>{throw Object.assign(new Error('token abc123 rejected'),{name:'BlobError'});}});
  assert.equal(result.status,503);
  assert.ok(!JSON.stringify(result.body).includes('abc123'));
});

test('screenshot files are screened before they are decoded',()=>{
  assert.equal(checkScreenshotFile(null),null);
  assert.equal(checkScreenshotFile({type:'image/png',size:1000}),null);
  assert.equal(checkScreenshotFile({type:'',size:1000}),null);
  assert.match(checkScreenshotFile({type:'image/heic',size:1000}),/PNG, JPEG, WebP or GIF/);
  assert.match(checkScreenshotFile({type:'application/pdf',size:1000}),/PNG, JPEG, WebP or GIF/);
  assert.match(checkScreenshotFile({type:'image/svg+xml',size:1000}),/PNG, JPEG, WebP or GIF/);
  assert.match(checkScreenshotFile({type:'image/png',size:0}),/empty/);
  assert.match(checkScreenshotFile({type:'image/png',size:REPORT_LIMITS.screenshotInputBytes+1}),/too large/);
});

test('screenshots shrink to fit and are never enlarged',()=>{
  assert.deepEqual(fitWithin(4000,3000,1280),[1280,960]);
  assert.deepEqual(fitWithin(1000,3000,1280),[427,1280]);
  assert.deepEqual(fitWithin(800,600,1280),[800,600]);
  assert.deepEqual(fitWithin(10000,1,1280),[1280,1]);
});

test('the client builds the same report the server accepts',()=>{
  const report=buildReport({submissionId:good().submissionId,description:'  Floating bench\r\nnear the path  ',mode:'map',position:spot,screenshot:{data:jpeg(),bytes:64,width:1,height:1}});
  assert.deepEqual(Object.keys(report),['version','submissionId','description','mode','position','screenshot']);
  assert.equal(report.description,'Floating bench\nnear the path');
  assert.equal(validateReport(report).ok,true);
  const bare=buildReport({submissionId:good().submissionId,description:'Floating bench',mode:'3d',position:spot,screenshot:null});
  assert.ok(!('screenshot' in bare));
  assert.equal(buildReport({submissionId:'abcdefgh',description:'Floating bench',mode:'3d',position:{x:NaN,z:0,yaw:0,facing:0}}),null);
  assert.ok(!JSON.stringify(report).match(/email|name|geolocation|latitude|longitude/i));
});

test('the client reports success only for a saved or verified retry receipt',async()=>{
  const report=buildReport({submissionId:good().submissionId,description:'Floating bench',mode:'3d',position:spot});
  let seen;
  const reply=(status,body)=>async(url,init)=>{seen={url,init};return {status,json:async()=>{if(body===undefined)throw new Error('no body');return body;}};};
  const ok=await sendReport(report,{fetchImpl:reply(201,{receipt:'WSB-7K2M-Q9XD-4HTA-C0VN'})});
  assert.deepEqual(ok,{ok:true,receipt:'WSB-7K2M-Q9XD-4HTA-C0VN'});
  assert.deepEqual(await sendReport(report,{fetchImpl:reply(200,{receipt:'WSB-7K2M-Q9XD-4HTA-C0VN'})}),ok);
  assert.equal(seen.url,'/api/bug-report');
  assert.equal(seen.init.method,'POST');
  assert.equal(seen.init.credentials,'omit');
  assert.equal(seen.init.referrerPolicy,'no-referrer');
  assert.deepEqual(JSON.parse(seen.init.body),report);
  for(const [status,body] of [[201,{}],[201,{receipt:'forged'}],[201,undefined],[200,{}],[200,{receipt:'forged'}],[400,{error:'x'}],[413,{}],[415,{}],[503,{error:'storage_unavailable'}],[500,undefined]]){
    const result=await sendReport(report,{fetchImpl:reply(status,body)});
    assert.equal(result.ok,false,status+' '+JSON.stringify(body));
    assert.ok(result.message.length>20);
  }
  const offline=await sendReport(report,{fetchImpl:async()=>{throw new TypeError('Failed to fetch');}});
  assert.equal(offline.ok,false);
  assert.match(offline.message,/confirm whether/);
  const slow=await sendReport(report,{timeoutMs:20,fetchImpl:(url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('aborted','AbortError'))))});
  assert.equal(slow.ok,false);
});

test('the game menu and dialog are wired and accessible',async()=>{
  const html=await readFile(here+'/../dist/index.html','utf8');
  const app=await readFile(here+'/../dist/app.js','utf8');
  const dialog=await readFile(here+'/../dist/bug-report-dialog.js','utf8');
  const css=await readFile(here+'/../dist/styles.css','utf8');
  const menu=html.match(/<div class="hud-options-list">([\s\S]*?)<\/div>/)[1];
  assert.match(menu,/<button id="reportBug" type="button">Report a bug<\/button>/);
  assert.match(html,/<dialog id="bugReport" aria-labelledby="bugHeading">/);
  assert.match(html,/<label for="bugText">/);
  assert.match(html,/<label for="bugShot">/);
  assert.match(html,/<textarea id="bugText"[^>]*maxlength="2000"[^>]*aria-describedby="bugCount bugError"/);
  assert.match(html,/<p id="bugError" role="alert">/);
  assert.match(html,/<p id="bugShotStatus"[^>]*role="status"/);
  assert.match(html,/id="bugClose" aria-label="Close bug report"/);
  assert.match(html,/accept="image\/png,image\/jpeg,image\/webp,image\/gif"/);
  assert.doesNotMatch(html.match(/<dialog id="bugReport"[\s\S]*?<\/dialog>/)[0],/geolocation|type="email"|autocomplete/);
  assert.match(css,/#bugReport button\{min-height:44px;min-width:44px/);
  assert.match(css,/#bugReport textarea[^}]*font:400 16px/,'16px text stops iOS zooming into the field');
  assert.match(app,/\$\('reportBug'\)\.onclick/);
  assert.match(app,/import\('\.\/bug-report-dialog\.js'\)/,'the dialog loads on first use');
  assert.match(app,/const \{x,z,yaw,facing,pitch\}=game\.state/);
  assert.ok(app.indexOf('parseReportLink(location.search)')<app.indexOf('startDavisWalk();\nelse if(exteriorView)'),'a report link is checked before the other entry routes');
  assert.doesNotMatch(app+dialog,/localStorage\.setItem\([^)]*(?:bug|report)/i,'a draft is not written to storage');
  assert.doesNotMatch(dialog,/geolocation|navigator\.userAgent/);
  assert.match(dialog,/aria-disabled/);
});
