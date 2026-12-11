import {addDoorwayLettering} from './doorway-lettering.js';
import {sillClears} from './landscape-kit.js';

const stone='#c7bda6',light='#ded4bd',shadow='#8d8373';

function stoneSurround(trim,pt){
  function arch(half,head,depth){
    const points=[pt(-half,-.06,depth)],spring=1.96;
    for(let i=-12;i<=12;i++){
      const u=i/12,a=Math.abs(u),y=spring+(head-spring)*Math.sqrt((1-a)*(1+.35*a));
      points.push(pt(half*u,y,depth));
    }
    points.push(pt(half,-.06,depth));return points;
  }
  const band=(a,b,col)=>{for(let i=0;i<a.length-1;i++)trim.quad(a[i],a[i+1],b[i+1],b[i],col);};
  const opening=arch(.89,2.85,.09);
  const center=pt(0,1.32,.09);
  for(let i=0;i<opening.length-1;i++)trim.tri(center,opening[i],opening[i+1],'#26302c');
  const outer=arch(1.37,3.42,.13),lip=arch(1.32,3.36,.27);
  band(outer,lip,shadow);
  band(lip,arch(1.18,3.20,.27),light);
  band(arch(1.18,3.20,.27),arch(1.12,3.10,.205),stone);
  band(arch(1.12,3.10,.205),arch(1.04,3.02,.23),light);
  band(arch(1.04,3.02,.23),opening,shadow);
  const top=arch(.89,2.85,.10).slice(1,-1);
  for(let i=0;i<top.length-1;i++){
    const a=top[i],b=top[i+1],y=pt(0,1.96,.10)[1];
    trim.quad([a[0],y,a[2]],[b[0],y,b[2]],b,a,stone);
  }
}

export function addPendletonQuadDoor(scene,{trim,doors},vert,t,grade,ground){
  const pt=(u,y,d)=>vert(t+u,grade+y,d);
  const panel=(x0,x1,y0,y1,d,c)=>trim.quad(pt(x0,y0,d),pt(x1,y0,d),pt(x1,y1,d),pt(x0,y1,d),c);
  // The College history's figure 6a shows this modest portal under the east
  // dormer. Dimensions, green paint and joinery are approximate.
  stoneSurround(trim,pt);
  // Tint the solid sill swatch of the shared door texture. This real leaf
  // surface also lets the campus geometry audit measure the drawn threshold.
  doors.quad(pt(-.86,-.05,.115),pt(.86,-.05,.115),pt(.86,2.06,.115),pt(-.86,2.06,.115),
    '#46745f',[[.5,.03],[.5,.03],[.5,.03],[.5,.03]]);
  panel(-.48,.48,0,2.06,.135,'#263d35');
  for(const x of [-.47,-.17,.13]){
    panel(x+.025,x+.29,1.04,1.91,.145,'#658080');
    for(const y of [1.31,1.63])panel(x+.025,x+.29,y,y+.023,.15,'#b8c0af');
    panel(x+.025,x+.29,.17,.86,.145,'#375147');
  }
  for(const x of [-.81,.51])for(const [low,hi] of [[.17,.86],[1.04,1.91]])if(sillClears(ground,pt(x,low,.142),pt(x+.29,low,.142)))panel(x,x+.29,low,hi,.142,'#3c594b');
  panel(.32,.37,.83,1.02,.163,'#bdad83');
  trim.quad(pt(-1.24,.025,.095),pt(1.24,.025,.095),pt(1.24,.025,.60),pt(-1.24,.025,.60),stone);
  // Contemporary simulator wayfinding is a separate plaque beside the door.
  // No undocumented words are carved into the arch.
  panel(1.52,2.46,1.33,1.65,.12,'#31483f');
  addDoorwayLettering(scene,[pt(1.54,1.34,.135),pt(2.44,1.34,.135),pt(2.44,1.64,.135),pt(1.54,1.64,.135)],
    'Pendleton East',{font:'56px Arial, sans-serif',ink:'#f6f0dc',highlight:null,tracking:1});
}


// KieranTimberlake’s before/after drawings register the old doorway halfway
// down the west wing. The College’s November 2021 photo shows the carved arch
// above masonry infill. Daderot’s 2011 close-up records the word and emblem.
export function addPendletonChemistryArch(scene,trim,vert,t,grade){
  const pt=(u,y,d)=>vert(t+u,grade+y,d);
  stoneSurround(trim,pt);
  // The infill is laid as coursed ashlar behind the jambs, so the arch reads as a
  // walled-up doorway rather than an opening missing its leaf. Joints are drawn
  // as the bed showing between blocks; the coursing itself is illustrative.
  trim.quad(pt(-.89,-.06,.11),pt(.89,-.06,.11),pt(.89,1.95,.11),pt(-.89,1.95,.11),'#8f8a7b');
  const tones=['#bdb9a9','#b3af9f','#c3beae'],courses=6,rise=2.01/courses;
  for(let row=0;row<courses;row++){
    const lo=-.06+row*rise,hi=lo+rise,joints=row%2?[-.89,-.3,.3,.89]:[-.89,-.6,0,.6,.89];
    for(let i=0;i+1<joints.length;i++){
      const l=joints[i]+(i?.007:0),r=joints[i+1]-(i+2<joints.length?.007:0);
      trim.quad(pt(l,lo+(row?.007:0),.113),pt(r,lo+(row?.007:0),.113),pt(r,hi-.007,.113),pt(l,hi-.007,.113),tones[(row*2+i)%3]);
    }
  }
  trim.quad(pt(-.89,1.95,.11),pt(.89,1.95,.11),pt(.89,1.97,.11),pt(-.89,1.97,.11),shadow);
  addDoorwayLettering(scene,[pt(-.69,1.99,.116),pt(.69,1.99,.116),pt(.69,2.21,.116),pt(-.69,2.21,.116)],
    'CHEMISTRY',{font:'56px Georgia, serif',ink:'#8d816c',highlight:'#e5dcc7',tracking:4});
  // Two round vessels and a burner connected by the raised retort tube.
  function line(x0,y0,x1,y1,width,col){
    const dx=x1-x0,dy=y1-y0,k=.5*width/Math.hypot(dx,dy),u=-dy*k,v=dx*k;
    trim.quad(pt(x0+u,y0+v,.122),pt(x1+u,y1+v,.122),pt(x1-u,y1-v,.122),pt(x0-u,y0-v,.122),col);
  }
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      const a=2*Math.PI*i/12,b=2*Math.PI*(i+1)/12;
      trim.tri(pt(side*.22,2.34,.135),pt(side*.22+.063*Math.cos(a),2.34+.063*Math.sin(a),.125),
        pt(side*.22+.063*Math.cos(b),2.34+.063*Math.sin(b),.125),i<6?'#d7cdb8':'#aa9e89');
    }
    line(side*.22,2.40,side*.22,2.47,.021,shadow);
    line(side*.22,2.47,side*.17,2.51,.021,shadow);
    line(side*.17,2.51,0,2.51,.021,shadow);
    line(side*.23,2.32,side*.23,2.24,.014,shadow);
    line(side*.28,2.23,side*.16,2.23,.012,shadow);
  }
  line(-.045,2.24,.045,2.24,.015,shadow);
  line(0,2.25,0,2.30,.022,shadow);
  trim.tri(pt(-.022,2.31,.12),pt(.015,2.31,.12),pt(.009,2.37,.12),shadow);
}
