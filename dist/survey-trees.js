// A taxon is available only where a field inventory and a laser-detected crown agree.
// Other trees follow their observed profile, spread and orientation.
const evergreenSpire={form:'spire',colors:['#416d54','#4b7258','#527458']};
export function treeAppearance(taxon='',taper=.8) {
  const genus=taxon.split(' ',1)[0].toLowerCase(),name=taxon.toLowerCase();
  if(genus==='pinus')return {form:'pine',colors:['#52785e','#567751','#5f7d5a']};
  if(['picea','abies','tsuga','chamaecyparis','juniperus','pseudotsuga'].includes(genus))
    return evergreenSpire;
  if(['larix','pseudolarix','metasequoia','taxodium'].includes(genus))
    return {form:'spire',colors:['#728d50','#7d965c','#77935a']};
  if(genus==='salix'||/pendula|tristis|weeping/.test(name))
    return {form:'weeping',colors:['#899c5c','#879d63','#859a62']};
  if(genus==='acer'||genus==='nyssa')
    return {form:'spreading',colors:['#63834a','#779352','#678a53','#769455']};
  if(genus==='ginkgo'||genus==='betula')
    return {form:'spreading',colors:['#92a657','#9cae62','#8fa258']};
  if(genus==='fagus'&&/purpurea/.test(name))return {form:'spreading',colors:['#795b59','#745554']};
  if(genus==='quercus'||genus==='fagus')
    return {form:'spreading',colors:['#5d7945','#70864d','#728652']};
  return {form:taper<.58?'tapered':'spreading',colors:['#648851','#7d9a59','#6c915f','#7f9c59','#7e9c57','#6a924d','#648659']};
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

export function addSurveyTree(row,taxon,hAt,{clusters,timber,shadows,distantCrowns,fineWood},treeTops) {
  const [x,z,height,major,minor,degrees,base,taper,offsetX,offsetZ]=row;
  const y=hAt(x,z),cx=x+offsetX,cz=z+offsetZ,angle=degrees*Math.PI/180;
  const sin=Math.sin(angle),cos=Math.cos(angle),depth=height-base;
  // The leaf-on view of West Lodge published in January 2014 and the 2025
  // leaf-off orthophoto show an evergreen at this measured east-lawn crown.
  // Its genus is unrecorded. A field inventory observation takes precedence.
  const westLodgeEvergreen=!taxon&&x===-608.2&&z===-281.2;
  const {form,colors}=westLodgeEvergreen?evergreenSpire:treeAppearance(taxon,taper);
  const hash=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453);
  const seed=hash%1,tint=colors[Math.floor(seed*colors.length)];
  const conifer=form==='spire'||form==='pine',birch=taxon.startsWith('Betula ');
  const radius=Math.max(.10,Math.min(.84,.018*height+major*.016));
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
}
