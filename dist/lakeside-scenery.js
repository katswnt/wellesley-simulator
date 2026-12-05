import * as T from './vendor/three.module.min.js';
import {Batch,Instances,contains,seeded} from './landscape-kit.js';
import {plantingSeason} from './season.js';
import {tintTurf} from './season-tint.js';
import {daffodilHill,daffodilsInBloom,isPaintshopBoardwalk,spoonholderLayout} from './lakeside-sites.js';

const timber=['#97846a','#8a7860','#9f8a70','#a69178','#938067'];

export function addSpoonholder(batch,surface,path,ground){
  const {a,length,half,point}=spoonholderLayout(path);
  // The approach meets the raised lake path, and the posts carry the flat
  // platform over the slope. Use the same plank faces for walking support.
  const y=ground(...a)+.145;
  const at=(s,v,h)=>{const [x,z]=point(s,v);return [x,y+h,z];};
  const top=(s,t,l,r,h)=>[at(s,l,h),at(t,l,h),at(t,r,h),at(s,r,h)];
  const count=Math.ceil(length/.20);
  for(let i=0;i<count;i++){
    const a=length*i/count,b=length*(i+1)/count;
    const plank=top(a,b,-half,half,0);
    batch.quad(...plank,timber[i%timber.length]);surface.quad(...plank);
    batch.quad(...top(a,a+.009,-half,half,.0015),'#63594e');
  }
  function timberBox(a,b,l,r,lo,hi,color){
    batch.quad(...top(a,b,l,r,hi),color);
    for(const [s,t,u,v] of [[a,b,l,l],[a,b,r,r],[a,a,l,r],[b,b,l,r]]){
      batch.quad(at(s,u,lo),at(t,v,lo),at(t,v,hi),at(s,u,hi),color);
    }
  }
  timberBox(0,length,-half,half,-.12,-.029,'#756451');
  for(const side of [-1,1]){
    const [l,r]=side<0?[-half,-half+.37]:[half-.37,half];
    const [pl,pr]=side<0?[-half-.02,-half+.105]:[half-.105,half+.02];
    // U-shaped seating, two horizontal rails and square, weathered posts.
    timberBox(.29,length-.06,l,r,.38,.46,'#938169');
    timberBox(.27,length-.06,pl,pr,.67,.76,'#776550');
    timberBox(.27,length-.06,pl,pr,.94,1.04,'#88755d');
    for(const s of [.29,length*.54,length-.06]){
      const [x,z]=point(s,side*(half-.055));
      timberBox(s-.065,s+.065,pl,pr,Math.min(-.13,ground(x,z)-y-.08),1.12,'#73614e');
    }
  }
  timberBox(length-.38,length-.05,-half+.08,half-.08,.38,.46,'#938169');
  timberBox(length-.14,length-.05,-half+.04,half-.04,.67,.76,'#776550');
  timberBox(length-.14,length-.05,-half+.04,half-.04,.94,1.04,'#88755d');
}

// Each flower uses the same six petals and trumpet, with the colour of the
// petals baked into its shared geometry. Instances vary in size and bearing.
// The two leaf blades are a second instance at the same place, because the
// leaves come up before the flowers and stand for weeks after them.
function daffodilStand(tint,material){
  const blades=new Batch(),bulb=new Batch();
  blades.tri([-.025,0,0],[.005,.31,-.12],[.025,0,0],'#608749');
  blades.tri([-.025,0,0],[.005,.29,.12],[.025,0,0],'#738f50');
  bulb.tri([0,0,-.014],[.035,.36,0],[0,0,.014],'#739649');
  const point=(radius,angle,depth)=>{
    const across=Math.sin(angle)*radius,up=Math.cos(angle)*radius;
    return [.035+depth-up*.49,.36+up*.87+depth*.49,across];
  };
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3,b=a+Math.PI/3;
    bulb.quad(point(.011,a,0),point(.07,a-.41,.005),
      point(.091,a+.03,.006),point(.07,a+.41,.004),tint);
    bulb.tri(point(.006,a,0),point(.024,b,.039),point(.024,a,.039),'#eab62d');
  }
  const leaves=new Instances(blades.geometry(),material),flowers=new Instances(bulb.geometry(),material);
  return {add:(...item)=>{leaves.add(...item);flowers.add(...item);},leaves,flowers};
}

