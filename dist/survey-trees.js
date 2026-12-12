// A taxon is available only where a field inventory and a laser-detected crown agree.
// Other trees follow their observed profile, spread and orientation, and are taken
// for evergreen where the state's land cover maps evergreen canopy.
import {blossomAt,dayOf,foliageAt} from './season.js';

const evergreenSpire={form:'spire',colors:['#416d54','#4b7258','#527458'],evergreen:true};
// Autumn colour by kind. A crown takes several of its colours at once.
const autumn={
  maple:['#c9482b','#dc6a2a','#e38a30','#b93c2c','#e6a23a'],
  scarlet:['#b3322a','#c8402b','#a82c2e'],
  oak:['#9c5a32','#8b4f2e','#a9673a','#7f4a2d'],
  yellow:['#e2bf45','#e9cb54','#d8b23c'],
  bronze:['#b27c3b','#a56f34','#bd8a45'],
  gold:['#d99a34','#e0a83c','#cf8a30'],
  larch:['#d3a43d','#c9963a','#dcb04a'],
  dawn:['#b0683a','#a45c34','#bb7742']
};
// What an untagged broadleaf turns: a New England wood is part maple, part oak,
// and part birch, ash and hickory, so the unknown trees are shared out that way.
const mixedWood=[[.30,'maple',0],[.55,'oak',9],[.80,'yellow',-3],[.90,'bronze',6],[1,'gold',0]];
// Flowering weeks as the first and last day of bloom, then the petals.
const blossoms=[
  [/^prunus .*okame/,[dayOf(3,30),dayOf(4,16)],['#e9a2bd','#e3b0c6'],.9],
  [/^prunus/,[dayOf(4,17),dayOf(5,7)],['#f3cedb','#f7dfe7','#eebccd'],.9],
  [/^malus/,[dayOf(4,22),dayOf(5,12)],['#efbfcd','#f7e5ea','#e79cb2'],.9],
  [/^magnolia acuminata/,[dayOf(5,20),dayOf(6,4)],['#c9d184'],.3],
  [/^magnolia/,[dayOf(4,12),dayOf(5,3)],['#f2dce2','#e9c2d1','#f6ecec'],.9],
  [/^(pyrus|amelanchier)/,[dayOf(4,14),dayOf(4,30)],['#f4f1e8'],.85],
  [/^cercis/,[dayOf(4,25),dayOf(5,11)],['#cd7fb2','#d593bf'],.85],
  [/^cornus/,[dayOf(5,2),dayOf(5,22)],['#f3efe2','#eec7d0'],.7],
  [/^halesia/,[dayOf(5,4),dayOf(5,20)],['#f1efe6'],.55],
  [/^aesculus/,[dayOf(5,10),dayOf(5,26)],['#f0ead6'],.45],
  [/^(cladrastis|robinia)/,[dayOf(5,24),dayOf(6,10)],['#efeede'],.5],
  [/^catalpa/,[dayOf(6,10),dayOf(6,26)],['#f0eee2'],.45]
];
const broadleaf=(colors,turn,more={})=>({form:'spreading',colors,autumn:autumn[turn],...more});
export function treeAppearance(taxon='',taper=.8,evergreenHere=false) {
  const genus=taxon.split(' ',1)[0].toLowerCase(),name=taxon.toLowerCase();
  const flower=blossoms.find(([match])=>match.test(name));
  const blossom=flower?{days:flower[1],colors:flower[2],cover:flower[3]}:null;
  if(genus==='pinus')return {form:'pine',colors:['#52785e','#567751','#5f7d5a'],evergreen:true};
  if(['picea','abies','tsuga','chamaecyparis','juniperus','pseudotsuga','thuja','taxus','cedrus','ilex'].includes(genus))
    return evergreenSpire;
  // Larch, golden larch, dawn redwood and bald cypress are conifers that drop their needles.
  if(['larix','pseudolarix','metasequoia','taxodium'].includes(genus))
    return {form:'spire',colors:['#728d50','#7d965c','#77935a'],autumn:autumn[genus==='metasequoia'||genus==='taxodium'?'dawn':'larch'],late:4,twig:'#94795a'};
  // A weeping willow keeps its leaves late and shows golden whips all winter.
  if(genus==='salix'||/pendula|tristis|weeping/.test(name))
    return {form:'weeping',colors:['#899c5c','#879d63','#859a62'],autumn:autumn[genus==='fagus'?'bronze':'yellow'],
      late:genus==='salix'?12:5,early:genus==='salix'?-8:0,twig:genus==='salix'?'#b89b4f':undefined,holds:genus==='fagus'?.22:0,blossom};
  if(genus==='acer')
    return broadleaf(['#63834a','#779352','#678a53','#769455'],/platanoides|saccharinum|nigrum/.test(name)?'yellow':'maple',
      {late:/platanoides/.test(name)?10:/rubrum|freemani/.test(name)?-6:0,twig:/rubrum|freemani/.test(name)?'#8e7068':undefined});
  if(genus==='nyssa')return broadleaf(['#63834a','#779352','#678a53','#769455'],'scarlet',{late:-5});
  if(genus==='ginkgo'||genus==='betula')
    return broadleaf(['#92a657','#9cae62','#8fa258'],'yellow',{late:genus==='ginkgo'?8:-2,twig:genus==='betula'?'#93786f':undefined});
  if(genus==='fagus'&&/purpurea/.test(name))return broadleaf(['#795b59','#745554'],'bronze',{late:6,holds:.22});
  if(genus==='quercus'||genus==='fagus')
    return broadleaf(['#5d7945','#70864d','#728652'],genus==='fagus'?'bronze':/rubra|coccinea|palustris/.test(name)?'scarlet':'oak',
      {late:9,holds:genus==='fagus'?.22:.06});
  if(evergreenHere&&!taxon)return taper<.58?evergreenSpire:{form:'pine',colors:['#52785e','#567751','#5f7d5a'],evergreen:true};
  const turn=['carya','gleditsia','ulmus','tilia','liriodendron','juglans','cladrastis','morus','populus','fraxinus','styphnolobium','gymnocladus'].includes(genus)?'yellow'
    :['malus','prunus','cornus','amelanchier','pyrus'].includes(genus)?'gold':['platanus','aesculus','catalpa','magnolia','robinia','kalopanax','halesia'].includes(genus)?'bronze':null;
  return {form:taper<.58?'tapered':'spreading',colors:['#648851','#7d9a59','#6c915f','#7f9c59','#7e9c57','#6a924d','#648659'],
    autumn:turn?autumn[turn]:null,late:genus==='gleditsia'||genus==='juglans'?-7:0,blossom};
}

