// The Worker in front of the room: it lets a WebSocket upgrade through only from the simulator's
// own pages, and answers everything else with a plain 4xx. An Origin header can be forged by a
// program that is not a browser, so this keeps other websites out; the room's own rules
// (fourteen numbers, a rate limit, a cap of sixty) are what hold against everyone else.
import {DurableObject} from 'cloudflare:workers';
import {makeRoom} from './room.js';
import {allowedOrigin} from './origins.js';

export const Room=makeRoom(DurableObject);

export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname!=='/room')return new Response('Not found',{status:404});
    if(request.headers.get('Upgrade')!=='websocket')return new Response('Expected a WebSocket',{status:426});
    if(!allowedOrigin(request.headers.get('Origin'),request.url))return new Response('Forbidden',{status:403});
    return env.ROOM.getByName('campus').fetch(request);
  }
};
