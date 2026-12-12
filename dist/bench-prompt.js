import {movementKeyLabel} from './movement-settings.js';

export function createBenchPrompt(button,hint,viewport,getGame){
  const label=button.querySelector('span'),key=button.querySelector('kbd');
  button.onclick=()=>{
    if(getGame()?.toggleSeat())viewport.focus({preventScroll:true});
  };
  return state=>{
    const game=getGame();
    const bench=state.active&&!state.celebrating&&(state.bench??game?.nearbyBench?.());
    if(button.hidden===Boolean(bench))button.hidden=!bench;
    if(!bench){if(hint.textContent)hint.textContent='';return;}
    const action=state.seated?'Stand up':'Sit';
    const code=movementKeyLabel(state.sitKey);
    const tip=state.seated?'':bench.name+' nearby. Choose Sit or press '+code+'.';
    if(hint.textContent!==tip)hint.textContent=tip;
    if(label.textContent!==action)label.textContent=action;
    if(key.textContent!==code){
      key.textContent=code;
      button.setAttribute('aria-keyshortcuts',code);
    }
    const description=action+' · '+bench.name;
    if(button.title!==description){
      button.title=description;
      button.setAttribute('aria-label',description);
    }
  };
}
