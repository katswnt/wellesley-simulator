import assert from 'node:assert/strict';
import test from 'node:test';
import {openCharacter} from '../dist/character.js';
import {DEFAULT_LOOK} from '../dist/player.js';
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
      return {fillText(){},getImageData:(x,y,w,h)=>pixels(w,h),createImageData:pixels,putImageData:p=>{this.frame=p.data.slice();}};
    }
  }
  globalThis.document={body:new Element('body'),createElement:t=>new Element(t),activeElement:new Element('button')};
  globalThis.window={devicePixelRatio:1};globalThis.ResizeObserver=class{observe(){}disconnect(){}};
  globalThis.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  return {elements,values};
}

test('pre-game appearance controls render and persist the actual student on canvas without WebGL',async()=>{
  const {elements,values}=editorBrowser();
  const editor=openCharacter();
  await editor.ready;
  const first=elements.find(n=>n.tagName==='canvas'&&n.frame);
  assert.ok(first?.frame.some(pixel=>pixel>0));
  const member=elements.find(n=>n.textContent==='TZE member');assert.equal(member.attrs['aria-pressed'],'false');
  member.onclick();assert.equal(values.get('wellesley.society'),'tze');
  const original=first.frame;
  const tee=elements.find(n=>n.dataset.value==='tee');
  tee.onclick();
  assert.equal(tee.attrs['aria-pressed'],'true');
  assert.equal(values.get('wellesley.look'),DEFAULT_LOOK[0]+'t'+DEFAULT_LOOK.slice(2));
  assert.notDeepEqual(first.frame,original);
  const chosen=elements.find(n=>n.attrs['aria-label']==='Custom clothing colour');
  chosen.value='#547832';chosen.oninput();
  assert.equal(values.get('wellesley.look').slice(8),'547832');
  const beforeTurn=first.frame;
  elements.find(n=>n.attrs['aria-label']==='Rotate character right').onclick();
  assert.notDeepEqual(first.frame,beforeTurn);
  editor.close();
  let nextAppearance,closed=0;
  const next=openCharacter({game:{setAppearance:look=>{nextAppearance=look;}},onClose:()=>closed++});
  await next.ready;
  assert.equal(elements.filter(n=>n.dataset.value==='tee').at(-1).attrs['aria-pressed'],'true');
  elements.filter(n=>n.textContent==='Reset').at(-1).onclick();
  assert.equal(values.get('wellesley.look'),DEFAULT_LOOK);
  assert.equal(values.has('wellesley.society'),false);
  assert.equal(nextAppearance.color,'#285581');assert.equal(nextAppearance.top,'hoodie');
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
  assert.ok(elements.find(n=>n.textContent==='Hair style').parentElement.parentElement);
  editor.close();
});
