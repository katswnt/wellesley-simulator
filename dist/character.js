import {isTzeMember,setTzeMember} from './society-affiliation.js';
import {interiorsOpen} from './release.js';
import {cleanOutfit,loadOutfit,saveOutfit,defaultOutfit,skinTones,coatColours,hatColours,hairColours,legColours,shoeColours,bagColours,builds,seasons,hairStyles} from './explorer-outfit.js';

// The outfitting desk: a paper card in the campus map's ink and type, with the
// figure on the left and one labelled row of swatches per garment on the right.
const css=`
dialog.outfit-desk[open]{position:fixed;inset:0;margin:0;width:100vw;max-width:none;height:100dvh;max-height:none;border:0;padding:clamp(8px,2.4vw,30px);display:grid;place-items:center;overflow:hidden;background:#e7e1cd url(./assets/paper.png);color:#0f3d8c;font:400 15px/1.4 "DM Sans",Arial,sans-serif}
.outfit-desk::backdrop{background:#e7e1cd}
.outfit-desk .od-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(290px,390px);grid-template-rows:auto minmax(0,1fr) auto;width:min(100%,960px);height:min(100%,690px);background:#f8f5e9;border:2px solid #0f3d8c;box-shadow:7px 7px 0 #0f3d8c2e;overflow:hidden}
.outfit-desk .od-head{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;padding:13px 20px 9px;border-bottom:1px solid #cdc9b8}
.outfit-desk h2{margin:0;font:400 28px/1.1 Baskervville,Georgia,serif;color:#0f3d8c}
.outfit-desk .od-head p{margin:0;font-size:13px;font-weight:400;color:#4a5f8f}
.outfit-desk .od-view{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;border-right:1px solid #cdc9b8;background:linear-gradient(#f8f5e9,#efe9d6)}
.outfit-desk .od-stage{flex:1;min-height:0;position:relative;touch-action:pan-y;cursor:grab}
.outfit-desk .od-stage canvas{display:block;width:100%;height:100%}
.outfit-desk .od-turn{display:flex;justify-content:center;gap:8px;padding:8px 10px 12px}
.outfit-desk .od-status{position:absolute;inset:45% 0 auto;text-align:center;font-style:italic;font-family:Baskervville,Georgia,serif}
.outfit-desk .od-form{display:grid;gap:15px;align-content:start;min-height:0;overflow:auto;overscroll-behavior:contain;padding:15px 18px 18px}
.outfit-desk fieldset{border:0;margin:0;padding:0;min-width:0}
.outfit-desk legend{padding:0 0 7px;font-size:12px;font-weight:700;letter-spacing:.07em;text-transform:uppercase}
.outfit-desk button{min-height:40px;padding:0 14px;border:1px solid #0f3d8c;border-radius:3px;background:#f8f5e9;color:#0f3d8c;font:500 14px "DM Sans",Arial,sans-serif;cursor:pointer}
.outfit-desk button[aria-pressed=true]{background:#0f3d8c;color:#f8f5e9}
.outfit-desk .od-swatches{display:grid;grid-template-columns:repeat(auto-fill,minmax(38px,1fr));gap:7px}
.outfit-desk .od-swatch{min-height:38px;padding:0;aspect-ratio:1}
.outfit-desk .od-swatch[aria-pressed=true]{box-shadow:0 0 0 2px #f8f5e9,0 0 0 4px #0f3d8c}
.outfit-desk .od-own{display:flex;align-items:center;gap:9px;margin-top:9px;font:400 13px "DM Sans",Arial,sans-serif;letter-spacing:0;text-transform:none}
.outfit-desk .od-own input{width:46px;height:32px;padding:0;border:1px solid #0f3d8c;border-radius:3px;background:#f8f5e9;cursor:pointer}
.outfit-desk .od-pair{display:flex;gap:7px}.outfit-desk .od-pair button{flex:1}
.outfit-desk .od-pair [data-key=hairStyle]{padding-inline:6px}
.outfit-desk .od-foot{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 18px;background:#0f3d8c}
.outfit-desk .od-foot button{background:transparent;border-color:#f8f5e9;color:#f8f5e9}
.outfit-desk .od-foot .od-done{min-width:128px;background:#f8f5e9;color:#0f3d8c}
.outfit-desk button:focus-visible,.outfit-desk input:focus-visible{outline:3px solid #a64a31;outline-offset:2px}
@media(max-width:700px){
 dialog.outfit-desk[open]{padding:0}
 .outfit-desk .od-card{grid-template-columns:1fr;grid-template-rows:auto minmax(150px,33dvh) minmax(0,1fr) auto;width:100%;height:100%;border-width:0;box-shadow:none}
 .outfit-desk .od-head{padding:max(10px,env(safe-area-inset-top)) 16px 8px}.outfit-desk h2{font-size:23px}
 .outfit-desk .od-view{border-right:0;border-bottom:1px solid #cdc9b8}.outfit-desk .od-turn{position:absolute;right:8px;bottom:0;padding:8px 0}
 .outfit-desk .od-form{padding:13px 16px 16px}.outfit-desk .od-foot{padding:10px 16px max(10px,env(safe-area-inset-bottom))}
}
@media(max-height:520px) and (orientation:landscape){
 dialog.outfit-desk[open]{padding:0}.outfit-desk .od-card{width:100%;height:100%;border-width:0;box-shadow:none}
 .outfit-desk .od-head{padding:7px 16px 5px}.outfit-desk h2{font-size:21px}.outfit-desk .od-foot{padding:7px 16px}
}
`;

