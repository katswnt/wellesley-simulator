import assert from 'node:assert/strict';
import test from 'node:test';
import {openCharacter} from '../dist/character.js';
import {defaultOutfit,skinTones,outfitKey,cleanOutfit,loadOutfit,saveOutfit} from '../dist/explorer-outfit.js';
import {interiorsOpen} from '../dist/release.js';

function editorBrowser() {
  const values=new Map(),elements=[];
  const pixels=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)});
  class Element extends EventTarget {
    constructor(tag) {
      super();this.tagName=tag;this.children=[];this.attrs={};this.style={};this.dataset={};
      this.classList={toggle(){}};this.clientWidth=110;this.clientHeight=150;elements.push(this);
    }
    append(...items){for(const item of items){item.parentElement=this;this.children.push(item);}}
    remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(e=>e!==this);}
    replaceWith(next){this.parentElement.append(next);this.remove();}
    focus(){document.activeElement=this;}
    setAttribute(name,value){this.attrs[name]=String(value);}
    showModal(){this.open=true;}
    close(){this.open=false;this.dispatchEvent(new Event('close'));}
    getContext(type) {
      if(type!=='2d')return null;
      return {createImageData:pixels,putImageData:p=>{this.frame=p.data.slice();}};
    }
  }
  globalThis.document={body:new Element('body'),createElement:t=>new Element(t),activeElement:new Element('button')};
  globalThis.window={devicePixelRatio:1};globalThis.ResizeObserver=class{observe(){}disconnect(){}};
  globalThis.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  const saved=()=>JSON.parse(values.get(outfitKey));
  const pick=(key,value)=>elements.filter(n=>n.dataset.key===key&&n.dataset.value===String(value)).at(-1);
  return {elements,values,saved,pick};
}

test('the outfit is a small validated object: any colour for any piece, with ten suggested skin tones',()=>{
  editorBrowser();
  assert.deepEqual(Object.keys(defaultOutfit).sort(),['bag','build','coat','hair','hairStyle','hat','legs','pack','season','shoes','skin']);
  assert.equal(skinTones.length,10);
  const light=skinTones.map(([hex])=>parseInt(hex.slice(1,3),16)+parseInt(hex.slice(3,5),16)+parseInt(hex.slice(5),16));
  for(let i=1;i<light.length;i++)assert.ok(light[i]<light[i-1],'each tone is darker than the one before');
  for(const [hex] of skinTones){
    const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    assert.ok(r>g&&g>b,'tones stay in the natural range');
  }
  assert.deepEqual(cleanOutfit(null),defaultOutfit);
  assert.deepEqual(cleanOutfit('fh2a201b285581'),defaultOutfit);
  // Skin, hair and every garment take any colour; a shape has to be one of the listed choices.
  assert.deepEqual(cleanOutfit({coat:'#ABCDEF',hat:'red',skin:'#00ff00',legs:'#112233',shoes:'#445566',bag:'#778899',build:'masculine',season:'summer',hairStyle:'long',pack:0,extra:1}),
    {...defaultOutfit,coat:'#abcdef',skin:'#00ff00',legs:'#112233',shoes:'#445566',bag:'#778899',build:'masculine',hairStyle:'long'});
  assert.deepEqual(saveOutfit({pack:false,skin:skinTones[9][0]}),{...defaultOutfit,pack:false,skin:skinTones[9][0]});
  assert.deepEqual(loadOutfit(),{...defaultOutfit,pack:false,skin:skinTones[9][0]});
});

test('a look saved by the earlier character format is neither read nor rewritten',()=>{
  const {values}=editorBrowser();
  values.set('wellesley.look','mt403122993322');
  assert.deepEqual(loadOutfit(),defaultOutfit);
  values.set(outfitKey,'not json');
  assert.deepEqual(loadOutfit(),defaultOutfit);
  assert.equal(values.get('wellesley.look'),'mt403122993322');
});