const fresh='#b3d05c',winterGreen='#3d5a47',bareTwig='#877a6c';
const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function blend(from,to,amount){
  if(amount<=0)return from;
  const a=channels(from),b=channels(to);
  return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*Math.min(1,amount)).toString(16).padStart(2,'0')).join('');
}
const part=value=>value-Math.floor(value);
// One part of a crown on one day of the year: its colour, and how much of it
// is in leaf (1 full, 0 bare). progress runs 0 to 1 through the year, seed is
// the tree's own number between 0 and 1 and lobe counts the parts of its crown,
// so that neighbours and branches do not all turn on the same morning.
export function seasonalFoliage(appearance,progress,seed=0,lobe=0) {
  const {colors}=appearance,base=colors[(Math.floor(seed*colors.length)+(lobe===1?1:0))%colors.length];
  const day=progress*365;
  if(appearance.evergreen){
    // Conifers dull a little in the cold and brighten with new growth in June.
    const cold=Math.max(0,Math.cos((day-20)/365*2*Math.PI)),growth=Math.max(0,1-Math.abs(day-dayOf(6,5))/30);
    return {color:blend(blend(base,winterGreen,cold*.28),fresh,growth*.16),leaf:1};
  }
  let palette=appearance.autumn,late=appearance.late??0;
  if(!palette){
    const share=part(seed*5.77+.31),[,kind,days]=mixedWood.find(([upTo])=>share<upTo);
    palette=autumn[kind];late+=days;
  }
  const state=foliageAt(progress,{spring:(part(seed*7.13)-.5)*10+(appearance.early??0),autumn:(part(seed*3.71)-.5)*14+late,holds:appearance.holds??0});
  // Each part of the crown turns at its own pace, the first of them well ahead.
  const pace=part(seed*11.3+lobe*.37),turn=Math.min(1,Math.max(0,state.turn*1.5-pace*.5));
  const turned=palette[(Math.floor(seed*13*palette.length)+lobe)%palette.length];
  let color=blend(blend(base,fresh,state.fresh*.74),turned,turn),leaf=state.leaf;
  const flower=appearance.blossom;
  if(flower){
    const bloom=blossomAt(progress,flower.days);
    // Each part of the crown opens and drops its petals in turn, so a tree coming into
    // flower is part pink and part green, never the khaki of the two colours stirred together.
    const order=part(seed*17.9+lobe*.53),open=bloom>.12+order*.76?flower.cover:0;
    // Petals come before the leaves, so a tree in flower is never bare.
    color=blend(color,flower.colors[lobe%flower.colors.length],open);leaf=Math.max(leaf,bloom*flower.cover);
  }
  if(leaf<.004)return {color:appearance.twig??bareTwig,leaf:0};
  return {color,leaf};
}

