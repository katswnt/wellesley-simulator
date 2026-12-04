import {skinTones,hairColours,coatColours,hatColours,legColours,shoeColours,bagColours} from './explorer-outfit.js';

const palettes={skin:skinTones,hair:hairColours,coat:coatColours,hat:hatColours,legs:legColours,shoes:shoeColours,bag:bagColours};

// Both the outfitting desk and the walking menu use these presets and the same custom picker.
export function outfitColours(label,key,value,onChange){
  const field=document.createElement('fieldset'),legend=document.createElement('legend');
  field.className='outfit-colours';legend.textContent=label;
  const swatches=document.createElement('div');
  swatches.className='od-swatches';
  const own=document.createElement('label'),input=document.createElement('input');
  own.className='od-own';own.textContent='Or mix your own';input.type='color';
  input.setAttribute('aria-label','Your own '+label.toLowerCase().replace(/ colour$/,'')+' colour');
  const buttons=palettes[key].map(([colour,name])=>{
    const button=document.createElement('button');
    button.type='button';button.className='od-swatch';button.title=name;
    button.dataset.key=key;button.dataset.value=colour;button.style.backgroundColor=colour;
    button.setAttribute('aria-label',label+': '+name);
    button.onclick=()=>select(colour);swatches.append(button);return button;
  });
  function setValue(colour){
    input.value=colour;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.value===colour));
  }
  function select(colour){setValue(colour);onChange(colour);}
  input.oninput=()=>select(input.value);
  own.append(input);field.append(legend,swatches,own);setValue(value);
  return {field,setValue};
}