test('the outfitting desk redraws and stores each choice on canvas without WebGL',async()=>{
  const {elements,values,saved,pick}=editorBrowser();
  const editor=openCharacter();
  await editor.ready;
  const canvas=elements.find(n=>n.tagName==='canvas'&&n.frame);
  assert.ok(canvas?.frame.some(pixel=>pixel>0));
  assert.equal(pick('coat',defaultOutfit.coat).attrs['aria-pressed'],'true');
  const member=elements.find(n=>n.textContent==='TZE member');assert.equal(member.attrs['aria-pressed'],'false');
  member.onclick();assert.equal(values.get('wellesley.society'),'tze');
  let before=canvas.frame;
  const brick=pick('coat','#7a2e2a');
  assert.equal(brick.attrs['aria-label'],'Coat or top: Brick');
  brick.onclick();
  assert.equal(brick.attrs['aria-pressed'],'true');assert.equal(pick('coat',defaultOutfit.coat).attrs['aria-pressed'],'false');
  assert.deepEqual(saved(),{...defaultOutfit,coat:'#7a2e2a'});
  assert.notDeepEqual(canvas.frame,before);before=canvas.frame;
  pick('skin',skinTones[8][0]).onclick();
  assert.equal(saved().skin,skinTones[8][0]);assert.notDeepEqual(canvas.frame,before);before=canvas.frame;
  // The backpack is on the back, so turn the explorer round before taking it off.
  for(let i=0;i<3;i++)elements.find(n=>n.attrs['aria-label']==='Turn the explorer to the right').onclick();
  before=canvas.frame;
  pick('pack',false).onclick();
  assert.equal(saved().pack,false);assert.equal(pick('pack',false).attrs['aria-pressed'],'true');
  assert.notDeepEqual(canvas.frame,before);before=canvas.frame;
  const own=elements.find(n=>n.attrs['aria-label']==='Your own hat and scarf colour');
  own.value='#547832';own.oninput();
  assert.equal(saved().hat,'#547832');assert.notDeepEqual(canvas.frame,before);before=canvas.frame;
  const ownSkin=elements.find(n=>n.attrs['aria-label']==='Your own skin tone colour');
  ownSkin.value='#9a6b4f';ownSkin.oninput();
  assert.equal(saved().skin,'#9a6b4f');assert.notDeepEqual(canvas.frame,before);before=canvas.frame;
  for(const [key,value] of [['build','masculine'],['season','warm'],['hairStyle','short'],['hairStyle','bun']]){
    pick(key,value).onclick();
    assert.equal(saved()[key],value);assert.equal(pick(key,value).attrs['aria-pressed'],'true');
    assert.notDeepEqual(canvas.frame,before,key+' redraws the figure');before=canvas.frame;
  }
  elements.find(n=>n.attrs['aria-label']==='Turn the explorer to the right').onclick();
  assert.notDeepEqual(canvas.frame,before);
  assert.equal(values.has('wellesley.look'),false);
  editor.close();
  let nextAppearance,closed=0;
  const next=openCharacter({game:{setAppearance:outfit=>{nextAppearance=outfit;}},onClose:()=>closed++});
  await next.ready;
  assert.equal(pick('hairStyle','bun').attrs['aria-pressed'],'true');
  assert.equal(pick('coat','#7a2e2a').attrs['aria-pressed'],'true');
  assert.equal(pick('pack',false).attrs['aria-pressed'],'true');
  const previous=saved(),reset=elements.filter(n=>n.textContent==='Start over').at(-1);
  reset.onclick();
  assert.deepEqual(saved(),defaultOutfit);
  assert.equal(values.has('wellesley.society'),false);
  assert.deepEqual(nextAppearance,defaultOutfit);
  assert.equal(reset.textContent,'Undo reset');
  reset.onclick();
  assert.deepEqual(saved(),previous);
  assert.deepEqual(nextAppearance,previous);
  assert.equal(values.get('wellesley.society'),'tze');
  next.dialog.dispatchEvent(new Event('cancel',{cancelable:true}));
  next.close();assert.equal(closed,1);assert.equal(document.body.children.length,0);
});

test('closing during the lazy preview import releases the modal and restores focus',async()=>{
  editorBrowser();
  const trigger=document.activeElement;
  const editor=openCharacter();
  assert.equal(openCharacter(),editor);
  editor.close();await editor.ready;
  assert.equal(document.activeElement,trigger);
  assert.equal(document.body.children.length,0);
});

test('the in-game society choice is offered only while interiors are open',async()=>{
  const {elements}=editorBrowser();
  const editor=openCharacter();
  await editor.ready;
  const society=elements.find(n=>n.textContent==='In-game society').parentElement;
  assert.equal(society.tagName,'fieldset');
  assert.equal(Boolean(society.parentElement),interiorsOpen);
  assert.ok(elements.find(n=>n.textContent==='Skin tone').parentElement.parentElement);
  editor.close();
});

test('class colours restore custom clothes across years, garments, resets and visits',async()=>{
  const {classColour,currentClass}=await import('../dist/class-colours.js');
  for(const [year,name] of [[1879,'Yellow'],[1914,'Purple'],[1949,'Green'],[1952,'Red'],
    [2027,'Yellow'],[2028,'Red'],[2029,'Green'],[2030,'Purple']])assert.equal(classColour(year).name,name);
  for(const bad of [1878,2031,2026.5,null,'2028',NaN])assert.equal(classColour(bad),null);
  const {elements,values,saved,pick}=editorBrowser();
  values.set('wellesley.classColour','{"year":2028,"piece":"skin","original":"#555555"}');
  assert.equal(currentClass(),null);
  const original={coat:'#594f8e',shoes:'#72a850'};
  saveOutfit(original);
  let desk=openCharacter();
  const control=label=>elements.findLast(e=>e.attrs['aria-label']===label);
  const choose=(label,value)=>{const el=control(label);el.value=value;el.onchange();};
  choose('Class year','2027');choose('Class year','2029');
  assert.deepEqual(currentClass(),{year:2029,name:'Green',hex:'#6cb33f'});
  assert.equal(saved().coat,currentClass().hex);
  assert.equal(saved().year,undefined);
  choose('Wear class colour on','shoes');
  assert.equal(saved().coat,original.coat);
  assert.equal(saved().shoes,currentClass().hex);
  const reset=elements.find(e=>e.textContent==='Start over');
  reset.onclick();assert.equal(currentClass(),null);
  reset.onclick();assert.equal(currentClass().year,2029);
  desk.close();desk=openCharacter();
  assert.equal(control('Class year').value,'2029');
  control('Clear class colour').onclick();
  assert.equal(currentClass(),null);assert.equal(saved().shoes,original.shoes);
  choose('Class year','2028');
  pick('coat','#7a2e2a').onclick();
  assert.equal(currentClass(),null);assert.equal(saved().coat,'#7a2e2a');
  desk.close();
});
