// The live visitor count. The Vercel Function in visitors.js supplies an Upstash Redis client;
// tests supply a stand-in. Files starting with "_" are not routes.
//
// One sorted set holds every tab that has the simulator in view: the member is the tab's random id
// and the score is when it last said it was here. A tab that says nothing for VISITOR_TTL_MS is
// dropped, so a closed laptop or a lost connection leaves the count on its own.
// Nothing about the sender (address, agent, headers) is read or stored.
import {isJson,readBounded,reply,sameSite} from './_http.js';

// Two and a half heartbeats: one lost request does not make somebody vanish.
export const VISITOR_TTL_MS=150_000;
const BODY_MAX=256;
const ID=/^[A-Za-z0-9-]{16,64}$/;

// Preview deployments and the production site keep separate counts.
export const visitorKey=environment=>'visitors:'+(environment||'development');

export async function handleVisitors(request,{redis,key=visitorKey(),now=Date.now}={}){
  if(request.method!=='POST')return reply(405,{error:'method_not_allowed'},{allow:'POST'});
  if(!sameSite(request))return reply(403,{error:'forbidden_origin'});
  if(!isJson(request))return reply(415,{error:'unsupported_media_type'});
  let body;
  try{
    const text=await readBounded(request,BODY_MAX);
    if(text===null)return reply(413,{error:'too_large'});
    body=JSON.parse(text);
  }catch{return reply(400,{error:'invalid_json'});}
  if(!body||typeof body!=='object'||typeof body.id!=='string'||!ID.test(body.id))return reply(400,{error:'invalid_visitor'});
  try{
    // A tab that is hidden or closed says so, and leaves the count at once.
    if(body.leave===true){
      await redis.zrem(key,body.id);
      return reply(200,{left:true});
    }
    const at=now();
    const [,,count]=await redis.pipeline()
      .zadd(key,{score:at,member:body.id})
      .zremrangebyscore(key,0,at-VISITOR_TTL_MS)
      .zcard(key)
      .exec();
    if(!Number.isSafeInteger(count)||count<1)throw new Error('No count');
    return reply(200,{count});
  }catch{
    return reply(503,{error:'count_unavailable'});
  }
}