function el(tag,className,text){
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(text!==undefined)node.textContent=text;
  return node;
}
function button(label,cls=''){
  const b=el('button',cls,label);b.type='button';return b;
}
let current=null;

export function openCharacter({game,onClose}={}){
  if(current?.dialog.open){current.dialog.focus();return current;}
  const previous=document.activeElement;
  let outfit=cleanOutfit(game?.state?.outfit??loadOutfit()),preview=null,closed=false;
  const dialog=el('dialog','outfit-desk'),style=el('style','',css),card=el('section','od-card');
  const head=el('div','od-head'),heading=el('h2','','Dress your explorer');
  heading.id='wellesley-outfit-title';dialog.setAttribute('aria-labelledby',heading.id);
  head.append(heading,el('p','','Choose a build, clothes for the weather, and any colour you like for each piece.'));
  const view=el('div','od-view'),stage=el('div','od-stage'),status=el('span','od-status','Fetching the coat…');
  stage.setAttribute('aria-label','Explorer preview');
  const turns=el('div','od-turn'),left=button('← Turn'),right=button('Turn →');
  left.setAttribute('aria-label','Turn the explorer to the left');right.setAttribute('aria-label','Turn the explorer to the right');
  turns.append(left,right);view.append(stage,turns,status);
  const form=el('div','od-form'),controls=[],pickers=[];
  function sync(){
    for(const control of controls)control.setAttribute('aria-pressed',String(String(outfit[control.dataset.key])===control.dataset.value));
    for(const {input,key} of pickers)input.value=outfit[key];
  }
  function apply(changes){
    if(closed)return;
    outfit=saveOutfit(changes,outfit);
    game?.setAppearance?.({...outfit});
    preview?.setOutfit(outfit);sync();
  }
  function choice(b,key,value){
    b.dataset.key=key;b.dataset.value=String(value);
    b.onclick=()=>apply({[key]:value});controls.push(b);return b;
  }
  function swatches(label,key,palette,own=true){
    const field=el('fieldset'),items=el('div','od-swatches');
    for(const [colour,name] of palette){
      const b=choice(button('','od-swatch'),key,colour);
      b.style.backgroundColor=colour;b.setAttribute('aria-label',label+': '+name);b.title=name;
      items.append(b);
    }
    field.append(el('legend','',label),items);
    if(own){
      const row=el('label','od-own','Or mix your own'),input=el('input');
      input.type='color';input.setAttribute('aria-label','Your own '+label.toLowerCase()+' colour');
      input.oninput=()=>apply({[key]:input.value});
      row.append(input);field.append(row);pickers.push({input,key});
    }
    form.append(field);
  }
  // One row of buttons for a choice that changes the figure's shape.
  function options(label,key,list){
    const field=el('fieldset'),row=el('div','od-pair');
    for(const [value,name] of list)row.append(choice(button(name),key,value));
    field.append(el('legend','',label),row);form.append(field);
  }
  options('Build','build',builds);options('Dressed for','season',seasons);
  swatches('Skin tone','skin',skinTones);
  options('Hair style','hairStyle',hairStyles);swatches('Hair','hair',hairColours);
  swatches('Coat or top','coat',coatColours);swatches('Hat and scarf','hat',hatColours);
  swatches('Trousers or shorts','legs',legColours);swatches('Boots or shoes','shoes',shoeColours);
  swatches('Backpack colour','bag',bagColours);
  const carry=el('fieldset'),carried=el('div','od-pair');
  carried.append(choice(button('Carry it'),'pack',true),choice(button('Leave it behind'),'pack',false));
  carry.append(el('legend','','Backpack'),carried);form.append(carry);
  const society=el('fieldset'),societyOptions=el('div','od-pair');
  const student=button('Unaffiliated'),member=button('TZE member');
  societyOptions.append(student,member);society.append(el('legend','','In-game society'),societyOptions);
  // Membership only changes the TZE interior.
  if(interiorsOpen)form.append(society);
  function showSociety(){
    const active=isTzeMember();student.setAttribute('aria-pressed',String(!active));member.setAttribute('aria-pressed',String(active));
  }
  student.onclick=()=>{setTzeMember(false);showSociety();};
  member.onclick=()=>{setTzeMember(true);showSociety();};showSociety();
  const foot=el('div','od-foot'),reset=button('Start over'),done=button('Done','od-done');
  foot.append(reset,done);card.append(head,view,form,foot);dialog.append(style,card);document.body.append(dialog);
  function close(){
    if(closed)return;
    closed=true;current=null;preview?.dispose();
    if(dialog.open)dialog.close();dialog.remove();
    previous?.focus?.({preventScroll:true});onClose?.();
  }
  reset.onclick=()=>{setTzeMember(false);showSociety();apply({...defaultOutfit});};done.onclick=close;
  left.onclick=()=>preview?.rotate(-Math.PI/5);right.onclick=()=>preview?.rotate(Math.PI/5);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.addEventListener('close',close);
  sync();dialog.showModal();done.focus({preventScroll:true});
  const ready=import('./character-preview.js').then(async({createCharacterPreview})=>{
    if(closed)return;
    const made=await createCharacterPreview(stage,outfit);
    if(closed){made.dispose();return;}
    preview=made;preview.setOutfit(outfit);status.hidden=true;
  }).catch(()=>{if(!closed){status.textContent='Preview unavailable';turns.hidden=true;}});
  current={dialog,close,ready};return current;
}
