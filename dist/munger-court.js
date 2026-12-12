// The College's 18 October 2017 photograph of Munger Hall (CPA_20171018_ACH_Munger_0268) looks
// into the court from the lawn. Two stone flights climb beside limestone pavilions to corner
// landings, turn inward up shorter flights and meet on a central landing behind an iron panel,
// over a green door at lawn level. Every flight is masonry down to the ground.
// The 2021 survey (returns of every class, read on the court's axes) gives the plan and levels:
// lawn 42.8 m at the stair foot, corner landings 44.6 m, court 45.8 m, pavilion terraces 46.5 m.
// The flights start 3.3 m north of the wings' south ends and the court begins 5.3 m beyond that.
// The survey lies about 1.2 m east of the mapped outline, so the plan is centred between the wings
// as drawn. Riser counts, the door, the window and the ironwork are estimates from the photograph.
// How anyone reaches the pavilion terraces is not in the photograph: they are closed to walkers.
const origin=[-46.8,-261.30],cs=.99967,sn=.0258;
// Court axes: u runs east and s north into the court, from the wings' south ends.
const c=.61,west=-12.05,east=13.27,wingWest=-13.45,wingEast=13.37;
const level=45.78,mid=44.60,deck=46.50,lawn=42.78;
// Half-widths about the axis: the recess between the pavilions, the side flights' inner edges, the central landing.
const R=4.9,inner=2.7,hub=.9;
const foot=3.3,turn=6.5,edge=8.6,front=5.4,rear=12,fade=[12.6,14.2],apron=-1.5;
const rises=11,turns=7,rail=.9,kerb=.17,stringer=.28;
function local(x,z){return [(x-origin[0])*cs-(z-origin[1])*sn,-(x-origin[0])*sn-(z-origin[1])*cs];}
const plan=(u,s)=>[origin[0]+cs*u-sn*s,origin[1]-sn*u-cs*s];
const inside=(x,z)=>x> -60.8&&x< -33&&z> -277&&z< -258;
// The walker stands on the drawn treads: each height is the top of the tread underfoot.
const sideTop=(s,low)=>low+(mid-low)*Math.min(rises,Math.floor((s-foot)*rises/(turn-foot))+1)/rises;
const turnTop=a=>a<=hub?level:mid+(level-mid)*Math.min(turns,Math.floor((inner-a)*turns/(inner-hub))+1)/turns;
// The survey has no ground return between the stair foot and the court, so the grid ramps across
// the gap. The court floor is carried level over that ramp and eases onto the measured court.
const courtFloor=(s,ground)=>{const back=Math.min(1,Math.max(0,(s-fade[0])/(fade[1]-fade[0])));return level*(1-back)+ground*back;};

