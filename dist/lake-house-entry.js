import {createLakeHouseEntry,lakeHouseEntry,lakeHouseHandrails,lakeHousePoint} from './lake-house-entry-site.js';
import {createLakeHouseEastApproach,lakeHouseEastPoint,lakeHouseEastPorch} from './lake-house-east-site.js';

export function addLakeHouseEastEntry(trim,ground){
  const {half,covered}=lakeHouseEastPorch;
  const approach=createLakeHouseEastApproach(ground),rows=approach.rows();
  const {sill}=approach;
  const p=(s,h,d=0)=>{const [x,z]=lakeHouseEastPoint(s,d);return [x,sill+h,z];};
  const rect=(a,b,lo,hi,d,tint)=>trim.quad(p(a,lo,d),p(b,lo,d),p(b,hi,d),p(a,hi,d),tint);
  const strip=(s,a,b,lo,hi,tint)=>trim.quad(p(s,lo,a),p(s,lo,b),p(s,hi,b),p(s,hi,a),tint);
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],color=i===1?'#b3b0a0':'#a8a59a';
    for(let j=1;j<a.length;j++)trim.part('pavement').quad(a[j-1],b[j-1],b[j],a[j],color);
  }

  const timber='#625448',shadow='#50473f',frame='#ddd8c3',leaf='#d1cfb7';
  const eave=2.60,edge=covered+.045;
  for(const dir of [-1,1]){
    const s=dir*(half-.10);
    rect(s-.066,s+.066,0,eave,covered-.05,timber);
    for(const u of [s-.066,s+.066]){
      strip(u,covered-.19,covered-.05,0,eave,timber);
      strip(u,.09,covered-.13,.79,.88,shadow);
      strip(u,.09,covered-.13,.11,.17,shadow);
    }
    for(let d=.26;d<covered-.21;d+=.14)strip(s,d,d+.025,.16,.80,timber);
    strip(dir*(half+.06),.012,edge,eave-.16,eave,timber);
  }
  rect(-half-.06,half+.06,eave-.16,eave,edge,timber);
  // The small hipped cover has a thin edge, broad timber fascia and a muted
  // green roof. The concrete ribbon meets it flush on the road side.
  const hip=half+.075,ridge=p(0,3.22,.75);
  const corners=[p(-hip,eave,0),p(-hip,eave,edge),p(hip,eave,edge),p(hip,eave,0)];
  for(let i=0;i<3;i++)trim.tri(corners[i],corners[i+1],ridge,['#71938a','#7f9b8d','#668980'][i]);
  trim.quad(...corners.map(([x,y,z])=>[x,y-.16,z]),'#837667');
  rect(-.61,.61,.005,2.27,.088,'#a49b85');
  rect(-.552,.552,.016,2.23,.102,frame);
  rect(-.501,.501,.022,2.19,.114,leaf);
  rect(-.414,.414,1.00,2.064,.126,'#596f6b');
  for(const col of [-.14,.14])rect(col-.016,col+.016,1.01,2.06,.131,frame);
  for(const y of [1.36,1.71])rect(-.414,.414,y-.016,y+.016,.133,frame);
  for(const dir of [-1,1])rect(dir*.221-.158,dir*.221+.158,.20,.76,.123,'#b9b79f');
  rect(-.451,-.417,.78,.98,.137,'#91815e');
  rect(-.58,.57,.008,.055,.145,'#9e9d92');
}

