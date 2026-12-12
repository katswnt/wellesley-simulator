// The playing console of the carillon: the batons of the tower's clavier drawn as two rows,
// naturals below and sharps above, rung with a mouse, a finger or the computer keys printed on
// each baton. It also chooses and plays a tune. Created the first time it is opened.
import {defaultVolume,defaultMix} from './sound-engine.js';
import {bells,keyMap,keyLabel,bellForKey,tunes,QUIET_FROM,QUIET_UNTIL,BELL_COUNT} from './carillon.js';

const clock=hour=>new Intl.DateTimeFormat(undefined,{hour:'numeric'}).format(new Date(2000,0,1,hour));
const escape=text=>String(text).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// carillon is the tower's createCarillon(); sound is the shared engine. onSound is told when the
// visitor turns sound on or unmutes from here, and onClose when the console is put away. onRing
// and onTune pass what is played to other visitors, and heard() says whether anybody hears it.
export function createCarillonConsole({carillon,sound,onSound,onClose,onRing,onTune,heard=()=>false}) {
  const dialog=document.createElement('dialog');
  dialog.id='carillonConsole';dialog.className='carillon-console';
  dialog.setAttribute('aria-labelledby','carillonHeading');dialog.setAttribute('aria-describedby','carillonHow');
  // Naturals take two half-columns each; a sharp straddles the line between its two naturals.
  let natural=-1;
  const batons=bells.map((bell,i)=>{
    if(bell.natural)natural++;
    const column=bell.natural?2*natural+1:2*natural+2,key=keyMap[i];
    return '<button type="button" class="baton '+(bell.natural?'natural':'sharp')+'" data-bell="'+i+'" style="grid-column:'+column+' / span 2"'
      +' aria-label="'+escape(bell.name)+'"'+(key?' aria-keyshortcuts="'+escape(keyLabel(key))+'"':'')+'>'
      +'<span class="baton-note" aria-hidden="true">'+escape(bell.label.replace(/\d$/,''))+'</span>'
      +(key?'<kbd aria-hidden="true" data-code="'+key+'">'+escape(keyLabel(key))+'</kbd>':'')+'</button>';
  }).join('');
  dialog.innerHTML='<button type="button" class="round carillon-close" aria-label="Close the carillon console"><span aria-hidden="true">×</span></button>'
    +'<h2 id="carillonHeading">The carillon</h2>'
    // A phone has no letter keys to press, so it is told to tap; the row of batons scrolls there.
    +'<p id="carillonHow">Galen Stone Tower’s '+BELL_COUNT+' bells, the heaviest on the left. '+(globalThis.matchMedia?.('(hover:none) and (pointer:coarse)').matches
      ?'Tap a baton to ring its bell, and slide the row sideways to reach the upper bells.'
      :'Press a baton, or the key printed on it: the bottom two rows of letters ring the lower bells, the top two the upper bells.')+'</p>'
    +'<p class="carillon-heard" hidden>Other visitors on campus hear you play.</p>'
    +'<p class="carillon-sound" role="status" hidden><span></span> <button type="button" class="small-button"></button></p>'
    +'<div class="clavier-scroll"><div class="clavier" role="group" aria-label="Batons, from the bourdon on the left to the smallest bell on the right" style="grid-template-columns:repeat('+2*(natural+1)+',minmax(14px,1fr))">'+batons+'</div></div>'
    +'<div class="carillon-tunes"><label for="carillonTune">Tune</label><select id="carillonTune">'
    +tunes.map(t=>'<option value="'+t.id+'">'+escape(t.title)+'</option>').join('')+'</select>'
    +'<button type="button" class="small-button carillon-play">Play</button></div>'
    +'<p class="carillon-credit" aria-live="polite"></p>'
    +'<p class="carillon-hour">Here the tower strikes each hour on its bourdon, from '+clock(QUIET_UNTIL)+' to '+clock(QUIET_FROM-1)+', for the whole campus to hear. The real tower has no clock: its bells ring only when someone plays them.</p>';
  document.body.append(dialog);
  const $=selector=>dialog.querySelector(selector);
  const choice=$('#carillonTune'),play=$('.carillon-play'),credit=$('.carillon-credit'),status=$('.carillon-sound');
  const chosen=()=>tunes.find(t=>t.id===choice.value)??tunes[0];
  // While a tune with something to say plays, the line under the list says it.
  const showCredit=()=>{const text=carillon.playing&&chosen().popup?chosen().popup:chosen().credit;if(credit.textContent!==text)credit.textContent=text;};
  const showHeard=()=>{$('.carillon-heard').hidden=!heard();};
  // A struck baton lights for a moment, as a struck key does.
  const lit=new Map();
  function ring(index) {
    if(!carillon.ring(index))return;
    onRing?.(index);showHeard();
    const baton=$('[data-bell="'+index+'"]');
    baton.classList.add('struck');
    clearTimeout(lit.get(index));
    lit.set(index,setTimeout(()=>baton.classList.remove('struck'),180));
    showSound();
  }
  // Said plainly when nothing can be heard, with the one button that fixes it.
  function showSound() {
    const [text,label,fix]=!sound.enabled?['Campus sounds are off.','Turn sounds on',()=>sound.setEnabled(true)]
      :sound.muted?['All sound is muted.','Unmute',()=>sound.setMuted(false)]
      :sound.volume===0?['Master volume is zero.','Restore volume',()=>sound.setVolume(defaultVolume)]
      :sound.mix?.carillon===0?['Carillon volume is zero.','Restore carillon',()=>sound.setMix('carillon',defaultMix)]:[];
    status.hidden=!text;
    if(!text)return;
    status.firstElementChild.textContent=text;
    const button=status.lastElementChild;
    button.textContent=label;
    button.onclick=()=>{fix();onSound?.();showSound();};
  }
  function showPlaying(){play.textContent=carillon.playing?'Stop':'Play';showCredit();showHeard();}
  let watch=0;
  play.onclick=()=>{
    if(carillon.playing){carillon.stop();onTune?.('');}
    else if(carillon.play(chosen()))onTune?.(chosen().id);
    showSound();showPlaying();
    clearInterval(watch);watch=setInterval(()=>{showPlaying();if(!carillon.playing)clearInterval(watch);},500);
  };
  choice.onchange=()=>{if(carillon.playing){carillon.stop();onTune?.('');}showPlaying();};
  // A pointer rings on press, not release, as a baton does. A key press on a focused baton
  // arrives as a click with no pointer (detail 0).
  const clavier=$('.clavier');
  clavier.addEventListener('pointerdown',e=>{
    const baton=e.target.closest('[data-bell]');
    if(!baton||e.button>0)return;
    ring(Number(baton.dataset.bell));
  });
  clavier.addEventListener('click',e=>{
    const baton=e.target.closest('[data-bell]');
    if(baton&&e.detail===0)ring(Number(baton.dataset.bell));
  });
  // The printed keys ring the bells wherever the focus is in the console, except in the tune list,
  // which reads letters as a search. Held keys do not repeat.
  dialog.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select'))return;
    const index=bellForKey(e.code);
    if(index<0)return;
    e.preventDefault();e.stopPropagation();
    if(!e.repeat)ring(index);
  });
  dialog.addEventListener('click',e=>{
    if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}
  });
  $('.carillon-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{clearInterval(watch);onClose?.();});
  // Where the browser can say what each key is called on this keyboard, the batons say it too.
  navigator.keyboard?.getLayoutMap?.().then(layout=>{
    for(const kbd of dialog.querySelectorAll('kbd[data-code]')){
      const name=layout.get(kbd.dataset.code);
      if(name&&name.trim()){kbd.textContent=name.toUpperCase();kbd.closest('button').setAttribute('aria-keyshortcuts',name.toUpperCase());}
    }
  }).catch(()=>{});
  showCredit();
  return {
    open() {
      showSound();showPlaying();
      if(!dialog.open)dialog.showModal();
      // The bourdon's baton takes the focus, so the keys work at once.
      $('[data-bell="0"]').focus({preventScroll:true});
    },
    close(){dialog.close();},
    get isOpen(){return dialog.open;},
    get tune(){return chosen();}
  };
}
