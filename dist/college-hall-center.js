// The two photographs of Center show round ground-floor arches beneath
// lighter posts, pierced rails, checkered marble and a planted basin.
// The stairs meet a single accessible gallery. No unverified wings are open.
import {seeded} from './landscape-kit.js';
import {columns,stair} from './college-hall-site.js';

export function buildHallCenter(k){
  const {batch,post,rod,ball,horizontal,box,face}=k;
  const plaster='#f5dfb6',wood='#693e2b',mahogany='#4d2d20',gold='#cd9b55',
    oak='#b07a4a',cream='#ffecca',granite='#a79987',leaves=['#47663f','#678648','#385f3e','#819c51'];
  const random=seeded(214);
  function picture(f,u,y,w,h){
    f.trim(u,y,w+.21,h+.21,.083,mahogany,.05);
    f.trim(u,y,w+.11,h+.11,.06,gold,.12);
    batch('art').quad(f.point(u-w/2,y-h/2,.165),f.point(u+w/2,y-h/2,.165),
      f.point(u+w/2,y+h/2,.165),f.point(u-w/2,y+h/2,.165),'#fff5da');
  }
  function wall(f,u,w){
    f.panel(u,-.13,w,19.4,plaster,0);
    for(let level=0;level<5;level++){
      const y=level===0?0:stair.rise+(level-1)*3.92;
      f.panel(u,y,w,.86,wood,.03);
      for(let i=0;i<Math.round(w/.77);i++)
        f.panel(u-w/2+.4+i*w/Math.round(w/.77),y+.14,w/Math.round(w/.77)-.1,.56,'#81513b',.043);
      f.trim(u,y+.85,w,.115,.122,mahogany,.07);
      f.trim(u,y+.93,w,.035,.134,gold,.08);
      f.trim(u,y+3.61,w,.17,.32,cream,.09);
    }
  }
  const east=face(9.94,-.33,-1,0),west=face(-9.94,-.33,1,0),rear=face(0,8.55,0,-1);
  wall(east,0,17.86);wall(west,0,17.86);wall(rear,0,19.96);
  const front=face(0,-9.22,0,1);
  for(const s of [-1,1]){
    wall(front,6*s,8);
    wall(face(s*2.06,-12.61,-s,0),0,6.78);
    box(s*1.98,1.87,-9.26,.18,3.73,.34,oak);
  }
  front.panel(0,3.74,4.06,15.53,plaster,0);
  for(let j=0;j<4;j++){
    const y=stair.rise+j*3.92;
    front.panel(0,y,4.01,.86,wood,.03);
    front.trim(0,y+.85,4,.115,.122,mahogany,.07);
    front.trim(0,y+.93,4,.035,.134,gold,.08);
    front.trim(0,y+3.61,4,.17,.32,cream,.09);
    front.trim(0,y+1.62,3.61,3.13,.23,wood,.04);
    front.panel(0,y+.17,3.22,2.86,'#dfdfc2',.177,'light',3.22);
    for(const x of [-.53,.53])front.trim(x,y+1.6,.106,2.87,.17,mahogany,.21);
  }
  box(0,3.72,-9.25,4.14,.24,.39,wood);
  for(const f of [east,west,front,rear]){
    for(const s of [-1,1]){
      if(f!==rear)picture(f,s*5.2,2.27,2.12,1.54);
      if(f!==front)picture(f,s*5.87,6.43,2.42,1.61);
      if(f===front||f===rear)picture(f,s*4.29,10.42,2.27,1.53);
    }
  }
  // Floor, central stone apron and runner along the arrival corridor.
  horizontal(0,.006,-.36,20,17.84,'#a16d4b','boards',3.16);
  horizontal(0,.007,-12.61,4.2,6.79,'#bc8a5d','boards',3.16);
  horizontal(0,.013,-12.5,2.62,6.4,'#8b3931');
  for(const s of [-1,1])for(const x of [1.19,1.09])horizontal(x*s,.016,-12.5,.038,6.39,gold);
  box(0,4,-12.63,4.24,.21,6.85,cream);
  for(let i=0;i<22;i++)for(let j=0;j<14;j++){
    horizontal((i-10.5)*.52,.025,(j-6.5)*.51,.52,.51,(i+j)%2?'#efe3ce':'#c5b69e');
  }
  for(const s of [-1,1]){
    horizontal(0,.024,s*3.63,11.7,.12,wood);
    horizontal(s*5.78,.024,0,.12,7.26,wood);
  }
  function gallery(x,z,w,d,y){
    box(x,y-.153,z,w,.299,d,cream);
    horizontal(x,y+.006,z,w,d,'#b78250','boards',3.2);
  }
  function rail(f,width,y){
    for(const [dy,h,d,color] of [[.03,.19,.26,oak],[-.17,.15,.18,wood],[-.3,.08,.26,gold],[.89,.105,.145,wood],[.98,.073,.19,mahogany]])
      f.trim(0,y+dy,width,h,d,color);
    f.panel(0,y+.1,width,.77,wood,0,'iron',.77);
  }
  for(let i=0;i<4;i++){
    const y=stair.rise+i*3.92;
    gallery(0,-6.19,13.6,6.08,y);
    gallery(0,5.86,19.9,5.42,y);
    for(const s of [-1,1]){
      gallery(s*6.1,0,1.4,6.3,y);
      if(i===0){
        gallery(s*8.39,-7.04,3.18,4.38,y);
        gallery(s*9.61,-.85,.73,8,y);
        gallery(s*6.87,-.85,.14,8,y);
      }else gallery(s*8.39,-3.04,3.18,12.38,y);
      rail(face(0,s*3.15,0,-s),10.8,y);
      rail(face(5.4*s,0,-s,0),6.3,y);
    }
    for(const [x,z] of columns){
      post(x,y+1.79,z,.099,3.58,wood);
      post(x,y+.53,z,.137,1.06,mahogany);
      for(const dy of [.04,.87,1.08,3.37,3.51])post(x,y+dy,z,.159,.073,gold);
    }
  }

  // Ten full-height granite shafts. A shallow return on each arch gives
  // visitors walking underneath a finished soffit on both sides.
  for(const [x,z] of columns){
    horizontal(x,.028,z,1.66,1.42,'#462d1c','shade',1.66);
    box(x,.118,z,.58,.21,.58,cream);
    post(x,1.9,z,.17,3.43,granite);
    for(const [y,r,h] of [[.23,.267,.107],[.33,.225,.1],[2.87,.2,.108],[2.98,.246,.11],[3.08,.291,.14]])post(x,y,z,r,h,cream);
    box(x,3.21,z,.57,.129,.57,cream);
  }
  function arc(f,u,r,rise){
    f.arch(u,3.14,r,rise,0,.181,plaster,'wall',4.09);
    f.arch(u,3.14,r,rise,.118,.219,cream);
    f.arch(u,3.14,r,rise,.362,.181,'#d5bb95','soffit');
    f.arch(u,3.14,r,rise,.026,.226,gold);
  }
  for(const s of [-1,1]){
    for(const normal of [-1,1]){
      const f=face(0,3.15*s,0,normal);
      for(const x of [-4.05,-1.35,1.35,4.05])arc(f,x,1.35,.792);
      arc(face(5.4*s,0,normal,0),0,3.15,.811);
    }
  }

  // The back of the lower court is closed with paneling directly under the landing.
  box(0,2.02,3.26,19.8,4.05,.32,'#f3dcba');
  box(0,.56,3.052,19.74,1.12,.15,wood);
  for(let i=-12;i<=12;i++)box(i*.78,.52,2.96,.055,.92,.088,oak);
  box(0,1.08,2.973,19.86,.09,.13,gold);
  picture(face(0,3.068,0,-1),0,2.18,2.15,1.42);
  for(const sign of [-1,1]){
    const x=stair.x*sign,run=(stair.end-stair.start)/stair.count;
    for(let i=0;i<stair.count;i++){
      const height=(i+1)*stair.rise/stair.count,z=stair.start+(i+.5)*run;
      box(x,height/2,z,2*stair.halfWidth,height,run,wood);
      box(x,height-.027,z,2*stair.halfWidth,.054,run+.039,oak);
      box(x,height-.023,z,1.46,.052,run+.01,'#8c4537');
      for(const side of [-1,1]){
        const px=x+side*(stair.halfWidth-.034);
        post(px,height+.44,z,.04,.9,mahogany);
        if(!i||i===stair.count-1){
          post(px,height+.46,z,.103,1.03,wood);ball(px,height+1.02,z,.133,.133,.133,gold);
        }
      }
    }
    for(const side of [-1,1]){
      const px=x+side*(stair.halfWidth-.034);
      rod([px,.963,stair.start],[px,stair.rise+.963,stair.end],.076,mahogany);
    }
    // Along the second-floor cutout.
    for(const x of [5.89,6.42,9.48])post(sign*x,stair.rise+.48,3.15,.058,.97,mahogany);
    box(sign*6.08,stair.rise+.98,3.15,1.36,.097,.12,mahogany);
    box(sign*9.59,stair.rise+.98,3.15,.65,.097,.12,mahogany);
  }

  // Raised, clipped-corner marble basin with a layered lip.
  const outline=[[-3.74,-1.84],[3.74,-1.84],[4.44,-1.15],[4.44,1.15],[3.74,1.84],[-3.74,1.84],[-4.44,1.15],[-4.44,-1.15]];
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length];
    batch().tri([0,.431,0],[x,.431,z],[u,.431,v],'#433928');
    for(const [y,h,w,col] of [[.228,.42,.157,'#d1bfa6'],[.1,.1,.22,cream],[.393,.063,.21,'#b79d82'],[.484,.133,.28,cream]]){
      box((x+u)/2,y,(z+v)/2,Math.hypot(x-u,z-v)+.045,h,w,col,-Math.atan2(v-z,u-x));
    }
  }
  // Fronds are bent ribs with pairs of tapered blades. They scale down
  // to ferns around the rim and up to palms visible from the first gallery.
  function palm(x,z,h,size,count){
    post(x,.43+h/2,z,.041*size,h,'#775032');
    for(let i=0;i<count;i++){
      const a=i*2.4+random()*.38,dx=Math.cos(a),dz=Math.sin(a);
      const spread=size*(.75+random()*.53),lift=.47+random()*.8,color=leaves[i%leaves.length];
      function point(t,off=0,down=0){
        return [x+dx*spread*t+dz*off,.43+h+spread*t*(lift-.93*t)-down,z+dz*spread*t-dx*off];
      }
      for(let j=0;j<10;j++){
        const t=j*.1,a=point(t),b=point(t+.1),w=spread*(.024+.122*Math.sin(t*Math.PI));
        if(h>1.2)rod(a,b,.009,'#78904c');
        for(const sign of [-1,1]){
          const tip=point(t+.19,sign*w,w*.68);
          batch().tri(a,b,tip,color);
          batch().tri(a,tip,point(t+.132,sign*w,w*.73),color);
        }
      }
    }
  }
  for(const p of [[-2.83,0,2.13,1.78,14],[-1,.56,3.42,2.31,17],[1.27,-.5,2.78,1.92,16],[2.91,.21,1.7,1.41,12]])palm(...p);
  for(let i=0;i<44;i++)palm(random()*7.4-3.7,random()*2.27-1.135,.29+random()*.65,.38+random()*.58,9);
  for(const sign of [-1,1]){
    for(const x of [-4.1,-1.35,1.35,4.1]){
      const z=sign*1.25;
      for(let j=0;j<13;j++){
        const py=.86+random()*.58,px=x+random()*.7-.35,pz=z+random()*.63-.315;
        rod([x,.48,z],[px,py,pz],.015,leaves[j%4]);
        const a=(px+x)/2,b=(py+.48)/2,c=(pz+z)/2;
        batch().tri([a,b,c],[a+.13,b+.11,c],[a+.23,b+.16,c+.14],leaves[j%4]);
        k.instance('foliage').add(px,py,pz,.088,.076,.078,j%3?'#fff4dd':'#d9916f');
      }
    }
  }
  // Gas pendants at the entrance and around the court.
  function pendant(x,z){
    post(x,3.61,z,.022,.8,wood);
    ball(x,3.21,z,.096,.118,.096,gold);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,px=x+Math.cos(a)*.373,pz=z+Math.sin(a)*.373;
      rod([x,3.2,z],[px,3.01,pz],.02,gold);
      post(px,3.11,pz,.027,.22,wood);ball(px,3.27,pz,.119,.136,.119,'#fff9dd');
    }
  }
  for(const x of [-4,0,4])pendant(x,-6.22);
  pendant(0,-12.39);
  // A vaulted skylight, centered on the inner court.
  const y=20.62;
  for(const sign of [-1,1]){
    const z=sign*4.26;
    for(let i=-6;i<6;i++){
      batch('light').quad([i,y,z],[i+1,y,z],[i+1,y+1.81,0],[i,y+1.81,0],'#fff9ed');
      rod([i,y,z],[i,y+1.81,0],.052,wood);
    }
    batch('light').tri([sign*6,y,-4.26],[sign*6,y,4.26],[sign*6,y+1.81,0],cream);
    rod([-6,y,z],[6,y,z],.082,gold);
    box(0,19.68,z,12,1.99,.17,cream);
    box(sign*6,19.68,0,.17,1.99,8.52,cream);
  }
  rod([-6,y+1.81,0],[6,y+1.81,0],.094,wood);
  for(const s of [-1,1]){
    box(0,19.16,s*6.96,20,.19,5.47,cream);
    box(s*8,19.13,0,4,.26,8.53,cream);
  }
}