// Two paths approaching from the north end on the level rear strip.
export const mungerRearWalk=[[wingWest,rear],[wingWest,fade[1]],[wingEast,fade[1]],[wingEast,rear]].map(([u,s])=>plan(u,s));
// The south walk meets a 1.9 m strip that bends towards the green door.
// The cut includes its kerbs so neither projects through the apron.
export const mungerDoorWalk=[[.7,apron],[3.5,apron],[3.5,apron+1],[.7,apron+1]].map(([u,s])=>plan(u,s));
// The stair, the court floor, the pavilions and the walk to the door: no lawn, planting or mapped path is drawn through them.
export function mungerCourtPaving(x,z){
  if(!inside(x,z))return false;
  const [u,s]=local(x,z);
  if(u<wingWest||u>wingEast||s>fade[1])return false;
  return Math.abs(u-c)<R+.3?s>foot-.3||(s>apron&&u>c-1.2&&u<3.2):s>front-.3;
}
export function mungerCourtHeight(x,z,terrain){
  if(!inside(x,z))return null;
  const [u,s]=local(x,z),a=Math.abs(u-c);
  if(s<foot||s>fade[1]||u<wingWest||u>wingEast)return null;
  if(a>R&&s<=rear)return s<front?null:deck+.02;
  if(s>=edge)return courtFloor(s,terrain(x,z));
  if(a>=inner)return s>=turn?mid:sideTop(s,terrain(...plan(c+Math.sign(u-c)*(inner+R)/2,foot)));
  return s<turn?null:turnTop(a);
}
export function mungerCourtBarrier(x,z,feet=-Infinity){
  if(!inside(x,z))return false;
  const [u,s]=local(x,z),a=Math.abs(u-c),near=(v,w)=>Math.abs(v-w)<.21;
  if(u<wingWest||u>wingEast||s<foot-.21||s>rear)return false;
  // A pavilion is solid below its terrace. Up there a rail guards the lawn side and the stair side.
  if(a>R&&s>front)return feet<deck-.17||(feet<deck+rail&&(s<front+.42||a<R+.42));
  // The wall with the green door, and the rail that stands on it.
  if(near(s,turn)&&a<inner)return feet<turnTop(a)+rail;
  // The stringers and handrails either side of each lower flight.
  if(s<turn)return (near(a,inner)||near(a,R))&&feet<sideTop(Math.max(foot,s),lawn)+rail;
  // The court's retaining wall and rail, open only at the central landing.
  return near(s,edge)&&a>hub&&feet<level+rail;
}
export function addMungerCourt(batch,terrain){
  const point=(u,y,s)=>{const [x,z]=plan(u,s);return [x,y,z];};
  const ground=(u,s)=>terrain(...plan(u,s));
  const stone='#aaa999',joint='#828778',cap='#c2bfad',tread='#bbbaac',riser='#92968b',iron='#3b423d',paved='#a5a296',grass='#899466';
  const flat=(u,v,s,t,y,tone)=>batch.quad(point(u,y,s),point(v,y,s),point(v,y,t),point(u,y,t),tone);
  const upright=(a,b,lo,hi,tone)=>batch.quad(point(a[0],lo,a[1]),point(b[0],lo,b[1]),point(b[0],hi,b[1]),point(a[0],hi,a[1]),tone);
  // An ashlar face between two plan points. Courses hang from one datum, so they run level
  // round every corner and along the stepped stringers; n points toward the viewer.
  const wall=(a,b,lo,hi,n,tone=stone)=>{
    upright(a,b,lo,hi,tone);
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),at=t=>[a[0]+(b[0]-a[0])*t/len+n[0]*.012,a[1]+(b[1]-a[1])*t/len+n[1]*.012];
    for(let j=Math.floor((lo-level)/.46);level+j*.46<hi;j++){
      const h=level+j*.46,y0=Math.max(lo,h),y1=Math.min(hi,h+.46);
      if(h>lo+.03)upright(at(0),at(len),h,h+.018,joint);
      for(let t=.3+(j&1)*.58;t<len-.1;t+=1.16)upright(at(t),at(t+.014),y0,y1,joint);
    }
  };
  const bar=([u,s,y],[v,t,w],h)=>batch.quad(point(u,y+h,s),point(v,w+h,t),point(v,w+h+.045,t),point(u,y+h+.045,s),iron);
  const post=([u,s,y],h=rail)=>{upright([u-.02,s],[u+.02,s],y,y+h,iron);upright([u,s-.02],[u,s+.02],y,y+h,iron);};
  // An iron railing over [u,s,base] stations: a post at each, a top rail and a low rail between.
  const railing=stations=>stations.forEach((station,i)=>{
    post(station);
    if(i)for(const h of [.12,rail-.045])bar(stations[i-1],station,h);
  });
  const along=(from,to,pitch,place)=>{
    const n=Math.max(1,Math.round(Math.abs(to-from)/pitch));
    return Array.from({length:n+1},(_,i)=>place(from+(to-from)*i/n));
  };
  for(const side of [-1,1]){
    const U=a=>c+side*a,wing=side<0?wingWest:wingEast,seen=side<0?west:east;
    const low=Math.min(ground(U(R),front),ground(seen,front),ground(U(inner),foot),ground(U(R),foot))-.3;
    // The pavilion: limestone to the terrace, a low coping, one sash to the lawn.
    wall([U(R),front],[wing,front],low,deck+.12,[0,-1]);
    wall([U(R),front],[U(R),rear],low,deck+.12,[-side,0]);
    wall([U(R),rear],[wing,rear],level-.3,deck+.12,[0,1]);
    flat(U(R),wing,front,rear,deck+.02,'#b3b1a4');
    flat(U(R-.05),wing,front-.05,front+.24,deck+.125,cap);flat(U(R-.05),U(R+.24),front,rear,deck+.125,cap);
    upright([U(R+.24),front+.24],[wing,front+.24],deck+.02,deck+.125,cap);upright([U(R+.24),front+.24],[U(R+.24),rear],deck+.02,deck+.125,cap);
    const window=(U(R)+seen)/2,sill=ground(window,front)+.85,sash=(l,r,lo,hi,d,tone)=>upright([window+l,front-d],[window+r,front-d],lo,hi,tone);
    sash(-.83,.83,sill-.16,sill+2.04,.02,'#cbc7b6');sash(-.65,.65,sill,sill+1.9,.035,'#566469');
    for(const t of [-.65,-.325,0,.325,.61])sash(t,t+.04,sill,sill+1.9,.045,'#e6e3d6');
    for(const h of [0,.38,.76,1.14,1.52,1.86])sash(-.65,.65,sill+h,sill+h+.04,.045,'#e6e3d6');
    railing(along(R+.1,Math.abs(seen-c)-.1,.46,a=>[U(a),front+.1,deck+.125]));
    railing(along(front+.1,rear-.1,.46,s=>[U(R+.1),s,deck+.125]));
    // The lower flight: treads and risers between two stringers that stand on the ground, so
    // nothing shows under it from either side. The pavilion closes the outer side past its front.
    const base=ground(U((inner+R)/2),foot),run=(turn-foot)/rises,top=i=>base+(mid-base)*i/rises;
    for(let i=0;i<rises;i++){
      const s0=foot+i*run,s1=s0+run,y=top(i+1);
      flat(U(inner),U(R),s0,s1,y,tread);flat(U(inner),U(R),s0,s0+.045,y+.004,cap);
      upright([U(inner),s0],[U(R),s0],i?top(i):low,y,riser);
      for(const [a0,a1,out] of [[inner-stringer,inner,-1],[R,R+stringer,1]]){
        if(a0===R&&s0>=front)continue;
        const far=out<0?a0:a1,nearSide=out<0?a1:a0,end=a0===R?Math.min(s1,front):s1;
        wall([U(far),s0],[U(far),end],low,y+kerb,[side*out,0]);
        upright([U(nearSide),s0],[U(nearSide),end],y,y+kerb,stone);
        upright([U(a0),s0],[U(a1),s0],i?top(i)+kerb:low,y+kerb,stone);
        flat(U(a0),U(a1),s0,end,y+kerb,cap);
      }
    }
    const treadStation=(a,lift)=>i=>[U(a),foot+(i+.5)*run,top(i+1)+lift];
    railing([0,2,4,6,8,10].map(treadStation(inner-stringer/2,kerb)));
    railing([0,2,4,6,8,10].map(treadStation(R-.07,0)));
    // The corner landing, the flight that turns inward and the court's retaining wall behind both.
    flat(U(inner),U(R),turn,edge,mid,tread);
    wall([U(hub),edge],[U(R),edge],mid-.3,level+kerb,[0,-1]);
    flat(U(hub),U(R),edge-.14,edge+.14,level+kerb,cap);upright([U(hub),edge+.14],[U(R),edge+.14],level,level+kerb,stone);
    upright([U(hub),edge-.14],[U(hub),edge+.14],level,level+kerb,stone);
    railing(along(hub+.04,R-.08,.46,a=>[U(a),edge,level+kerb]));
    const width=(inner-hub)/turns,rise=j=>mid+(level-mid)*j/turns,guard=[[U(inner-stringer/2),turn,mid+kerb]];
    for(let j=0;j<turns;j++){
      const a0=inner-j*width,a1=a0-width,y=rise(j+1);
      flat(U(a0),U(a1),turn,edge,y,tread);flat(U(a0),U(a0-.045),turn,edge,y+.004,cap);
      upright([U(a0),turn],[U(a0),edge],rise(j),y,riser);
      // The door wall steps up under each tread and carries a kerb for the rail.
      wall([U(a0),turn],[U(a1),turn],low,y+kerb,[0,-1]);
      flat(U(a0),U(a1),turn,turn+.2,y+kerb,cap);upright([U(a0),turn+.2],[U(a1),turn+.2],y,y+kerb,stone);
      upright([U(a0),turn],[U(a0),turn+.2],rise(j)+kerb,y+kerb,stone);
      guard.push([U(a0-width/2),turn+.1,y+kerb]);
    }
    guard.push([U(hub-.04),turn+.1,level+kerb]);
    railing(guard);
    // A planting bed between the walk and the stair, as in the photograph.
    for(let k=0;k<4;k++){
      const s0=foot+k*(turn-foot)/4,s1=s0+(turn-foot)/4,y=(a,s)=>point(U(a),ground(U(a),s)+.03,s);
      batch.quad(y(.95,s0),y(inner-stringer,s0),y(inner-stringer,s1),y(.95,s1),'#76604a');
    }
  }
  // Under the central landing: the wall, the green door with its pale frame, and a lantern over it.
  const base=Math.min(ground(c-hub,turn),ground(c+hub,turn))-.3,sill=ground(c,turn-.1)+.03;
  wall([c-hub,turn],[c+hub,turn],base,level+kerb,[0,-1]);
  flat(c-hub,c+hub,turn,edge,level,tread);flat(c-hub,c+hub,turn,turn+.2,level+kerb,cap);
  upright([c-hub,turn+.2],[c+hub,turn+.2],level,level+kerb,stone);
  const leaf=(l,r,lo,hi,d,tone)=>upright([c+l,turn-d],[c+r,turn-d],sill+lo,sill+hi,tone);
  leaf(-.74,.74,-.03,2.38,.02,'#e3dfd1');leaf(-.56,.56,.02,2.2,.035,'#2f5f49');
  for(const l of [-.46,.06])for(const [lo,hi] of [[.18,.78],[.9,1.5],[1.62,2.06]])leaf(l,l+.4,lo,hi,.045,'#3a6d55');
  leaf(.4,.47,1.02,1.1,.055,'#b8aa83');leaf(-.11,.11,2.62,2.92,.1,'#2f3531');leaf(-.07,.07,2.66,2.86,.11,'#e9dfb8');
  // The iron panel on the central landing: close pickets around a shield.
  const panel=level+kerb,pickets=along(-hub+.04,hub-.04,.15,t=>[c+t,turn+.1,panel]);
  railing(pickets);
  for(const h of [.3,.62])bar(pickets[0],pickets.at(-1),h);
  upright([c-.19,turn+.085],[c+.19,turn+.085],panel+.3,panel+.72,'#2c3330');upright([c-.09,turn+.07],[c+.09,turn+.07],panel+.42,panel+.62,'#8f8a6c');
  // The walk from the lawn to the door. The mapped path arrives 1.5 m east of the stair's axis (it shares
  // the survey's frame, not the outline's), so the walk starts where the path stops and bends to the door.
  for(let k=0;k<8;k++){
    const s0=apron+k*(turn-.02-apron)/8,s1=s0+(turn-.02-apron)/8,bend=s=>(2.1-c)*Math.min(1,Math.max(0,(foot-s)/(foot-apron)));
    const y=(u,s)=>point(u,ground(u,s)+.04,s);
    batch.quad(y(c-.95+bend(s0),s0),y(c+.95+bend(s0),s0),y(c+.95+bend(s1),s1),y(c-.95+bend(s1),s1),'#b9b6aa');
  }
  // The court floor over the unsurveyed gap: a paved strip on the axis between lawn panels.
  const floor=(u,s)=>point(u,courtFloor(s,ground(u,s))+.052,s);
  const rows=[edge,edge+1.13,edge+2.27,rear,fade[0],(fade[0]+fade[1])/2,fade[1]],columns=[wingWest,-10.6,-7.4,c-R,c-1.5,c+1.5,c+R,8.6,11,wingEast];
  for(let i=1;i<rows.length;i++)for(let j=1;j<columns.length;j++){
    const centre=Math.abs((columns[j-1]+columns[j])/2-c);
    if(rows[i]<=rear&&centre>R)continue;
    batch.quad(floor(columns[j-1],rows[i-1]),floor(columns[j],rows[i-1]),floor(columns[j],rows[i]),floor(columns[j-1],rows[i]),centre<1.5?paved:grass);
  }
}
