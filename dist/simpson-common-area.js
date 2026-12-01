import {campusRoomKit} from './campus-room-kit.js';

// WCW's 2025 photograph shows tapered upholstered chairs with a continuous,
// curved back. Make the striped inner and outer surfaces in the room's batch.
function barrelChair(k,x,z,angle){
  const stripes=['#baa996','#ad8b77','#d1c1a6','#bfae98','#958578','#b79b84','#d8c9b0'];
  const point=(arc,r,y)=>[x+r*Math.sin(arc+angle),y,z+r*Math.cos(arc+angle)];
  for(let i=0;i<48;i++){
    const a=-2.04+4.08*i/48,b=-2.04+4.08*(i+1)/48;
    const height=t=>.59+.22*Math.cos(t);
    const l=point(a,.455,height(a)),r=point(b,.455,height(b)),il=point(a,.358,height(a)-.012),ir=point(b,.358,height(b)-.012);
    const tone=stripes[(i*9+Math.floor(i/6))%stripes.length];
    k.face(point(a,.375,.075),point(b,.375,.075),r,l,tone);
    k.face(il,ir,point(b,.335,.38),point(a,.335,.38),tone);
    k.face(l,r,ir,il,'#c9bba1');
  }
  k.b.round(x,.23,z,.752,.33,.752,'#b6a18a');
  k.b.round(x,.405,z,.705,.11,.705,'#c3b099');
  k.solid(x,z,.85,.85);
}

function bookcase(k,x,z){
  const {b}=k,span=2.65,height=2.10,depth=.295;
  const covers=['#8b584a','#c6b076','#b6b6a8','#405970','#665a50','#a77f46','#e1dbc8','#757b62'];
  b.box(x-.10,height/2,z,.055,height,span,'#6c4b34');
  for(const offset of [-span/2,0,span/2])b.box(x,height/2,z+offset,depth,height,.052,'#9e724c');
  for(let row=0;row<6;row++){
    const y=.095+row*.335;
    b.box(x,y,z,depth+.035,.042,span+.045,'#ae8255');
    let cursor=-span/2+.055;
    for(let i=0;i<42&&cursor<span/2-.09;i++){
      if(Math.abs(cursor)<.049)cursor=.056;
      const w=.030+.010*((i*7+row)%6),h=.213+.017*((i+row*3)%6);
      b.box(x+.012,y+.025+h/2,z+cursor+w/2,.205,h,w,covers[(i*3+row*5)%covers.length]);
      if(i%4===1)b.box(x+.116,y+h*.70,z+cursor+w/2,.008,.014,w*.78,'#d5ccae');
      cursor+=w+.007;
    }
  }
  b.box(x,height,z,depth+.045,.052,span+.065,'#8f6745');
  k.solid(x,z,depth,span);
}

export function buildSimpsonCommonArea(group,b,p){
  const k=campusRoomKit(group,b,p),{W,D,H}=k;
  k.shell('#e7e2d8','#34404a','#e5e2d8');
  // The small contrasting tufts follow alternating directions on the carpet tiles.
  for(let i=0;i<10;i++)for(let j=0;j<12;j++){
    const w=p.width/10,d=p.depth/12,x=-W+(i+.5)*w,z=-D+(j+.5)*d;
    for(let n=0;n<7;n++){
      if((i+j)%2)k.floor(x+(n-3)*w/7,z,.010,d-.012,'#3e4851',.003);
      else k.floor(x,z+(n-3)*d/7,w-.012,.010,'#3b4651',.003);
    }
  }
  k.window(.94,-D,0,1.17,.85,1.48,2);
  for(const x of [.28,1.60])b.box(x,1.59,-D+.112,.078,1.67,.095,'#f1ece2');
  b.box(.94,2.42,-D+.107,1.46,.10,.13,'#f0ebe1');
  b.box(.94,.796,-D+.128,1.47,.09,.22,'#f8f1e6');
  for(let i=0;i<25;i++)b.round(.23+i*.058,.337,-D+.202,.052,.47,.19,'#d4cfc1');
  b.box(.94,.49,-D+.18,1.48,.073,.12,'#ddd6c9');
  k.solid(.94,-D+.18,1.5,.24);
  bookcase(k,-W+.195,-.56);
  k.sofa(W-.57,-.17,2.39,'#a85639',-Math.PI/2);
  barrelChair(k,-.68,.85,0);
  barrelChair(k,.15,-1.49,Math.PI);
  k.table(.16,-.19,.76,1.48,.44,true,'#a9764c');
  k.table(W-.59,1.59,.62,.65,.51,true,'#ad7b50');
  k.table(W-.68,-1.97,.48,.48,.60,true,'#a9764c');
  b.round(W-.68,.78,-1.97,.10,.34,.10,'#846d55');
  const lamp=k.faceOnWall(W-.68,-1.97,0);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,c=(i+1)*Math.PI/6;
    k.face(lamp(Math.cos(a)*.17,.90,Math.sin(a)*.17),lamp(Math.cos(c)*.17,.90,Math.sin(c)*.17),
      lamp(Math.cos(c)*.076,1.09,Math.sin(c)*.076),lamp(Math.cos(a)*.076,1.09,Math.sin(a)*.076),'#e8d7b5');
  }
  // A simple color study stands in for the framed orange-and-yellow print.
  b.box(-.91,1.53,-D+.082,.72,.97,.045,'#443a35');
  b.box(-.91,1.60,-D+.109,.64,.73,.017,'#ac5c3b');
  b.box(-.91,1.19,-D+.110,.64,.10,.018,'#c5a653');
  k.strip(.06,-.63,.60,.58,H-.048);
  return k.finish();
}
