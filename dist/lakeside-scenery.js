import * as T from './vendor/three.module.min.js';
import {Batch,contains,seeded} from './landscape-kit.js';
import {plantingSeason} from './season.js';
import {tintTurf} from './season-tint.js';
import {daffodilHill,isPaintshopBoardwalk,spoonholderLayout} from './lakeside-sites.js';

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

export function addLakesidePlanting(scene,geo,ground,isSolid,isWet,nearPath){
  const reeds=new Batch(),flowers=new Batch(),blades=new Batch(),rng=seeded(710913);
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
  const petal=['#f2cb3e','#f8de68','#fff3b6','#f0bc29','#f6d749'];
  for(let i=0;i<6800;i++){
    const x=155+rng()*78,z=255+rng()*67;
    if(!contains(daffodilHill,x,z)||nearPath(x,z,.25)||isWet(x,z)||isSolid(x,z,.7))continue;
    if(Math.sin(x*.62+z*.42)*Math.sin(x*.23-z*.36)<-.37&&rng()<.64)continue;
    const y=ground(x,z),h=.22+rng()*.25,angle=rng()*Math.PI*2;
    const facing=[Math.cos(angle),Math.sin(angle)],side=[-facing[1],facing[0]];
    const cx=x+facing[0]*.035,cz=z+facing[1]*.035,cy=y+h;
    for(const direction of [-1,1]){
      const ox=side[0]*direction,oz=side[1]*direction;
      blades.tri([x-oz*.020,y,z+ox*.020],[x+ox*.084,y+h*.80,z+oz*.084],[x+oz*.020,y,z-ox*.020],'#678b45');
    }
    flowers.tri([x-side[0]*.014,y,z-side[1]*.014],[cx,cy,cz],
      [x+side[0]*.014,y,z+side[1]*.014],'#739649');
    const radius=.079+rng()*.028;
    const point=(r,a,forward)=>{
      const u=Math.sin(a)*r,v=Math.cos(a)*r;
      return [cx+side[0]*u+facing[0]*(forward-v*.49),cy+v*.87+forward*.49,cz+side[1]*u+facing[1]*(forward-v*.49)];
    };
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      const tint=petal[i%petal.length],base=point(.014,a-.27,0),outer=point(radius*.80,a+.28,.004);
      flowers.quad(base,point(radius*.80,a-.25,.005),point(radius,a+.07,.006),outer,tint);
      flowers.tri(base,outer,point(.014,a+.43,0),tint);
      flowers.quad(point(.020,a,0),point(.020,a+Math.PI/3,0),
        point(.024,a+Math.PI/3,.039),point(.024,a,.039),'#eab62d');
    }
  }
  const wetland=reeds.mesh(scene);
  // Cattail blades are green in summer and dry to tan. The seed heads are brown all year.
  const reedTint={value:new T.Vector3(1,1,1)},dry=[2.5,1.3,1.7];
  if(wetland){wetland.name='Paintshop Pond cattails';tintTurf(wetland.material,reedTint,.01,.04);}
  // The leaves and the flowers each stand in a group of their own, which the season shows
  // and hides. The frustum culler goes on switching the meshes inside them as it likes.
  const leafGroup=new T.Group(),bloomGroup=new T.Group();
  leafGroup.name='Weaver Hill daffodil leaves';bloomGroup.name='Weaver Hill daffodils';
  scene.add(leafGroup,bloomGroup);
  const leaves=blades.mesh(leafGroup),hill=flowers.mesh(bloomGroup);
  if(leaves)leaves.name='Weaver Hill daffodil leaf blades';
  if(hill)hill.name='Weaver Hill daffodils in spring bloom';
  // progress is how far the year has run, 0 to 1, as in season.js.
  function setSeason(progress){
    const year=plantingSeason(progress);
    leafGroup.visible=year.daffodilLeaves>.5;bloomGroup.visible=year.daffodilBloom>.5;
    reedTint.value.set(...dry.map(v=>1+(v-1)*year.reedBrown));
  }
  return {setSeason,leafGroup,bloomGroup,reedTint};
}
