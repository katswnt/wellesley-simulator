// WZLY, Wellesley College's student radio station, which broadcasts from Billings Hall. The Menu's
// switch plays the station's own public live stream, the one its Listen page plays. Nothing is
// requested until a visitor turns the switch on, and the choice is not remembered, so a visit
// never starts streaming by itself. A plain audio element plays it, so the stream needs no
// permission headers from the station's servers; the volume follows the Sound window's volume, its radio slider and Mute all.
// Like the campus sounds, it stops while the page is hidden, and picks up the live broadcast again
// when the page is shown.
import {gainFor} from './sound-engine.js';

// Every connection to the stream counts as one of the station's listeners. The referer tag is
// Radio Mast's own way to let the station see, in its listener statistics, who came from here.
export const wzlyStream='https://streams.radiomast.io/227fcab5-1465-4698-bf3b-139f9673df7d?referer=wellesley-simulator';
// How long to wait for the broadcast before saying it is not coming through.
export const tuningSeconds=15;

// states: 'off', 'tuning', 'playing', 'silent' (switched on, but no broadcast is coming through).
export function createRadio({engine,makeAudio=()=>new Audio(),page=globalThis.document,onChange=()=>{},
  setTimer=globalThis.setTimeout.bind(globalThis),clearTimer=globalThis.clearTimeout.bind(globalThis)}={}){
  let audio=null,on=false,state='off',timer=0;
  // The radio's slider in the Sound window works like the volume slider, up to the player's full volume.
  const level=()=>engine.muted?0:Math.min(1,.5*gainFor(engine.volume)*gainFor(engine.mix?.radio??.5));
  function show(next){if(next!==state){state=next;onChange(state);}}
  function stop(){
    clearTimer(timer);timer=0;
    if(!audio)return;
    const old=audio;audio=null;
    old.pause();old.removeAttribute('src');old.load();
  }
  function start(){
    stop();
    const element=audio=makeAudio();
    const mine=fn=>()=>{if(audio===element&&on)fn();};
    element.preload='none';element.volume=level();
    element.addEventListener('playing',mine(()=>{clearTimer(timer);show('playing');}));
    element.addEventListener('error',mine(()=>{stop();show('silent');}));
    element.src=wzlyStream;
    show('tuning');
    timer=setTimer(mine(()=>{if(state==='tuning'){stop();show('silent');}}),tuningSeconds*1000);
    element.play()?.catch?.(mine(()=>{stop();show('silent');}));
  }
  function setOn(value){
    on=Boolean(value);
    if(!on){stop();show('off');return;}
    if(!page?.hidden)start();
  }
  page?.addEventListener?.('visibilitychange',()=>{
    if(!on)return;
    if(page.hidden)stop();else start();
  });
  return {
    setOn,
    // The volume, the radio's slider or Mute all changed.
    refresh(){if(audio)audio.volume=level();},
    get on(){return on},get state(){return state},
  };
}
