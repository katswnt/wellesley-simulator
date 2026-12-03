// Validation and storage for one bug report. The Vercel Function in bug-report.js supplies
// `put` from @vercel/blob; tests supply a stand-in. Files starting with "_" are not routes.
import {createHash,randomBytes} from 'node:crypto';
import {REPORT_LIMITS,REPORT_BODY_MAX,SCREENSHOT_BASE64_MAX,cleanPosition,formatReportLink} from '../dist/bug-report-shared.js';

const ALPHABET='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
// An opaque receipt: 80 random bits as Crockford base32, e.g. WSB-7K2M-Q9XD-4HTA-C0VN.
export function newReceipt(bytes=randomBytes(10)){
  let bits=0,value=0,out='';
  for(const byte of bytes){
    value=(value<<8)|byte;bits+=8;
    while(bits>=5){out+=ALPHABET[(value>>>(bits-5))&31];bits-=5;}
    value&=(1<<bits)-1;
  }
  return 'WSB-'+out.match(/.{4}/g).join('-');
}
export const receiptPath=receipt=>'bug-reports/'+receipt+'.json';
// A random submission ID is part of the validated value, so its content hash
// cannot be guessed from a short description. Identical retries get one path.
export function reportIdentity(value){
  const digest=createHash('sha256').update(JSON.stringify(value)).digest();
  return {receipt:newReceipt(digest.subarray(0,10)),digest:digest.toString('hex')};
}

const TOP_LEVEL=new Set(['version','submissionId','description','mode','position','screenshot']);
const CONTROL=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const BASE64=/^[A-Za-z0-9+/]+={0,2}$/;
const bad=error=>({ok:false,status:400,error});

export function validateReport(body){
  if(!body||typeof body!=='object'||Array.isArray(body))return bad('invalid_report');
  if(!Object.keys(body).every(key=>TOP_LEVEL.has(key)))return bad('unknown_field');
  if(body.version!==1)return bad('unsupported_version');
  if(typeof body.submissionId!=='string'||!/^[A-Za-z0-9-]{8,64}$/.test(body.submissionId))return bad('invalid_submission');
  if(typeof body.description!=='string')return bad('invalid_description');
  const description=body.description.replace(/\r\n?/g,'\n').trim();
  if(description.length<REPORT_LIMITS.descriptionMin||description.length>REPORT_LIMITS.descriptionMax||CONTROL.test(description))return bad('invalid_description');
  if(body.mode!=='3d'&&body.mode!=='map')return bad('invalid_mode');
  const position=cleanPosition(body.position);
  if(!position)return bad('invalid_position');
  let screenshot=null;
  if(body.screenshot!==undefined){
    const shot=body.screenshot;
    if(!shot||typeof shot!=='object'||Array.isArray(shot)||Object.keys(shot).some(key=>key!=='type'&&key!=='data'))return bad('invalid_screenshot');
    if(shot.type!=='image/jpeg')return {ok:false,status:415,error:'unsupported_image'};
    const data=shot.data;
    if(typeof data!=='string'||!data.length||data.length%4)return bad('invalid_screenshot');
    if(data.length>SCREENSHOT_BASE64_MAX)return {ok:false,status:413,error:'screenshot_too_large'};
    if(!BASE64.test(data))return bad('invalid_screenshot');
    // A JPEG starts FF D8 FF and ends FF D9. Anything else is not what the browser produced.
    // The last 8 characters hold the final bytes even when padding splits the marker across groups.
    const head=Buffer.from(data.slice(0,4),'base64'),tail=Buffer.from(data.slice(-8),'base64');
    if(data.length<8||head[0]!==0xFF||head[1]!==0xD8||head[2]!==0xFF||tail[tail.length-2]!==0xFF||tail[tail.length-1]!==0xD9)return {ok:false,status:415,error:'unsupported_image'};
    screenshot={type:'image/jpeg',data};
  }
  return {ok:true,value:{submissionId:body.submissionId,description,mode:body.mode,position,screenshot}};
}

const reply=(status,body,headers={})=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});

// Reads at most `max` bytes. Returns null as soon as the body is known to be longer.
async function readBounded(request,max){
  const reader=request.body?.getReader();
  if(!reader)return '';
  const chunks=[];let size=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>max){await reader.cancel().catch(()=>{});return null;}
    chunks.push(value);
  }
  return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
}

export async function handleReport(request,{put,get,now=()=>new Date()}={}){
  if(request.method!=='POST')return reply(405,{error:'method_not_allowed'},{allow:'POST'});
  // Browsers always send Origin on a cross-site POST; refuse any that is not this site.
  const origin=request.headers.get('origin');
  if(origin!==null){
    let sameSite=false;
    try{sameSite=new URL(origin).host===(request.headers.get('host')??new URL(request.url).host);}catch{}
    if(!sameSite)return reply(403,{error:'forbidden_origin'});
  }
  if(!/^application\/json\s*(?:;|$)/i.test(request.headers.get('content-type')??''))return reply(415,{error:'unsupported_media_type'});
  const declared=request.headers.get('content-length');
  if(declared!==null&&Number(declared)>REPORT_BODY_MAX)return reply(413,{error:'report_too_large'});
  let parsed;
  try{
    const text=await readBounded(request,REPORT_BODY_MAX);
    if(text===null)return reply(413,{error:'report_too_large'});
    parsed=JSON.parse(text);
  }catch{return reply(400,{error:'invalid_json'});}
  const checked=validateReport(parsed);
  if(!checked.ok)return reply(checked.status,{error:checked.error});
  const {receipt,digest}=reportIdentity(checked.value),pathname=receiptPath(receipt);
  // One blob holds the whole report, screenshot included, so a report is stored completely or not at all.
  // Nothing about the sender (address, agent, headers) is read into the record.
  const record={schema:1,receipt,digest,receivedAt:now().toISOString(),...checked.value,link:formatReportLink(checked.value.position)};
  try{
    const stored=await put(pathname,JSON.stringify(record),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:false});
    if(stored?.pathname!==pathname)throw new Error('Blob returned a different pathname');
  }catch(error){
    if(error?.name!=='BlobPreconditionFailedError'||typeof get!=='function'){
      console.error('Bug report was not stored:',error?.name??'Error');
      return reply(503,{error:'storage_unavailable'});
    }
    // A create-only conflict is a successful retry only when the private blob
    // really holds this exact validated report. A digest collision or read
    // failure never claims success and never exposes the stored content.
    try{
      const existing=await get(pathname,{access:'private',useCache:false});
      if(!existing?.stream||existing.blob?.size>REPORT_BODY_MAX+2048)throw new Error('Missing or oversized prior report');
      const previous=JSON.parse(await new Response(existing.stream).text());
      const priorValue={submissionId:previous.submissionId,description:previous.description,mode:previous.mode,position:previous.position,screenshot:previous.screenshot};
      if(previous.receipt!==receipt||previous.digest!==digest||JSON.stringify(priorValue)!==JSON.stringify(checked.value)||reportIdentity(priorValue).digest!==digest)throw new Error('Conflicting report');
      return reply(200,{receipt});
    }catch{
      return reply(503,{error:'storage_unavailable'});
    }
  }
  return reply(201,{receipt});
}