export function addLakeHouseEntry(trim,ground){
  const {floor,stairTop,walkTop}=lakeHouseEntry;
  const {height,panels,railTop}=createLakeHouseEntry(ground);
  const p=(s,y,d=0)=>{const [x,z]=lakeHousePoint(s,d);return [x,y,z];};
  const face=(s0,s1,lo0,lo1,hi0,hi1,d,color)=>
    trim.quad(p(s0,lo0,d),p(s1,lo1,d),p(s1,hi1,d),p(s0,hi0,d),color);
  const cross=(s,d0,d1,lo0,lo1,hi0,hi1,color)=>
    trim.quad(p(s,lo0,d0),p(s,lo1,d1),p(s,hi1,d1),p(s,hi0,d0),color);
  const rect=(s0,s1,y0,y1,d,color)=>face(s0,s1,y0,y0,y1,y1,d,color);

  const stone='#cfc8b7',cap='#e1dac8',shade='#a49c88',mortar='#aaa295';
  for(const q of panels){
    const {s0,s1,d0,d1,y0,y1,y2,y3}=q;
    const bed=Math.min(...[[s0,d0],[s0,d1],[s1,d1],[s1,d0]].map(x=>ground(...lakeHousePoint(...x))))-.25;
    trim.quad(p(s0,y0,d0),p(s0,y1,d1),p(s1,y2,d1),p(s1,y3,d0),stone);
    face(s0,s1,bed,bed,y1,y2,d1,shade);
    for(let y=Math.floor(bed/.23)*.23;y<Math.max(y1,y2)-.07;y+=.23){
      const left=Math.min(y1-.028,y+.019),right=Math.min(y2-.028,y+.019);
      if(left>bed&&right>bed)face(s0,s1,Math.min(y,left),Math.min(y,right),left,right,d1+.004,mortar);
    }
    face(s0,s1,y1-.087,y2-.087,y1,y2,d1+.014,cap);
    cross(s0,d0,d1,bed,bed,y0,y1,shade);
    cross(s1,d0,d1,bed,bed,y3,y2,shade);
  }

  const iron='#484944';
  function rail(r){
    const breaks=[r.start,...[walkTop,stairTop].filter(s=>s>r.start&&s<r.end),r.end];
    for(let i=1;i<breaks.length;i++){
      const a=breaks[i-1],b=breaks[i];
      const topA=railTop(a),topB=railTop(b);
      face(a,b,topA-.041,topB-.041,topA,topB,r.d-.026,iron);
      face(a,b,topA-.041,topB-.041,topA,topB,r.d+.026,iron);
      trim.quad(p(a,topA,r.d-.026),p(a,topA,r.d+.026),p(b,topB,r.d+.026),p(b,topB,r.d-.026),iron);
      const count=Math.ceil((b-a)/.24);
      for(let j=0;j<=count;j++){
        const s=a+(b-a)*j/count,y=height(...lakeHousePoint(s,r.d));
        if(y===null)continue;
        const post=j===0||j===count||j%6===0,half=post?.023:.010;
        rect(s-half,s+half,y,railTop(s)-.025,r.d,iron);
        if(post)cross(s,r.d-.023,r.d+.023,y,y,railTop(s),railTop(s),iron);
      }
    }
  }
  for(const r of lakeHouseHandrails)rail(r);

  // The stone hood projects over the entry. The photographed shadow line,
  // pale pilasters and glazed pair face onto the landing.
  const jamb=.98,spring=floor+2.14,crown=.96;
  const arch=(t,offset,d)=>p((jamb+offset)*Math.cos(t),spring+(crown+offset)*Math.sin(t),d);
  for(const side of [-1,1]){
    const s=side*1.08;
    rect(s-.11,s+.11,floor,spring,.26,stone);
    cross(s-side*.11,.02,.26,floor,floor,spring,spring,shade);
    rect(s-.16,s+.16,floor+.02,floor+.20,.31,cap);
    rect(s-.16,s+.16,spring-.14,spring+.02,.31,cap);
  }
  rect(-jamb,jamb,floor+.03,spring,.096,'#657067');
  rect(-.91,.91,floor+.04,spring-.046,.107,'#536158');
  for(const side of [-1,1]){
    const s=side*.46;
    rect(s-.30,s+.30,floor+1.02,spring-.18,.121,'#7e8d83');
    rect(s-.300,s+.300,floor+1.61,floor+1.65,.125,'#a7ab9a');
    rect(s-.018,s+.018,floor+1.02,spring-.18,.126,'#a7ab9a');
    rect(s-.24,s+.24,floor+.21,floor+.80,.121,'#616b5c');
    rect(side*.10-.023,side*.10+.023,floor+.79,floor+.95,.136,'#b9ac80');
  }
  rect(-.031,.031,floor+.03,spring,.125,'#737a69');
  rect(-jamb,jamb,spring-.045,spring+.025,.13,cap);
  for(let j=0;j<16;j++){
    const a=j*Math.PI/16,b=(j+1)*Math.PI/16;
    trim.tri(p(0,spring,.103),arch(a,-.044,.103),arch(b,-.044,.103),'#859080');
    trim.quad(arch(a,0,.05),arch(a,0,.74),arch(b,0,.74),arch(b,0,.05),shade);
    trim.quad(arch(a,0,.74),arch(a,.18,.74),arch(b,.18,.74),arch(b,0,.74),cap);
    trim.quad(arch(a,.18,.74),arch(b,.18,.74),arch(b,.19,.02),arch(a,.19,.02),stone);
  }
  for(const side of [-1,1]){
    const s=side*1.43,y=floor+1.86;
    rect(s-.075,s+.075,y,y+.30,.21,'#d9cba4');
    rect(s-.10,s+.10,y+.29,y+.35,.24,iron);
    rect(s-.088,s+.088,y-.038,y+.01,.23,iron);
  }

  // Short low beds border the masonry at the north and south toes.
  // Their dots are irregular leaf clumps, kept clear of the walk and rails.
  for(const [from,to] of [[4.85,5.61],[-10.7,-7.1]])for(let s=from;s<to;s+=.17){
    const d=from>0?2.86:2.15,y=ground(...lakeHousePoint(s,d)),r=.09+.039*Math.sin(s*23),top=y+.16+.065*Math.cos(s*31);
    const shade=Math.sin(s*41)>.2?'#64783b':'#53683b';
    trim.tri(p(s-r,y+.012,d),p(s+r,y+.01,d-.07),p(s,top,d),shade);
    trim.tri(p(s,y+.02,d-.11),p(s,y+.02,d+.09),p(s,top,d),shade);
  }
}