// A tree's shade lies on the ground under its crown, tilted to the slope there
// and just clear of the paving. A level disc at the trunk's height hovers
// knee-high on the downhill side of any tree that stands on a slope.
export const shadeLift=.16;
export function shadeOnGround(hAt,x,z,length,width,angle){
  const c=Math.cos(angle),s=Math.sin(angle),reach=.3,steepest=.3;
  // Heights at both ends of each axis of the disc, at three fifths of its radius.
  const ends=(dx,dz,size)=>[hAt(x+dx*size*reach,z+dz*size*reach),hAt(x-dx*size*reach,z-dz*size*reach)];
  const along=ends(c,-s,length),across=ends(s,c,width);
  const slope=([far,near],size)=>Math.max(-steepest,Math.min(steepest,Math.atan2(far-near,size*reach*2)));
  const y=(along[0]+along[1]+across[0]+across[1])/4+shadeLift;
  return [x,y,z,length,1,width,0xffffff,angle,slope(along,length),-slope(across,width)];
}

export function surveyTreeAppearance(row,taxon,evergreenHere){
  const [x,z]=row,taper=row[7];
  // The leaf-on view of West Lodge published in January 2014 and the 2025
  // leaf-off orthophoto show an evergreen at this measured east-lawn crown.
  // Its genus is unrecorded. A field inventory observation takes precedence.
  const westLodgeEvergreen=!taxon&&x===-608.2&&z===-281.2;
  // The College photo shows broad leaves on the bay-side stem and the
  // Wellesley News photo shows the same stem bare. Its species is unrecorded.
  const shaferBayDeciduous=!taxon&&x===-150.8&&z===-206.2;
  return westLodgeEvergreen?evergreenSpire:treeAppearance(taxon,taper,evergreenHere&&!shaferBayDeciduous);
}

export function stemRadius([,,height,major]){
  return Math.max(.10,Math.min(.84,.018*height+major*.016));
}

// A lidar canopy peak is not an observed trunk. Try the crown centre first,
// then nearby points within one 1.5 m survey cell of the peak. Keep the
// measured crown fixed. Never call this for a surveyed stem.
export function fitInferredStem(tree,available){
  const [x,z,,,,,,,ox,oz]=tree,cx=x+ox,cz=z+oz;
  const place=(u,v)=>{
    const row=tree.slice();
    row[0]=u;row[1]=v;row[8]=cx-u;row[9]=cz-v;
    return row;
  };
  if(available(cx,cz))return place(cx,cz);
  for(const distance of [.45,.9,1.35])for(let k=0;k<8;k++){
    const angle=k*Math.PI/4,u=x+distance*Math.cos(angle),v=z+distance*Math.sin(angle);
    if(Math.hypot(u-cx,v-cz)>Math.min(tree[4]*.7,2.4))continue;
    if(available(u,v))return place(u,v);
  }
  return null;
}

