// What the Functions share: a JSON reply, a bounded body read and the same-site check.
// Files starting with "_" are not routes.

export const reply=(status,body,headers={})=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});

export const isJson=request=>/^application\/json\s*(?:;|$)/i.test(request.headers.get('content-type')??'');

// Browsers always send Origin on a cross-site POST; a request that names any site but this one is refused.
export function sameSite(request){
  const origin=request.headers.get('origin');
  if(origin===null)return true;
  try{return new URL(origin).host===(request.headers.get('host')??new URL(request.url).host);}catch{return false;}
}

// Reads at most `max` bytes. Returns null as soon as the body is known to be longer.
export async function readBounded(request,max){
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
