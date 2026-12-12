import {classTreeRecord} from './class-trees.js';
import {mirrorPondCherry} from './botanic-beds.js';

// The canopy series and the independently recorded Mirror Pond specimen
// retain their respective position and height evidence.
const college='https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/';
const sources={
  town:{
    name:'Wellesley Park & Tree',
    url:'https://services6.arcgis.com/f6G5SbcwuEVmR1CW/arcgis/rest/services/OpenDataLayers2/FeatureServer/0',
    position:'Surveyed stem matched to a nearby crown.'
  },
  garden:{
    name:'Wellesley College Botanic Gardens',
    url:college+'WCBG_Map_26Oct2022_WFL1/FeatureServer/13',
    position:'Approximate crown position matched to the 2022 garden inventory.'
  },
  class:{
    name:'Paulson Class Tree Project',
    url:college+'PaulsonClassTreeSpring2023Update/FeatureServer/0',
    position:'Approximate crown position matched to the 2023 class-tree inventory.'
  }
};

export function inventoryTrees(geo) {
  const records=Object.entries(geo.treeInventory||{}).map(([index,[source,id,taxon]])=>{
    const [x,z,height]=geo.trees[index],survey=sources[source];
    const info=source==='class'?classTreeRecord(id):null;
    return {x,z,height,name:geo.treeTaxa[taxon],id,source,sourceName:survey.name,
      url:survey.url+'/'+(info?.record??id),position:survey.position,
      ...(info&&{classYear:info.year,colour:info.colour,visitUrl:info.visitUrl,species:info.species})};
  });
  const cherry=mirrorPondCherry;
  if(geo.landmarks?.some(l=>l.id==='botanic-gardens')){
    records.push({x:cherry.x,z:cherry.z,height:cherry.height,name:cherry.name,id:753,
      source:'garden-stem',sourceName:sources.garden.name,url:cherry.source,
      position:'The Botanic Gardens mapped this trunk in August 2022.',
      heightNote:'Modeled height '+cherry.height+' m, based on nearby 2021 lidar returns.',
      visitUrl:'?visit='+cherry.id+'&light=day'});
  }
  return records.sort((a,b)=>a.name.localeCompare(b.name)||a.source.localeCompare(b.source)||a.id-b.id);
}

export function nearestTree(trees,x,z,limit=Infinity) {
  let nearest=null,distance=limit;
  for(const tree of trees) {
    const d=Math.hypot(tree.x-x,tree.z-z);
    if(d<distance){distance=d;nearest=tree;}
  }
  return nearest;
}

export function drawTreeLayer(ctx,trees,selected,screen,width,height) {
  // Draw the selection last so that it remains visible in dense collections.
  const dot=(tree,chosen)=>{
    const [x,y]=screen(tree.x,tree.z);
    if(x<-8||y<-8||x>width+8||y>height+8)return;
    ctx.beginPath();ctx.arc(x,y,chosen?6:3.5,0,Math.PI*2);
    ctx.fillStyle=tree.colour?.hex??(chosen?'#12473a':'#28784e');ctx.strokeStyle='#fffdf0';ctx.lineWidth=chosen?2:1;
    ctx.fill();ctx.stroke();
    if(chosen){ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.strokeStyle='#12473a';ctx.lineWidth=2;ctx.stroke();}
  };
  for(const tree of trees)if(tree!==selected)dot(tree,false);
  if(selected)dot(selected,true);
}
