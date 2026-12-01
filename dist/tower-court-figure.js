// The paired views of the veiled figure at the north porch show two faces,
// draped arms and skirt, a stepped octagonal plinth and a shallow stone basin.
// https://theswellesleyreport.com/artsentertainment/wellesley-outdoor-art-gallery/
import {towerPlan} from './tower-court-passages.js';

export function addTowerFigure(trim,ground){
  const v=-8.01,y=ground(0,v),colors=['#999a8b','#b2b3a4','#949789','#adb09e','#888d80'];
  const pt=(x,h,z)=>{const [a,b]=towerPlan(x,v+z);return [a,y+h,b];};
  const quad=(a,b,c,d,col)=>trim.quad(pt(...a),pt(...b),pt(...c),pt(...d),col);
  const tri=(a,b,c,col)=>trim.tri(pt(...a),pt(...b),pt(...c),col);
  function ring(w,d,h,n=16,flute=0){return Array.from({length:n},(_,i)=>{
    const angle=i*2*Math.PI/n,fold=1+flute*Math.cos(6*angle+.22);
    return [Math.cos(angle)*w*fold,h,Math.sin(angle)*d*fold];});}
  function band(a,b,col,shaded=false){for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;quad(a[i],a[j],b[j],b[i],shaded?colors[(i+Math.floor(i/3))%colors.length]:col);
  }}
  function fill(a,col){for(let i=1;i<a.length-1;i++)tri(a[0],a[i],a[i+1],col);}
  const outline=[[1.42,-.76],[1.71,-.47],[1.71,.44],[1.42,.68],[-1.42,.68],[-1.71,.44],[-1.71,-.47],[-1.42,-.76]];
  const basin=(s,h)=>outline.map(([x,z])=>[x*s,h,z*s]);
  const rims=[basin(1,-.10),basin(.995,.25),basin(1.018,.30),basin(1.018,.36),basin(.910,.36),basin(.910,.16)];
  for(let i=1;i<rims.length;i++)band(rims[i-1],rims[i],['#aaa69b','#b9b6a9','#c0bbae','#cbc6b8','#928f83'][i-1]);
  fill(rims.at(-1),'#89897d');
  for(const [w,d,lo,hi] of [[.53,.41,.15,.25],[.47,.36,.25,.32],[.40,.31,.32,.43]]){
    const a=ring(w,d,lo,8),b=ring(w,d,hi,8);band(a,b,'#a3a193');fill(b,'#b7b3a6');
  }
  // A pleated, floor-length gown beneath the shorter, flared veil.
  let last;
  for(const [w,d,h] of [[.28,.185,.43],[.30,.18,.51],[.247,.155,.71],[.266,.16,1.05],[.26,.175,1.36],[.155,.14,1.65],[.107,.095,1.98]]){
    const r=ring(w,d,h,24,.15);if(last)band(last,r,'',true);last=r;
  }
  function ellipsoid(x,z,h,rx,ry,rz,tone){
    let old;
    for(let j=0;j<=6;j++){
      const a=-Math.PI*.5+j*Math.PI/6,r=ring(Math.cos(a)*rx,Math.cos(a)*rz,h+ry*Math.sin(a),12).map(([u,y,v])=>[u+x,y,v+z]);
      if(old)band(old,r,tone);old=r;
    }
  }
  for(const s of [-1,1]){
    ellipsoid(s*.14,.012,.467,.09,.052,.158,'#aca99a');
    ellipsoid(s*.305,0,1.188,.057,.068,.074,'#aca89a');
    for(let side=0;side<2;side++){
      // Shallow folds catch different light on either face of each slab.
      const z=side===0?-.14:.14;
      quad([s*.074,.49,z],[s*.092,.48,z],[s*.104,1.15,z*.84],[s*.081,1.13,z*.86],side?'#aba697':'#99968a');
    }
  }
  ellipsoid(0,0,2.103,.135,.167,.123,'#b1ae9e');
  // The cloak splits beside each face, then falls in heavier flutes. The
  // open centre and the projecting hem are apparent in both photographs.
  for(const side of [-1,1]){
    let prev;
    for(const [h,w,d,gap] of [[1.202,.461,.242,.058],[1.24,.464,.243,.057],[1.43,.397,.217,.086],
      [1.68,.319,.194,.093],[1.91,.220,.169,.086],[2.15,.143,.143,.087],[2.23,.13,.132,.065],[2.287,.066,.081,0],[2.30,.018,.015,0]]){
      const row=Array.from({length:13},(_,i)=>{const a=-Math.PI/2+i*Math.PI/12,t=Math.cos(a),fold=.016*Math.sin(a*9+.8)*(2.30-h);
        return [side*(gap+(w-gap)*t+fold),h+.020*t,Math.sin(a)*d];});
      if(prev)for(let j=1;j<row.length;j++)quad(prev[j-1],prev[j],row[j],row[j-1],colors[(j+2)%colors.length]);prev=row;
    }
  }
  for(const face of [-1,1]){
    const P=(x,h,z)=>[x,h,z*face];
    // The deep slit reads under the rolled rim of the hood on either side.
    quad(P(-.087,1.77,.136),P(.087,1.77,.136),P(.082,2.03,.144),P(-.082,2.03,.144),'#737b6b');
    quad(P(-.070,1.88,.143),P(.070,1.88,.143),P(.065,2.06,.155),P(-.065,2.06,.155),'#a5a997');
    for(const s of [-1,1]){
      quad(P(s*.069,2.007,.137),P(s*.100,2.089,.144),P(s*.087,2.151,.146),P(s*.019,2.136,.157),s<0?'#b3b5a5':'#a3a795');
      tri(P(s*.069,2.007,.137),P(s*.019,2.136,.157),P(0,2.002,.145),'#a7ac99');
      quad(P(s*.128,2.219,.123),P(s*.068,2.241,.134),P(0,2.236,.15),P(s*.053,2.204,.155),'#bcc0ad');
      quad(P(s*.125,2.217,.118),P(s*.105,2.181,.143),P(s*.036,2.191,.161),P(s*.052,2.205,.156),'#787f71');
      tri(P(s*.089,2.142,.108),P(s*.010,2.149,.165),P(s*.034,2.128,.161),'#828978');
      tri(P(s*.080,2.130,.145),P(s*.038,2.120,.165),P(s*.021,2.135,.159),'#596354');
    }
    tri(P(-.018,2.143,.12),P(0,2.065,.181),P(.025,2.068,.132),'#b3af9e');
    tri(P(-.026,2.068,.135),P(0,2.065,.181),P(-.018,2.143,.12),'#9d9c8e');
    tri(P(-.041,2.034,.151),P(.043,2.034,.151),P(0,2.022,.160),'#737b6c');
  }
}
