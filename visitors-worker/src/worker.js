// The Worker in front of the room: it lets a WebSocket upgrade through only from the simulator's
// own pages, and answers everything else with a plain 4xx. An Origin header can be forged by a
// program that is not a browser, so this keeps other websites out; the room's own rules
// (fourteen numbers, a rate limit, a cap of sixty) are what hold against everyone else.
import {DurableObject} from 'cloudflare:workers';
import {makeRoom} from './room.js';

export const Room=makeRoom(DurableObject);

const production='https://wellesleysimulator.katswint.com';
// Vercel names this project's previews wellesley-simulator-<hash or branch>-<team>.vercel.app.
const preview=/^https:\/\/wellesley-simulator-[a-z0-9-]+\.vercel\.app$/;
const local=/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Local pages may connect only to a Worker that is itself running locally, under wrangler dev.
export function allowedOrigin(origin,workerUrl){
  if(!origin)return false;
  if(origin===production||preview.test(origin))return true;
  return local.test(origin)&&/^(localhost|127\.0\.0\.1)$/.test(new URL(workerUrl).hostname);
}

export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname!=='/room')return new Response('Not found',{status:404});
    if(request.headers.get('Upgrade')!=='websocket')return new Response('Expected a WebSocket',{status:426});
    if(!allowedOrigin(request.headers.get('Origin'),request.url))return new Response('Forbidden',{status:403});
    return env.ROOM.getByName('campus').fetch(request);
  }
};
