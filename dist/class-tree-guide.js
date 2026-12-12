import {classTrees,nearbyClassTree} from './class-trees.js';
import {currentClass} from './class-colours.js';

export function classTreeGuide({geo,prompt,showPanel,dialog,route,read}){
  const trees=classTrees(geo);
  const sources='https://www.wellesley.edu/news/a-digital-map-celebrates-a-wellesley-tradition-class-trees';
  let nearby=null;
  function show(tree=nearby){
    const selected=currentClass();
    tree??=trees.find(t=>t.year===selected?.year)??trees[0];
    if(!tree)return;
    showPanel('Class trees','<section class="tree-guide"><label>Find a class tree<select></select></label>'+
      '<article aria-live="polite"></article><p class="tree-notice" role="status"></p>'+
      '<button class="primary" type="button"></button>'+
      '<p>Each fall, Wellesley sophomores tie wishes to a tree. A stone marks their class year. '+
      'These '+trees.length+' trees match the <a target="_blank" rel="noreferrer" href="'+sources+'">Paulson class tree project</a>. '+
      'Stone positions are approximate.</p></section>');
    const guide=dialog.querySelector('.tree-guide');
    if(!guide)return;
    const select=guide.querySelector('select'),article=guide.querySelector('article');
    const notice=guide.querySelector('.tree-notice'),button=guide.querySelector('button');
    for(const t of trees)select.add(new Option(t.year+' · '+t.species,String(t.year)));
    function display(site){
      tree=site;select.value=String(site.year);notice.textContent='';
      const mine=site.year===selected?.year;
      const note=site.year===1890?' The inventory notes that this stone may have moved from its original tree.':'';
      article.innerHTML='<span class="class-tag" style="--class-ink:'+site.colour.hex+'">'+
        site.colour.name+' class'+(mine?' · Your year':'')+'</span>'+
        '<h3>'+site.species+'</h3><i>'+site.taxon+'</i>'+
        '<p>'+site.location+' · '+Math.round(site.height)+' m tall in the 2021 lidar survey.'+note+'</p>';
      button.textContent=site===nearby?'Back to the tree':'Directions to the '+site.year+' tree';
    }
    select.onchange=()=>display(trees.find(t=>t.year===Number(select.value)));
    button.onclick=()=>{
      if(tree===nearby||route(tree))dialog.close();
      else notice.textContent='No clear route from here. Try a nearby path.';
    };
    display(tree);
  }
  prompt.onclick=()=>{if(nearby)read?.();show();};
  const update=({x,z,swimming,airborne})=>{
    const next=swimming||airborne?null:nearbyClassTree(geo,x,z);
    if(next===nearby)return nearby;
    nearby=next;
    prompt.hidden=!nearby;
    if(nearby)prompt.textContent='Read the '+nearby.year+' class tree plaque';
    return nearby;
  };
  update.open=()=>show();
  return update;
}
