import {Redis} from '@upstash/redis';
import {handleVisitors,visitorKey} from './_visitors.js';

// POST only: Vercel answers any other method on this route with 405.
// Redis.fromEnv reads the KV_REST_API_URL and KV_REST_API_TOKEN that Vercel adds when the
// Upstash database is connected. The client is made on first use, so a deployment without
// the database still builds and answers 503.
let redis;
export function POST(request){
  redis??=Redis.fromEnv();
  return handleVisitors(request,{redis,key:visitorKey(process.env.VERCEL_ENV)});
}
