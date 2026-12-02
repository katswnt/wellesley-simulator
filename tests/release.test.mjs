import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {interiorsOpen} from '../dist/release.js';
import {buildings,showRoomChoices} from '../dist/room-directory.js';

// The directory dialog's controls, as far as showRoomChoices uses them.
function directoryDialog(){
  class Node{
    constructor(){this.children=[];this.hidden=false;this.disabled=false;this.textContent='';}
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(...nodes){this.children=nodes;this.chosen=undefined;}
    removeAttribute(name){delete this[name];}
  }
  class Select extends Node{
    get options(){return this.children.flatMap(node=>node.children.length?node.children:[node]);}
    get value(){return this.options.some(option=>option.value===this.chosen)?this.chosen:this.options[0]?.value;}
    set value(next){this.chosen=next;}
  }
  globalThis.Option=class extends Node{constructor(text,value){super();this.textContent=text;this.value=value;}};
  globalThis.document={createElement:()=>new Node()};
  const nodes={roomSearch:new Node(),roomBuilding:new Select(),roomPick:new Select()};
  for(const id of ['roomDirectoryStatus','roomSource','roomFacts','roomForm','visitRoom','visitDoor'])nodes[id]=new Node();
  nodes.roomSearch.labels=[new Node()];nodes.roomPick.labels=[new Node()];nodes.roomForm.hidden=true;
  return {nodes,container:{querySelector:selector=>nodes[selector.slice(1)]}};
}

test('with interiors closed, the directory finds a building and starts at its door',{skip:interiorsOpen&&'interiors are open'},()=>{
  const {nodes,container}=directoryDialog(),inside=[],outside=[];
  // Beebe's bedroom has its own Quad door. A hidden room choice must not redirect the start.
  showRoomChoices(container,{buildingId:'beebe-hall',roomId:'beebe-hall-bedroom-and-hall',
    onVisit:(...visit)=>inside.push(visit),onOutside:(building,room)=>outside.push([building.id,room])});
  for(const hidden of [nodes.roomPick,nodes.roomPick.labels[0],nodes.roomFacts,nodes.roomSource,nodes.visitRoom])assert.equal(hidden.hidden,true);
  assert.equal(nodes.roomForm.hidden,false);
  assert.equal(nodes.visitDoor.hidden,false);
  assert.equal(nodes.roomDirectoryStatus.textContent,'Interiors coming soon.');
  assert.equal(nodes.roomBuilding.options.length,buildings.length);
  assert.equal(nodes.roomBuilding.value,'beebe-hall');
  nodes.visitDoor.onclick();
  // Enter in the search field submits the form.
  nodes.roomForm.onsubmit({preventDefault(){}});
  nodes.roomSearch.value='PNW312';nodes.roomSearch.oninput();
  assert.deepEqual(nodes.roomBuilding.options.map(option=>option.value),['pendleton-west']);
  nodes.roomForm.onsubmit({preventDefault(){}});
  assert.deepEqual(outside,[['beebe-hall',undefined],['beebe-hall',undefined],['pendleton-west',undefined]]);
  assert.deepEqual(inside,[]);
  nodes.roomSearch.value='no such hall';nodes.roomSearch.oninput();
  assert.match(nodes.roomDirectoryStatus.textContent,/^No matching building/);
  assert.equal(nodes.visitDoor.disabled,true);
  nodes.roomForm.onsubmit({preventDefault(){}});
  assert.equal(outside.length,3);
});

test('each field-guide page notes closed interiors once, under its heading, and keeps its room links',async()=>{
  const notice='<p class="guide-notice">Interiors are coming soon. For now, room links open the building from outside.</p>';
  for(const slug of ['','residences/','learning-spaces/','societies/','structures/']){
    const page=await readFile(new URL('../dist/field-guide/'+slug+'index.html',import.meta.url),'utf8');
    const stale='/field-guide/'+slug+' is out of date. Run `npm run build` after changing interiorsOpen.';
    assert.equal(page.split(notice).length-1,interiorsOpen?0:1,stale);
    assert.equal(page.includes('</h1>'+notice),!interiorsOpen,stale);
    assert.match(page,/href="[^"]*\?inside=[\w-]+&amp;room=[\w-]+"/,slug);
  }
});
