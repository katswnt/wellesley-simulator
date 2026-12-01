import * as T from './vendor/three.module.min.js';
import {campusRoomKit} from './campus-room-kit.js';

const wood='#604835',dark='#3b3028',cream='#efe5cf',shade='#c8bca4',iron='#393633';

function crestChair(k,x,z,angle){
  const at=k.faceOnWall(x,z,angle),box=(u,y,v,w,h,d,col)=>k.b.box(...at(u,y,v),w,h,d,col,angle);
  box(0,.44,.007,.46,.065,.435,wood);
  for(const u of [-.178,.178])for(const v of [-.16,.16]){
    const h=v<0?.94:.415;box(u,h/2,v,.044,h,.046,dark);
  }
  for(const u of [-.09,0,.09])box(u,.684,-.17,.042,.38,.038,wood);
  box(0,.895,-.171,.432,.16,.060,wood);
  const shield=(v,y,s,col)=>{
    const p=(u,h)=>at(u*s,y+h*s,v);
    k.face(p(-.069,.057),p(.069,.057),p(.055,-.026),p(0,-.084),col);
    k.face(p(-.069,.057),p(0,-.084),p(-.055,-.026),p(-.069,.057),col);
  };
  for(const face of [-1,1]){
    const v=-.171+face*.032;
    shield(v,.91,1,'#b69b63');shield(v+face*.002,.913,.76,'#5a5650');
    box(0,.917,v+face*.004,.061,.012,.005,'#bba568');
  }
  k.solid(x,z,.46,.46);
}

function ringLight(k,x,z,r){
  const height=k.H-1.00,b=k.b,count=12;
  b.round(x,k.H-.045,z,.24,.08,.24,iron);
  b.round(x,k.H-.34,z,.025,.64,.025,iron);
  for(let i=0;i<count;i++){
    const a=2*Math.PI*i/count,mid=a+Math.PI/count;
    const u=x+r*Math.cos(a),v=z+r*Math.sin(a);
    b.box(x+r*Math.cos(mid)*Math.cos(Math.PI/count),height,z+r*Math.sin(mid)*Math.cos(Math.PI/count),
      2*r*Math.sin(Math.PI/count)+.018,.088,.048,iron,-mid-Math.PI/2);
    if(i%3===0){
      const reach=r*.50;
      b.box(x+reach*Math.cos(a),height+.19,z+reach*Math.sin(a),.022,Math.hypot(r,.38),.022,iron,-a,0,-Math.atan2(r,-.38));
    }
    if(i%2===0){
      b.round(u,height+.032,v,.104,.084,.104,iron);
      b.round(u,height+.146,v,.076,.169,.076,'#fff3ce');
    }
  }
}

function framedDoor(k){
  const b=k.b,z=-k.D+.12;
  b.box(0,1.25,z,2.65,2.50,.17,'#493d36');
  for(const s of [-1,1]){
    b.box(s*.56,1.075,z+.105,1.06,2.13,.075,'#755643');
    b.box(s*.56,1.39,z+.149,.69,.97,.030,'#aca595');
    b.box(s*.56,.54,z+.147,.74,.65,.030,wood);
    b.round(s*.12,.96,z+.19,.040,.20,.040,'#a98e62');
    b.box(s*1.39,1.39,z+.09,.29,2.78,.24,cream);
    b.box(s*1.39,1.33,z+.21,.18,2.54,.082,'#d8cfbc');
    b.box(s*1.39,.17,z+.16,.35,.34,.29,cream);
    b.box(s*1.39,2.69,z+.16,.40,.20,.31,cream);
  }
  for(const [y,w,h,d,col] of [[2.47,2.24,.35,.16,'#c1baaa'],[2.80,3.22,.18,.32,cream],[2.94,3.40,.10,.41,shade],[3.03,3.50,.09,.45,cream]]){
    b.box(0,y,z+.10,w,h,d,col);
  }
}

export function buildTowerDiningRoom(group,b,p){
  const k=campusRoomKit(group,b,p),{W,D,H}=k;
  k.shell('#e2d6bd','#b09473','#e8dfcd');
  group.add(new T.HemisphereLight('#f7f2e9','#c7bba7',1.03));
  for(const s of [-1,1]){
    for(const z of [-4.6,0,4.6]){
      k.window(s*W,z,-s*Math.PI/2,3.35,.87,2.18,3);
      b.box(s*3.08,H*.5,z,.41,H,.41,cream);k.solid(s*3.08,z,.58,.58);
      for(const [y,w,h,col] of [[.13,.58,.26,shade],[.31,.52,.09,cream],[H-.36,.49,.21,cream],[H-.19,.63,.14,shade],[H-.07,.72,.12,cream]]){
        b.box(s*3.08,y,z,w,h,w,col);
      }
    }
    b.box(s*3.08,H-.105,0,.59,.22,2*D,cream);
    for(const z of [-3.85,1.5,5.18]){
      const x=s*5.12,r=.73;
      k.table(x,z,2*r,2*r,.78,true,'#80664e');
      for(let i=0;i<4;i++){
        const a=.22+i*Math.PI/2,reach=r+.23;
        crestChair(k,x-Math.sin(a)*reach,z-Math.cos(a)*reach,a);
      }
    }
  }
  framedDoor(k);
  const cz=-.43,length=6.85;
  b.box(0,.778,cz,1.31,.088,length,'#85684b');
  b.box(0,.710,cz,1.22,.075,length-.12,wood);
  for(const z of [-2.58,0,2.58]){
    b.box(0,.373,cz+z,.59,.63,.15,wood);b.box(0,.088,cz+z,.94,.14,.25,dark);
  }
  b.box(0,.26,cz,.088,.11,length-.52,dark);k.solid(0,cz,1.31,length);
  for(const s of [-1,1])for(let i=-3;i<=3;i++)crestChair(k,s*.94,cz+i*.90,-s*Math.PI/2);
  for(const s of [-1,1])crestChair(k,0,cz+s*(length/2+.34),s>0?Math.PI:0);
  for(const z of [-4.65,.05,4.65])ringLight(k,0,z,.69);
  return k.finish();
}