export function addSurveyTree(row,taxon,hAt,{clusters,timber,shadows,distantCrowns,fineWood},treeTops,evergreenHere=false) {
  const [x,z,height,major,minor,degrees,base,taper,offsetX,offsetZ]=row;
  const y=hAt(x,z),cx=x+offsetX,cz=z+offsetZ,angle=degrees*Math.PI/180;
  const sin=Math.sin(angle),cos=Math.cos(angle),depth=height-base;
  const appearance=surveyTreeAppearance(row,taxon,evergreenHere),{form,colors}=appearance;
  const hash=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453);
  const seed=hash%1,tint=colors[Math.floor(seed*colors.length)];
  const conifer=form==='spire'||form==='pine',birch=taxon.startsWith('Betula ');
  const radius=stemRadius(row);
  const bark=birch?'#bcad94':conifer?'#65594b':'#706659';
  const branchColor=birch?'#a99982':'#766e5d';
  function direction(u,v) {
    return [u*major*cos+v*minor*sin,-u*major*sin+v*minor*cos];
  }
  function rod(group,a,b,thickness,color=bark) {
    if(!group)return;
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    group.add((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
      thickness,Math.hypot(dx,dy,dz),thickness,color,Math.atan2(dz,-dx),Math.atan2(Math.hypot(dx,dz),dy));
  }
  const forkY=base*(conifer?.9:.61)+depth*(conifer?.08:.025);
  const fork=[x+offsetX*.24,y+forkY,z+offsetZ*.24];
  rod(timber,[x,y,z],fork,radius);
  const head=[cx+major*.055*Math.sin(hash),y+base+depth*(conifer?.91:.75),cz];
  rod(timber,fork,head,radius*.68);
  if(major>4&&height>10) {
    const flareHeight=Math.min(forkY*.4,radius*2.6);
    rod(fineWood,[x,y,z],[x+offsetX*.04,y+flareHeight,z+offsetZ*.04],radius*1.37);
  }
  shadows.add(...shadeOnGround(hAt,cx+.4,cz+.35,major*1.98,minor*1.94,angle));
  function lobe(u,v,at,halfHeight,width,length,color=tint) {
    const [dx,dz]=direction(u,v);
    clusters.add(cx+dx,y+base+depth*at,cz+dz,major*width,depth*halfHeight,minor*length,color,angle);
  }
  const tiers=form==='spire'?4:form==='pine'?4:form==='weeping'?5:4;
  for(let i=0;i<tiers;i++) {
    const a=seed*6.283+i*(conifer?2.40:6.283/tiers)+Math.sin(hash+i*3.3)*.23;
    const u=Math.cos(a),v=Math.sin(a),level=i/Math.max(1,tiers-1);
    const reach=conifer?.54-level*.25:.52+.08*Math.sin(i+hash);
    const end=conifer?.19+.52*level:.35+.11*Math.sin(i*1.79+seed*2.3);
    const [dx,dz]=direction(u*reach,v*reach);
    const attach=.04+.29*((i+seed*.58)/tiers),origin=[
      fork[0]+(head[0]-fork[0])*attach,fork[1]+(head[1]-fork[1])*attach,fork[2]+(head[2]-fork[2])*attach
    ];
    const elbow=[fork[0]+dx*(conifer?.36:.48),Math.max(origin[1]+.2,y+base+depth*(end*.31)),fork[2]+dz*(conifer?.36:.48)];
    const tip=[cx+dx,y+base+depth*end,cz+dz];
    rod(fineWood,origin,elbow,radius*(conifer?.39:.61));
    rod(fineWood,elbow,tip,radius*.36,branchColor);
    for(const side of [-1,1]) {
      const twigAngle=a+side*.47,[tx,tz]=direction(Math.cos(twigAngle)*reach*1.32,Math.sin(twigAngle)*reach*1.32);
      rod(fineWood,tip,[cx+tx,y+base+depth*(end+.13),cz+tz],radius*.18,branchColor);
    }
    const color=colors[(Math.floor(seed*colors.length)+(i===1?1:0))%colors.length];
    if(conifer) {
      const width=(form==='spire'?.75:.80)-level*.34;
      lobe(u*reach*.40,v*reach*.38,end,.17,width,width,color);
    } else if(form==='weeping') {
      lobe(u*.39,v*.39,.40,.40,.57,.58,color);
    } else {
      lobe(u*reach*.72,v*reach*.72,end+.03,Math.min(.43,end+.03),.64,.68,color);
    }
  }
  const topWidth=form==='spire'?.25:form==='pine'?.46:form==='tapered'?.52:Math.min(.78,.48+taper*.29);
  lobe(0,0,.72,.28,topWidth,topWidth);
  if(form==='spire') {
    distantCrowns?.add(cx,y+base+depth*.31,cz,major,depth*.31,minor,tint,angle);
    distantCrowns?.add(cx,y+base+depth*.67,cz,major*.54,depth*.33,minor*.54,tint,angle);
  } else {
    distantCrowns?.add(cx,y+base+depth/2,cz,major,depth/2,minor,tint,angle);
  }
  treeTops.push([cx,y+height,cz]);
  // What the grounds need to dress this crown for a season.
  return {appearance,seed};
}