export function addLakesidePlanting(scene,geo,ground,isSolid,isWet,nearPath){
  const reeds=new Batch(),rng=seeded(710913);
  const reedGreens=['#607740','#728649','#82934e','#4e653b'];
  const parts=geo.paths.filter(isPaintshopBoardwalk).flatMap(path=>path.points.slice(1).map((b,i)=>[path.points[i],b]));
  for(const [a,b] of parts){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    for(let i=0;i<len*9;i++){
      const t=rng(),offset=(1.15+rng()**1.3*3.6)*(rng()<.5?-1:1);
      const x=a[0]+dx*t-dz*offset/len,z=a[1]+dz*t+dx*offset/len;
      if(nearPath(x,z,.17)||isSolid(x,z))continue;
      const y=ground(x,z),h=.84+rng()*.98,a1=rng()*Math.PI*2,g=reedGreens[i%reedGreens.length];
      const vx=Math.cos(a1),vz=Math.sin(a1);
      for(const side of [-1,1]){
        const lean=side*(.095+rng()*.28);
        reeds.tri([x-.024*vx,y,z-.024*vz],[x+lean*vx,y+h*.81,z+lean*vz],[x+.024*vx,y,z+.024*vz],g);
      }
      if(i%3===0){
        const top=[x+.06,y+h,z+.02];
        reeds.tri([x-.013,y,z],top,[x+.013,y,z],g);
        const spike=(dx,dz)=>reeds.quad([top[0]-dx,top[1]-.135,top[2]-dz],
          [top[0]+dx,top[1]-.135,top[2]+dz],[top[0]+dx*.75,top[1]+.045,top[2]+dz*.75],
          [top[0]-dx*.75,top[1]+.045,top[2]-dz*.75],'#60402b');
        spike(.031,0);spike(0,.031);
      }
    }
  }
  // The College shore-path photo shows a thick ribbon of white and yellow
  // blooms beside the pavement, thinning to scattered clumps up the slope.
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const yellow=daffodilStand('#ffe143',material),white=daffodilStand('#fffdf2',material);
  // Endpoints of the footway segment running along the photographed bank.
  const west=[153.2,289],east=[205.7,321.1];
  const dx=east[0]-west[0],dz=east[1]-west[1],length=Math.hypot(dx,dz);
  for(let i=0;i<32000;i++){
    const x=155+rng()*78,z=255+rng()*67;
    if(!contains(daffodilHill,x,z))continue;
    const along=((x-west[0])*dx+(z-west[1])*dz)/length;
    const uphill=((x-west[0])*dz-(z-west[1])*dx)/length;
    const besideWalk=along>=0&&along<=length;
    if(i>=5900&&(!besideWalk||uphill>8))continue;
    if(nearPath(x,z,.25)||isWet(x,z)||isSolid(x,z,.7))continue;
    if(Math.sin(x*.62+z*.42)*Math.sin(x*.23-z*.36)<-.37&&rng()<.64)continue;
    const stand=rng()<.43+.28*Math.sin(x*.72-z*.26)?white:yellow;
    const width=.85+rng()*.3,height=.64+rng()*.65;
    stand.add(x,ground(x,z),z,width,height,width,i%3===0?'#f9f6ea':'#ffffff',rng()*Math.PI*2);
  }
  const wetland=reeds.mesh(scene);
  // Cattail blades are green in summer and dry to tan. The seed heads are brown all year.
  const reedTint={value:new T.Vector3(1,1,1)},dry=[2.5,1.3,1.7];
  if(wetland){wetland.name='Paintshop Pond cattails';tintTurf(wetland.material,reedTint,.01,.04);}
  // The leaves and the flowers each stand in a group of their own, which the season shows
  // and hides. The frustum culler goes on switching the meshes inside them as it likes.
  const leafGroup=new T.Group(),bloomGroup=new T.Group();
  leafGroup.name='Weaver Hill daffodil leaves';bloomGroup.name='Weaver Hill daffodils in spring bloom';
  leafGroup.visible=bloomGroup.visible=false;
  for(const stand of [yellow,white]){stand.leaves.mesh(leafGroup);stand.flowers.mesh(bloomGroup);}
  scene.add(leafGroup,bloomGroup);
  // progress is how far the year has run, 0 to 1, as in season.js. The flowers keep to the
  // window the College's spring photograph dates; the leaves and the reeds to plantingSeason.
  function setSeason(progress){
    const year=plantingSeason(progress),bloom=daffodilsInBloom(progress);
    leafGroup.visible=bloom||year.daffodilLeaves>.5;bloomGroup.visible=bloom;
    reedTint.value.set(...dry.map(v=>1+(v-1)*year.reedBrown));
  }
  return {setSeason,leafGroup,bloomGroup,reedTint};
}
