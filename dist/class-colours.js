// The four-year cycle agrees with the Paulson class-tree inventory and
// the College's incoming classes through 2030. See DATA-SOURCES.md.
const colours=[
  ['Red','#c60c30'],['Green','#6cb33f'],['Purple','#522398'],['Yellow','#fcd450']
];
export function classColour(year){
  if(!Number.isInteger(year)||year<1879||year>2030)return null;
  const [name,hex]=colours[year%4];
  return {year,name,hex};
}

// The year stays on this device. Only the garment colour is part of the
// explorer outfit sent to other visitors. Keep its original dye for undo.
const key='wellesley.classColour';
const garments=[['coat','Coat or top'],['shoes','Footwear']];
let session;
function preference(){
  let saved=session;
  if(saved===undefined)try{saved=JSON.parse(localStorage.getItem(key));}catch{}
  if(!classColour(saved?.year)||!garments.some(([id])=>id===saved.piece)
    ||!/^#[a-f0-9]{6}$/.test(saved.original))return null;
  return saved;
}
function remember(value){
  try{
    if(value)localStorage.setItem(key,JSON.stringify(value));
    else localStorage.removeItem(key);
    session=undefined;
  }catch{session=value;}
}
export const currentClass=()=>classColour(preference()?.year);

export function classPicker(form,readOutfit,apply){
  const element=(tag,text)=>{
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    return node;
  };
  const field=element('fieldset'),legend=element('legend','Class colour');
  field.className='class-colours';
  const chip=element('span'),clear=element('button','Clear');
  chip.setAttribute('aria-hidden','true');legend.append(chip);
  clear.type='button';clear.setAttribute('aria-label','Clear class colour');
  field.append(legend);
  function select(label,choices){
    const input=element('select');input.setAttribute('aria-label',label);
    for(const [value,name] of choices){
      const option=element('option',name);option.value=String(value);input.append(option);
    }
    field.append(input);return input;
  }
  const choices=[['','No class year']];
  for(let y=2030;y>=1879;y--)choices.push([y,y+' · '+classColour(y).name]);
  const year=select('Class year',choices),piece=select('Wear class colour on',garments);
  field.append(clear);form.append(field);
  function sync(){
    const saved=preference(),colour=classColour(saved?.year);
    year.value=colour?String(colour.year):'';
    piece.value=saved?.piece??'coat';
    clear.hidden=piece.hidden=chip.hidden=!colour;
    chip.style.backgroundColor=colour?.hex??'transparent';
  }
  function choose(){
    const saved=preference(),next=classColour(Number(year.value));
    const change=saved?{[saved.piece]:saved.original}:{};
    if(next){
      const id=piece.value;
      const original=change[id]??readOutfit()[id];
      remember({year:next.year,piece:id,original});
      change[id]=next.hex;
    }else remember(null);
    apply(change);sync();
  }
  year.onchange=piece.onchange=choose;
  clear.onclick=()=>{year.value='';choose();year.focus();};
  sync();
  return {
    // A custom swatch on the class garment replaces its class colour.
    custom(id){
      if(preference()?.piece===id){remember(null);sync();}
    },
    snapshot:preference,
    restore(saved){remember(saved);sync();}
  };
}
