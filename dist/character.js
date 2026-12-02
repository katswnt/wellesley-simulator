import {isTzeMember,setTzeMember} from './society-affiliation.js';
import {interiorsOpen} from './release.js';
import {DEFAULT_LOOK,parseLook} from './player.js';

const hairColours=[
  ['#2a201b','Espresso'],['#111317','Black'],['#513925','Chestnut'],['#916034','Copper'],
  ['#bf9260','Honey'],['#e6cc92','Blond'],['#b9b4ae','Silver'],['#833e38','Auburn'],
  ['#b87c91','Rose'],['#4a6f91','Blue']
];
const topColours=[
  ['#285581','College blue'],['#f3efe6','Ivory'],['#232733','Ink'],['#777c83','Slate'],
  ['#2f6b4f','Pine'],['#9a3b47','Burgundy'],['#d9a93a','Gold'],['#bc714d','Clay'],
  ['#76588b','Violet'],['#87b3cd','Sky'],['#d69bb2','Rose']
];

const css=`
dialog.character-editor[open]{position:fixed;inset:0;margin:0;width:100vw;max-width:none;height:100dvh;max-height:none;padding:0;border:0;border-radius:0;overflow:hidden;display:grid;grid-template-columns:minmax(260px,340px) minmax(0,1fr);gap:clamp(18px,3vw,52px);align-items:center;padding:clamp(16px,3vw,40px);background:#1a2531;color:#f6eef2;font:300 15px/1.4 "Inter Light",Inter,Arial,sans-serif;box-shadow:none}
.character-editor::backdrop{background:#10151c}
.character-editor::before{content:"";position:absolute;inset:-4px;background:linear-gradient(90deg,#10142366,#10142300 65%),url(./assets/character-court.webp) center/cover no-repeat;filter:blur(2px);pointer-events:none}
.character-editor .ce-panel{position:relative;display:grid;gap:17px;max-height:100%;min-height:0;overflow:auto;overscroll-behavior:contain;padding:25px 24px 21px;background:rgb(6 8 20 / .56);backdrop-filter:blur(20px) saturate(1.15);border:1px solid rgb(246 238 242 / .2);border-radius:20px;color:#f6eef2}
.character-editor .ce-panel h2,.character-editor legend{margin:0;color:#f6eef2;font:300 12px/1.2 "Inter Light",Inter,Arial,sans-serif;letter-spacing:.22em;text-transform:uppercase}
.character-editor .ce-panel h2{font-size:15px;letter-spacing:.29em;margin-bottom:3px}
.character-editor fieldset{border:0;margin:0;padding:0;min-width:0}
.character-editor legend{opacity:.83;padding:0 0 9px}
.character-editor .ce-options,.character-editor .ce-footer{display:flex;gap:7px}
.character-editor .ce-options button,.character-editor .ce-footer button,.character-editor .ce-turn button{border:1px solid #f6eef254;border-radius:90px;min-height:38px;font:300 13px "Inter Light",Inter,Arial,sans-serif;color:#f6eef2;background:rgb(8 10 18 / .22);padding:0 14px;cursor:pointer}
.character-editor .ce-options button,.character-editor .ce-footer button{flex:1}
.character-editor .ce-options button[aria-pressed=true]{border-color:#f6eef2bc;background:#f6eef22a}
.character-editor .ce-colours{display:grid;grid-template-columns:repeat(6,minmax(20px,1fr));align-items:center;justify-items:center;gap:8px}
.character-editor .ce-chip,.character-editor .ce-custom{display:block;position:relative;width:min(100%,31px);height:auto;aspect-ratio:1;border:1px solid #f6eef26e;border-radius:50%;padding:0;margin:0;cursor:pointer}
.character-editor .ce-chip[aria-pressed=true],.character-editor .ce-custom.selected{outline:2px solid #fff;outline-offset:2px}
.character-editor .ce-custom{overflow:hidden;background:conic-gradient(#b19a91,#a698af,#84a4b1,#9baa8c,#b19a91);display:grid;place-items:center;color:#12202a;font:500 19px Arial,sans-serif}
.character-editor .ce-custom input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.character-editor .ce-custom:focus-within,.character-editor button:focus-visible{outline:2px solid white;outline-offset:3px}
.character-editor .ce-footer{padding-top:3px}.character-editor .ce-footer .ce-done{background:#f6eef2;color:#1b212c}
.character-editor .ce-display{position:relative;display:flex;flex-direction:column;align-items:center;height:min(84dvh,780px);min-width:0;min-height:0}
.character-editor .ce-stage{width:100%;height:100%;min-height:0;position:relative;isolation:isolate;touch-action:pan-y;cursor:grab}
.character-editor .ce-stage:active{cursor:grabbing}.character-editor .ce-stage canvas{display:block;width:100%;height:100%}
.character-editor .ce-turn{display:flex;gap:7px;align-items:center}
.character-editor .ce-turn button{min-width:40px;padding:4px;font-size:19px;background:rgb(6 8 20 / .54);backdrop-filter:blur(12px)}
.character-editor .ce-status{position:absolute;inset:50% 0 auto;text-align:center;color:white;text-shadow:0 1px 4px #13151d;font-size:14px}
@media(max-width:650px) and (orientation:portrait){
 dialog.character-editor[open]{grid-template-columns:1fr;grid-template-rows:minmax(0,.9fr) auto;align-content:stretch;gap:8px;padding:8px 10px max(10px,env(safe-area-inset-bottom))}
 .character-editor .ce-display{grid-row:1;height:100%}.character-editor .ce-panel{grid-row:2;max-height:53dvh;gap:12px;padding:16px 18px}
 .character-editor .ce-colours{grid-template-columns:repeat(12,minmax(0,1fr));gap:5px}.character-editor .ce-panel h2{margin:0;font-size:13px}
 .character-editor .ce-options button,.character-editor .ce-footer button{min-height:34px}.character-editor .ce-turn{position:absolute;right:8px;bottom:0}
}
@media(max-height:510px) and (orientation:landscape){
 dialog.character-editor[open]{grid-template-columns:minmax(245px,42%) minmax(0,1fr);padding:10px;gap:9px}
 .character-editor .ce-panel{gap:10px;padding:15px}.character-editor .ce-colours{grid-template-columns:repeat(12,1fr);gap:4px}.character-editor .ce-display{height:100%}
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
function appearance(encoded){
  const {sex,top,hair,color}=parseLook(encoded);
  return {style:sex==='f'?'ponytail':'short',top:top==='h'?'hoodie':'tee',hair,color};
}
function encode(a){
  return parseLook((a.style==='ponytail'?'f':'m')+(a.top==='hoodie'?'h':'t')+a.hair.slice(1)+a.color.slice(1)).str;
}
function stored(){
  try{return localStorage.getItem('wellesley.look');}catch{return null;}
}
let current=null;

export function openCharacter({game,onClose}={}){
  if(current?.dialog.open){current.dialog.focus();return current;}
  const previous=document.activeElement;
  let look=appearance(game?.state?.look??stored()), preview=null,closed=false;
  const dialog=el('dialog','character-editor'),style=el('style','',css);
  const panel=el('section','ce-panel'),heading=el('h2','','Character');
  heading.id='wellesley-character-title';dialog.setAttribute('aria-labelledby',heading.id);
  panel.append(heading);
  const display=el('section','ce-display'),stage=el('div','ce-stage'),status=el('span','ce-status','Loading character…');
  stage.setAttribute('aria-label','Student appearance preview');
  const turns=el('div','ce-turn'),left=button('↶'),right=button('↷');
  left.setAttribute('aria-label','Rotate character left');right.setAttribute('aria-label','Rotate character right');
  turns.append(left,right);display.append(stage,turns,status);
  const controls=[],pickers=[];
  function sync(){
    for(const control of controls)control.setAttribute('aria-pressed',String(look[control.dataset.key]===control.dataset.value));
    for(const {input,key,palette} of pickers){
      input.value=look[key];
      input.parentElement.classList.toggle('selected',!palette.some(([hex])=>hex===look[key]));
    }
  }
  function apply(next){
    if(closed)return;
    const encoded=encode(next);
    look=appearance(encoded);
    try{localStorage.setItem('wellesley.look',encoded);}catch{}
    game?.setAppearance?.({...look});
    preview?.setLook(encoded);sync();
  }
  function group(label,key,options,colours=false){
    const field=el('fieldset'),legend=el('legend','',label),items=el('div',colours?'ce-colours':'ce-options');
    for(const [value,name] of options){
      const b=button(colours?'':name,colours?'ce-chip':'');
      b.dataset.key=key;b.dataset.value=value;
      if(colours){b.style.backgroundColor=value;b.setAttribute('aria-label',label+' '+name);b.title=name;}
      b.onclick=()=>apply({...look,[key]:value});
      items.append(b);controls.push(b);
    }
    if(colours){
      const swatch=el('label','ce-custom','+'),input=el('input');
      input.type='color';input.setAttribute('aria-label','Custom '+label.toLowerCase());swatch.title='Custom '+label.toLowerCase();
      input.oninput=()=>apply({...look,[key]:input.value.toLowerCase()});
      swatch.append(input);items.append(swatch);pickers.push({input,key,palette:options});
    }
    field.append(legend,items);panel.append(field);
  }
  group('Hair style','style',[['short','Short'],['ponytail','Ponytail']]);
  group('Top','top',[['hoodie','Hoodie'],['tee','T-shirt']]);
  group('Hair colour','hair',hairColours,true);group('Clothing colour','color',topColours,true);
  const society=el('fieldset'),societyOptions=el('div','ce-options');
  const student=button('Unaffiliated'),member=button('TZE member');
  societyOptions.append(student,member);society.append(el('legend','','In-game society'),societyOptions);
  // Membership only changes the TZE interior.
  if(interiorsOpen)panel.append(society);
  function showSociety(){
    const active=isTzeMember();student.setAttribute('aria-pressed',String(!active));member.setAttribute('aria-pressed',String(active));
  }
  student.onclick=()=>{setTzeMember(false);showSociety();};
  member.onclick=()=>{setTzeMember(true);showSociety();};showSociety();
  const footer=el('div','ce-footer'),reset=button('Reset'),done=button('Done','ce-done');
  footer.append(reset,done);panel.append(footer);dialog.append(style,panel,display);document.body.append(dialog);
  function close(){
    if(closed)return;
    closed=true;current=null;preview?.dispose();
    if(dialog.open)dialog.close();dialog.remove();
    previous?.focus?.({preventScroll:true});onClose?.();
  }
  reset.onclick=()=>{setTzeMember(false);showSociety();apply(appearance(DEFAULT_LOOK));};done.onclick=close;
  left.onclick=()=>preview?.rotate(-Math.PI/5);right.onclick=()=>preview?.rotate(Math.PI/5);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.addEventListener('close',close);
  sync();dialog.showModal();done.focus({preventScroll:true});
  const ready=import('./character-preview.js').then(async({createCharacterPreview})=>{
    if(closed)return;
    const view=await createCharacterPreview(stage,encode(look));
    if(closed){view.dispose();return;}
    preview=view;preview.setLook(encode(look));status.hidden=true;
  }).catch(()=>{if(!closed){status.textContent='Preview unavailable';turns.hidden=true;}});
  current={dialog,close,ready};return current;
}
