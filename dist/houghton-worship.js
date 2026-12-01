import * as T from './vendor/three.module.min.js';
import {addSurface} from './campus-room-surfaces.js';

// A local interpretation of the central room marked 5 on the 2009 plan.
// The visitor can move around the wood-block floor on the concrete surround.
const halfWidth=4.2,halfLength=9.55;
const bronze='#40392f';
function noise(x,z){
  let n=Math.imul(x+173,334214459)^Math.imul(z+367,6339149);
  n=Math.imul(n^(n>>>13),1274126177);return (n>>>0)/4294967296;
}
function swatch(n,pixel){
  const bytes=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)bytes.set([...pixel(x,y),255],4*(n*y+x));
  const tex=new T.DataTexture(bytes,n,n);tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
function mesquite(group){
  const w=halfWidth,d=halfLength,y=.012;
  const map=swatch(128,(x,y)=>{
    const row=y>>3,u=(x+(row%2)*5)%128,grain=noise(u>>3,row),rough=noise(x,y);
    const ring=Math.cos(Math.hypot((u%8)+18*grain,(y%8)-12*grain)*2.2);
    const n=29*(grain-.5)+ring*3+3*(rough-.5)-(u%8===0||y%8===0?7:0);
    return [170+n,139+n*.84,103+n*.72];
  });
  map.userData.columnsPerTile=16;
  addSurface(group,'Mesquite block floor',[-w,y,-d,-w,y,d,w,y,d,-w,y,-d,w,y,d,w,y,-d],
    [0,0,0,d*1.76,w*1.76,d*1.76,0,0,w*1.76,d*1.76,w*1.76,0],new T.MeshLambertMaterial({map}));
}
function chair(k,x,z,yaw){
  const f=k.faceOnWall(x,z,yaw),skin='#a89d89',steel='#928c7c';
  const facet=(a,b,c,d,ink)=>k.face(f(...a),f(...b),f(...c),f(...d),ink);
  facet([-.212,.435,-.2],[-.20,.414,.16],[.20,.414,.16],[.212,.435,-.2],skin);
  facet([-.198,.447,.166],[.198,.447,.166],[.213,.762,.216],[-.213,.762,.216],skin);
  facet([-.213,.762,.216],[.213,.762,.216],[.177,.794,.218],[-.177,.794,.218],skin);
  for(const side of [-1,1])for(const end of [-1,1]){
    const l=side*.188,t=end*.151;
    facet([l-.012,.025,t*1.25],[l+.012,.025,t*1.25],[l+.012,.443,t],[l-.012,.443,t],steel);
    facet([l,.025,t*1.25-.012],[l,.025,t*1.25+.012],[l,.443,t+.012],[l,.443,t-.012],steel);
  }
}
function rows(k){
  // Leave crossings to both side openings. The smaller banks face across the
  // short dimension, as in the published flexible seating arrangement.
  for(const s of [-1,1]){
    for(let row=0;row<5;row++){
      const z=s*(3.84+row*.91),count=Math.min(5,3+row);
      for(const side of [-1,1]){
        for(let i=0;i<count;i++)chair(k,side*(.68+.515*i),z,s===1?0:Math.PI);
        k.solid(side*(.68+.515*(count-1)/2),z,.43+.515*(count-1),.43);
      }
    }
    for(let row=0;row<3;row++){
      const x=s*(1.49+row*.82),count=6+row*2;
      for(let i=0;i<count;i++)chair(k,x,(i-(count-1)/2)*.50,s>0?Math.PI/2:-Math.PI/2);
      k.solid(x,0,.43,(count-1)*.50+.43);
    }
  }
}
function linenScreens(group,k){
  const pos=[],uv=[],h=2.32;
  function run(x,z,yaw,length,count){
    const f=k.faceOnWall(x,z,yaw),step=length/count,alongX=Math.abs(Math.cos(yaw))>.5;
    function bar(u,y,w,height,depth,col){k.b.box(...f(u,y,0),w,height,depth,col,yaw);}
    for(const y of [.044,h])bar(0,y,length+.04,.055,.072,bronze);
    for(let i=0;i<=count;i++){
      const u=-length/2+i*step;
      bar(u,h/2,.045,h,.073,bronze);
      if(i===count)continue;
      for(const [a,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        pos.push(...f(u+.022+a*(step-.044),.07+t*(h-.097),0));uv.push(a,t);
      }
    }
    k.solid(x,z,alongX?length:.075,alongX?.075:length);
  }
  // Retracted screens leave openings on the ends and both long sides.
  run(2.42,halfLength,0,3.56,3);run(-2.84,-halfLength,0,2.72,2);run(2.84,-halfLength,0,2.72,2);
  for(const s of [-1,1]){
    const gap=s*2.98,lo=-halfLength,hi=halfLength;
    for(const [a,b] of [[lo,gap-.83],[gap+.83,hi]])run(s*halfWidth,(a+b)/2,Math.PI/2,b-a,Math.round((b-a)/1.25));
  }
  const map=swatch(64,(x,y)=>{
    const glow=11*Math.sin(Math.PI*(x+.5)/64)+8*Math.sin(Math.PI*(y+.5)/64);
    const weave=(x%2?1.4:-1.4)+(y%3?1:-2)+3*(noise(x,y)-.5);
    return [217+glow+weave,201+glow+weave,175+glow+weave];
  });
  addSurface(group,'Linen and resin screens',pos,uv,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
}
function perimeter(k){
  const {b,W,D,H}=k;
  k.shell('#b3ab95','#a39d92','#514d46');
  // Cleaned historic brick piers and rubble masonry along the outer passage.
  const stone=['#aa9e88','#b7ad97','#aaa28d','#c2b6a1','#a69b87'];
  for(const side of [-1,1]){
    const f=k.faceOnWall(side*(W-.061),0,-side*Math.PI/2);
    for(let course=0;course<8;course++){
      const y=.14+course*.31;
      for(let i=0;i<26;i++){
        const u1=-D+i*2*D/26,u2=-D+(i+1)*2*D/26;
        const joint=(u,row)=>(u<=-D+.01||u>=D-.01?0:.48*(noise(Math.round(u*13),row)-.5));
        const points=[[u1,y,course],[u2,y,course],[u2,y+.3,course+1],[u1,y+.3,course+1]];
        k.face(...points.map(([u,v,r],j)=>f(u+joint(u,r)+(j===0||j===3?.005:-.005),v+.055*(noise(Math.round(u*13),r)-.5),.008)),stone[Math.floor(noise(i,course)*5)]);
      }
    }
    for(let i=-2;i<=2;i++){
      const z=i*4.6;
      b.box(side*(W+halfWidth)/2,H-.115,z,W-halfWidth,.23,.21,'#48433d');
      b.box(side*(W-.12),H/2,z,.25,H,.88,'#865c47');
      for(let row=0;row<24;row++){
        const h=.105*row+.15;
        b.box(side*(W-.254),h,z,.01,.009,.88,'#b79778');
      }
    }
    for(let i=-4;i<=4;i++)if(i!==0)k.floor(side*(W+halfWidth)/2,i*2.2,W-halfWidth,.014,'#888173',.004);
    for(const s of [-1,1])b.box(s*halfWidth,H-.15,side*halfLength,.14,.30,.14,bronze);
    b.box(side*halfWidth,H-.15,0,.19,.30,2*halfLength,bronze);
    b.box(0,H-.15,side*halfLength,2*halfWidth,.30,.19,bronze);
  }
  b.box(0,H-.032,0,2*halfWidth,.075,2*halfLength,'#d8cbb5');
  for(const s of [-1,1])for(const z of [-6.9,-2.3,2.3,6.9]){
    const x=s*2.28;
    b.round(x,1.25,z,.27,2.50,.27,'#837c6d');
    b.round(x,2.51,z,.42,.10,.42,'#999080');
    b.round(x,2.60,z,.57,.11,.57,'#9d9586');
    k.solid(x,z,.285,.285);
  }
  for(const x of [-2.97,0,2.97])for(const z of [-7.8,-4.6,-1.4,1.8,5,8.2]){
    b.box(x,H-.080,z,.093,.022,1.1,'#998f7f');
    b.box(x,H-.093,z,.055,.008,.99,'#fff6dd');
  }
}
export function buildWorshipHall(group,k){
  perimeter(k);mesquite(group);linenScreens(group,k);rows(k);
  return k.finish();
}
