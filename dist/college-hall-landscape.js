import * as T from './vendor/three.module.min.js';
import {seeded} from './landscape-kit.js';
import {terrainHeight,shore,smooth,floor,water,localPoint,collegeHallAnchors} from './college-hall-site.js';

const drives=[
  [[-172,-134],[-106,-83],[-79,-72],[-48,-56],[-29,-35],[-16,-25],[-9,-21],[0,-19],[9,-21],[16,-25],[29,-35],[49,-56],[91,-87],[148,-111]],
  [[-48,-56],[-21,-69],[9,-72],[28,-66],[49,-56]],
  [[-79,-72],[-85,-39],[-83,-13],[-83,3],[-77,1],[-72,0]],
  [[29,-35],[44,-26],[65,-24],[81,-16],[86,-4],[86,0],[82,14],[71,22],[46,26],[0,24],[-42,25],[-72,18],[-83,3]],
  [[86,0],[79,0],[73,0]]
];

export function buildHallLandscape(k,root){
  const random=seeded(1875),trees=[],tracks=[];
  const {batch,horizontal,instance,post,rod}=k;
  function ground(u,v){return [u,terrainHeight(u,v),v];}
  // Survey-like grid on the walkable hill, with coarser land beyond.
  function knots(lo,hi,a,b){
    const out=[];
    for(let x=lo;x<hi;) {out.push(x);x+=x<a||x>b?12:1.8;}
    out.push(hi);return out;
  }
  const xs=knots(-426,426,-156,156),zs=knots(-354,450,-147,105);
  const leaf=new T.Color(),grass=new T.Color('#a5b566'),sand=new T.Color('#ac9a65');
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j],u=(a+b)/2,v=(c+d)/2;
    const tint=.87+.049*Math.sin(u*.21)+.054*Math.sin(u*.19-v*.14)+.043*random();
    leaf.copy(grass).lerp(sand,smooth(shore(u)-6,shore(u),v)).multiplyScalar(tint);
    batch('grass').quad(ground(a,c),ground(b,c),ground(b,d),ground(a,d),leaf,
      [[a/9,c/9],[b/9,c/9],[b/9,d/9],[a/9,d/9]]);
  }
  for(const [index,points] of drives.entries()){
    const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
    const n=Math.ceil(curve.getLength()/.65),half=index>=3?1.33:1.95;
    let last;
    for(let i=0;i<=n;i++){
      const t=i/n,p=curve.getPoint(t),q=curve.getTangent(t),row=[];
      tracks.push([p.x,p.z]);
      for(const offset of [-half-.18,-half,0,half,half+.18]){
        const a=ground(p.x-offset*q.z,p.z+offset*q.x);
        a[1]+=.044+index*.007;
        row.push(a);
      }
      if(last)for(let j=0;j<4;j++){
        const edge=(j===0||j===3)&&(index===0||i>9&&i<n-9);
        const uv=q=>[q[0]*.29,q[2]*.29];
        batch('gravel').quad(last[j],last[j+1],row[j+1],row[j],edge?'#b79b6b':'#e3cfa7',[uv(last[j]),uv(last[j+1]),uv(row[j+1]),uv(row[j])]);
      }
      last=row;
    }
  }
  horizontal(0,.078,-19,12.63,6.3,'#c49f77','gravel',2.6);
  horizontal(0,.081,-19,16.15,8.94,'#593d2c','shade');
  for(const x of [-6,-2.35,2.35,6])horizontal(x,.083,-22,1.91,1.83,'#5a3729','shade');
  for(const x of [-45,0,45]){
    horizontal(x,.017,-16,29,11.8,'#402b22','shade');
    horizontal(x,.019,16,25.2,10.6,'#38291f','shade');
  }
  horizontal(0,.079,-16.62,4.4,1.29,'#e3ceb0');
  horizontal(0,water-floor,224,836,387,'#649295');
  for(let i=0;i<1450;i++){
    const u=random()*520-260,v=shore(u)+random()*200;
    horizontal(u,water-floor+.014,v,.3+random()*4,.05+.13*random(),i%3?'#789e9e':'#9ab8b0');
  }
  const crowns=instance('foliage'),pines=instance('pines');
  const stops=collegeHallAnchors.map(a=>localPoint(a.x,a.z));
  function tree(u,v,h,pine=false,near=false){
    const radius=h*.018,y=terrainHeight(u,v),tint=Math.floor(random()*3);
    if(near){
      if(stops.some(([x,z])=>Math.hypot(x-u,z-v)<4))return;
      if(tracks.some(([x,z])=>Math.abs(x-u)<4&&Math.hypot(x-u,z-v)<3.4))return;
      if(trees.some(t=>Math.hypot(t.u-u,t.v-v)<3.8))return;
      trees.push({u,v,radius});
      const [x0,x1,z0,z1]=[u-h*.34,u+h*.34,v-h*.34,v+h*.34];
      // A soft footprint on the lawn, following the bank.
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const p=(i,j)=>{const a=ground(x0+(x1-x0)*i/4,z0+(z1-z0)*j/4);a[1]+=.035;return a;};
        batch('shade').quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),'#4d562d',[[i/4,j/4],[(i+1)/4,j/4],[(i+1)/4,(j+1)/4],[i/4,(j+1)/4]]);
      }
    }
    post(u,y+h*.268-.29,v,radius,h*.55+.62,'#6b5038');
    if(pine){
      for(let j=0;j<5;j++){
        const r=h*(.235-.03*j);
        pines.add(u,y+h*(.34+j*.12),v,r,h*.44,r,['#294633','#436139','#526e44','#638450','#6d8445'][j],j*.38);
      }
    }else{
      const colors=[['#577038','#668240','#819746','#94a449'],['#446a41','#577e47','#68984b','#7a9f52'],['#4f682f','#73883e','#92a248','#aeb650']][tint];
      for(let j=0;j<(near?11:4);j++){
        const a=j*2.4,d=h*(.09+.132*random()),cx=u+Math.cos(a)*d,cz=v+Math.sin(a)*d;
        const cy=y+h*(.51+.21*random()+.067*(j%3)),r=h*(.147+random()*.12);
        crowns.add(cx,cy,cz,r,r*1.18,r,colors[j%4],a,.25*random(),.25*random());
        if(near&&j<5)rod([u,y+h*.27,v],[cx,cy,cz],radius*.48,'#72553a');
      }
    }
  }
  for(let i=0;i<110;i++){
    const u=random()*272-136,v=31+random()*(shore(u)-31);
    if(Math.abs(u+24)<13&&v<62)continue;
    tree(u,v,5+8*random(),i%7===0,true);
  }
  for(const [u,v,h,pine] of [[-32,-46,6],[-65,-33,9],[-19,-61,5,1],[25,-81,5,1],[71,-36,5,1],[104,-65,9],[24,-31,5],[-31,-88,8],[-59,-99,11],[73,-98,4,1],[-107,-53,10]]){
    tree(u,v,h,pine,true);
  }
  for(let i=0;i<495;i++){
    const u=random()*540-270,v=i<166?-144-random()*59:i<322?306+random()*56:-148+random()*201;
    if(i>=322&&Math.abs(u)<132)continue;
    tree(u,v,10+random()*17,i%6===0,false);
  }
  // A separate sky and haze avoid showing any of today's campus through the trees.
  const sky=new T.Mesh(new T.SphereGeometry(1,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,vertexShader:
      'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:[
      'varying vec3 direction;',
      'void main(){vec3 d=normalize(direction);float h=smoothstep(-0.05,0.75,d.y);',
      'vec3 col=mix(vec3(.91,.89,.72),vec3(.19,.48,.82),h);',
      'float sun=max(0.,dot(d,normalize(vec3(.58,.77,-.74))));',
      'col+=vec3(.9,.78,.54)*(pow(sun,48.)*.39+pow(sun,1900.));',
      'gl_FragColor=vec4(col,1.);',
      '#include <tonemapping_fragment>',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n')
  }));
  sky.name='College Hall · summer sky';sky.frustumCulled=false;sky.renderOrder=-1;
  const viewer=new T.Vector3();
  sky.onBeforeRender=(_renderer,_scene,camera)=>{
    sky.scale.setScalar(Math.min(550,camera.far*.91));
    sky.position.copy(root.worldToLocal(camera.getWorldPosition(viewer)));
    sky.updateMatrixWorld();
  };
  root.add(sky);
  return trees;
}
