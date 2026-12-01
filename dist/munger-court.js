// The twin flights and sunken green door are visible in the College's
// 18 October 2017 Munger Hall photograph. Dimensions are approximate.
// Each side flight climbs to the common terrace. The avenue down its centre
// reaches the recessed lower doorway from the lawn.
const origin=[-46.8,-261.30],cs=.99967,sn=.0258,level=44.88;
function local(x,z){return [(x-origin[0])*cs-(z-origin[1])*sn,-(x-origin[0])*sn-(z-origin[1])*cs];}
const plan=(u,s)=>[origin[0]+cs*u-sn*s,origin[1]-sn*u-cs*s];
const inside=(x,z)=>x> -60&&x< -33&&z> -284&&z< -252;
const flight=u=>Math.abs(u)>5.12&&Math.abs(u)<9.16;

export function mungerCourtPaving(x,z){
  if(!inside(x,z))return false;
  const [u,s]=local(x,z);return Math.abs(u)<12.60&&s> -7.45&&s<20.65;
}
export function mungerCourtHeight(x,z,terrain){
  if(!inside(x,z))return null;
  const [u,s]=local(x,z);
  if(Math.abs(u)>12.5||s< -7.2||s>20.6)return null;
  if(s>=0){
    const back=Math.min(1,Math.max(0,(s-13)/7.6));
    return level*(1-back)+terrain(x,z)*back;
  }
  if(!flight(u))return null;
  const foot=plan(u,-7.2),low=terrain(...foot);
  return low+(level-low)*(s+7.2)/7.2;
}
export function mungerCourtBarrier(x,z,feet=-Infinity){
  if(!inside(x,z)||feet>level-.17)return false;
  const [u,s]=local(x,z);
  if(Math.abs(u)<12.47&&Math.abs(s)<.21&&!flight(u))return true;
  return s>.05&&s<12.2&&Math.abs(Math.abs(u)-12.5)<.21;
}
export function addMungerCourt(batch,terrain){
  const point=(u,y,s)=>{const [x,z]=plan(u,s);return [x,y,z];};
  const floor=(u,s)=>terrain(...plan(u,s));
  const vertical=(u,v,s,lo,hi,col)=>batch.quad(point(u,lo,s),point(v,lo,s),point(v,hi,s),point(u,hi,s),col);
  const horizontal=(u,v,s,t,y,col)=>batch.quad(point(u,y,s),point(v,y,s),point(v,y,t),point(u,y,t),col);
  const post=(u,s,base,h)=>{
    vertical(u-.025,u+.025,s-.028,base,base+h,'#51584c');
    batch.quad(point(u-.024,base,s-.028),point(u-.024,base,s+.028),point(u-.024,base+h,s+.028),point(u-.024,base+h,s-.028),'#485046');
  };
  const rail=(u,v,s,lo,t,hi)=>{
    batch.quad(point(u,lo,s),point(v,hi,t),point(v,hi+.052,t),point(u,lo+.052,s),'#4f5549');
  };
  for(const [left,right]of [[-12.5,-9.16],[-5.12,5.12],[9.16,12.5]]){
    vertical(left,right,0,Math.min(floor(left,0),floor(right,0))-.60,level,'#aaa999');
    for(let h=level-.50,j=0;h>41.2;h-=.46,j++){
      vertical(left,right,-.025,h,h+.018,'#828778');
      for(let u=left+.66+(j%2)*.58;u<right-.14;u+=1.16)vertical(u,u+.014,-.027,h,h+.46,'#828778');
    }
    horizontal(left,right,-.10,.12,level+.036,'#c2bfad');
    for(let u=left;u<=right;u+=.48)post(u,-.065,level,.88);
    rail(left,right,-.065,level+.88,-.065,level+.88);
  }
  for(let j=0;j<8;j++){
    const a=-7.46+j*.93,b=a+.93;
    const tread=(u,s)=>point(u,floor(u,s)+.052,s);
    batch.quad(tread(-1.0,a),tread(1.0,a),tread(1.0,b),tread(-1.0,b),'#a8a697');
  }
  const lower=floor(0,-.15);
  vertical(-.89,.89,-.041,lower-.16,level-.20,'#d4ccb8');
  vertical(-.72,.72,-.056,lower-.06,level-.31,'#376250');
  vertical(-.016,.016,-.067,lower+.05,level-.31,'#68907b');
  vertical(-.16,.16,-.07,level-.20,level+.04,'#b1aa88');
  for(const side of [-1,1]){
    const l=side<0?-9.16:5.12,r=side<0?-5.12:9.16;
    const low=floor((l+r)/2,-7.2);
    for(let i=0;i<15;i++){
      const a=-7.2+i*7.2/15,b=a+7.2/15,bottom=low+(level-low)*i/15,top=low+(level-low)*(i+1)/15;
      horizontal(l,r,a,b,top+.04,'#bbbaac');vertical(l,r,a,bottom,top+.04,'#92968b');
      if(i%3===0){post(l+.07,a,top+.045,.81);post(r-.07,a,top+.045,.81);}
    }
    for(const u of [l+.07,r-.07])rail(u,u,-7.2,low+.88,0,level+.88);
    const u=side*12.5;
    for(let j=0;j<10;j++){
      const s=j*1.38,t=s+1.38,a=floor(u,s),b=floor(u,t);
      batch.quad(point(u,a-.14,s),point(u,b-.14,t),point(u,level,t),point(u,level,s),'#a5a798');
    }
  }
  // The leveling transition at the rear meets the unaltered court grade.
  for(let i=0;i<11;i++){
    const s=i*1.86,t=s+1.86;
    for(let j=0;j<8;j++){
      const l=-12.5+j*3.125,r=l+3.125;
      const q=(u,v)=>{const [x,z]=plan(u,v);return point(u,(mungerCourtHeight(x,z,terrain)??terrain(x,z))+.052,v);};
      batch.quad(q(l,s),q(r,s),q(r,t),q(l,t),j===3||j===4?'#a5a296':'#899466');
    }
  }
}
