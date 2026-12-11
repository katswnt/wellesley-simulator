// Frozen copy of protocol 2 as live on 11 December 2026, before carillon bells (protocol 3). Do not edit.
// The message format shared by the page and the room on Cloudflare. A visitor's state is one JSON
// array of fourteen numbers and nothing else: no text, no address. Besides states a page may send
// two small messages: a wave, which carries nothing, and the name its visitor chose, if any. The
// room relays only what readMessage() lets through. A name's own rules are in visitor-names.js, which
// the room applies to what readMessage() returns and the page loads only once a name is in play.
import {colourKeys,builds,seasons,hairStyles,defaultOutfit} from '../../../dist/explorer-outfit.js';

// geo.bounds in map-data.js: west, north, east, south in campus metres.
export const mapBounds=[-1020,-510,930,1200];
export const stateLength=14,maxMessageBytes=200;
// Movement modes. Away is a visitor indoors, on the title screen or on the atlas: not drawn outside.
export const modes={walk:0,ride:1,swim:2,away:3};
// Updates a second the room lets one connection send before closing it: four times the
// fastest pace, so a slow tab catching up is never mistaken for a flood.
export const rateLimit={burst:6,perSecond:3};
// The free plan allows 100,000 Durable Object requests a day. Five thousand are held back for
// connections and wake-ups the count cannot see coming, so the room stops itself first.
export const dailyBudget=95000;

const round=(value,places)=>Math.round(value*places)/places;
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));

// Build, season, hair style and backpack in five bits.
export function shapeCode(outfit){
  const index=(list,value)=>Math.max(0,list.findIndex(([id])=>id===value));
  return index(builds,outfit.build)|index(seasons,outfit.season)<<1|index(hairStyles,outfit.hairStyle)<<2|(outfit.pack?1:0)<<4;
}
export function outfitFrom(state){
  const outfit={...defaultOutfit},code=state[13];
  colourKeys.forEach((key,i)=>{outfit[key]='#'+state[6+i].toString(16).padStart(6,'0');});
  outfit.build=builds[code&1][0];outfit.season=seasons[code>>1&1][0];outfit.hairStyle=hairStyles[code>>2&3][0];outfit.pack=Boolean(code>>4&1);
  return outfit;
}
// The local walker's state as the fourteen numbers sent to the room.
export function encodeState({x,y,z,heading,speed,mode,outfit}){
  return JSON.stringify([round(clamp(x,mapBounds[0],mapBounds[2]),100),round(clamp(y,-50,250),100),round(clamp(z,mapBounds[1],mapBounds[3]),100),
    round(wrap(heading),1000),round(clamp(Math.abs(speed),0,15),100),mode,
    ...colourKeys.map(key=>parseInt(String(outfit[key]).slice(1),16)||0),shapeCode(outfit)]);
}
// The cleaned array, or null when the message breaks a rule and its sender should be cut off.
// Position is clamped rather than refused: a walker at the map's edge is not misbehaving.
export function readState(text){
  if(typeof text!=='string'||text.length>maxMessageBytes)return null;
  let value;
  try{value=JSON.parse(text);}catch{return null;}
  return checkState(value);
}
function checkState(value){
  if(!Array.isArray(value)||value.length!==stateLength||!value.every(n=>typeof n==='number'&&Number.isFinite(n)))return null;
  const [x,y,z,heading,speed,mode]=value,colours=value.slice(6,13),shape=value[13];
  if(!Number.isInteger(mode)||mode<0||mode>3||!Number.isInteger(shape)||shape<0||shape>31)return null;
  if(!colours.every(c=>Number.isInteger(c)&&c>=0&&c<=0xffffff))return null;
  return [round(clamp(x,mapBounds[0],mapBounds[2]),100),round(clamp(y,-50,250),100),round(clamp(z,mapBounds[1],mapBounds[3]),100),
    round(wrap(heading),1000),round(clamp(speed,0,15),100),mode,...colours,shape];
}
// Milliseconds between updates for the day's count so far; 0 means stop sending.
// Two a second, one a second once a quarter of the budget is left, one every two seconds
// in the last twentieth, then nothing until the count resets at midnight UTC.
export function paceFor(used,budget=dailyBudget){
  const left=budget-used;
  return left<=0?0:left<=budget*.05?2000:left<=budget*.25?1000:500;
}
// A token bucket kept in the socket's attachment: {k: tokens, t: last refill in ms}.
export function spend(bucket,now,{burst,perSecond}=rateLimit){
  const tokens=Math.min(burst,(bucket.k??burst)+Math.max(0,now-(bucket.t??now))/1000*perSecond);
  bucket.t=now;
  if(tokens<1){bucket.k=tokens;return false;}
  bucket.k=tokens-1;return true;
}
// Version 2 added the wave, the name and the count notice for pages on the title screen. The room
// says which version it speaks in its greeting; a page sends a wave or a name only to a room that
// says 2 or more, since an older room cuts off anything but fourteen numbers.
export const protocolVersion=2;
// The room relays one wave every two seconds from each visitor, takes one name change every ten
// seconds, and tells everyone the head count at most once a second.
export const waveGap=2000,nameGap=10000,countGap=1000;
// A name is at most sixteen characters once tidied; this bound only stops a long message early.
const nameBytes=64;
export const encodeWave=()=>'{"t":"w"}';
export const encodeName=name=>JSON.stringify({t:'nm',v:name||''});
// What a page sent: {t:'s',s} for a state, cleaned; {t:'w'} for a wave; {t:'nm',v} for a name, where v
// is the text as sent, for the room to pass through cleanName(). Null means the message itself
// breaks the format and its sender should be cut off.
export function readMessage(text){
  if(typeof text!=='string'||text.length>maxMessageBytes)return null;
  let value;
  try{value=JSON.parse(text);}catch{return null;}
  if(Array.isArray(value)){const s=checkState(value);return s&&{t:'s',s};}
  if(!value||typeof value!=='object')return null;
  const keys=Object.keys(value).sort().join();
  if(value.t==='w'&&keys==='t')return {t:'w'};
  if(value.t==='nm'&&keys==='t,v'&&typeof value.v==='string'&&value.v.length<=nameBytes)return {t:'nm',v:value.v};
  return null;
}
export const utcDay=now=>Math.floor(now/86400000);
