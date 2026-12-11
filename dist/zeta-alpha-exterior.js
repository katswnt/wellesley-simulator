// Coordinates follow the street-facing edge of MassGIS structure 215978_893380.
// The society's alumnae photograph supplies the entrance and two broad steps.
// Its rear photograph supplies the back gable, and the Street View from the
// east side the three shuttered wing windows over a fieldstone basement.
import {seatedSill} from './landscape-kit.js';
import {zetaTreads} from './zeta-alpha-site.js';
export function addZetaAlpha(m) {
  const {trim, tile, quad, tri, block, wall} = m;
  const white = '#fffaf0', shade = '#dfdcd3', roof = '#665e59', glass = '#536369';
  const stone = '#8f877a', shutter = '#33483c', cellar = 38.36;
  const floor = zetaTreads.at(-1).top, eave = 43.52, crest = 45.60, center = 4.28;
  const front = wall([0, 0], [8.56, 0], [0, -1]);
  const inner = wall([0, 1.8], [8.56, 1.8], [0, -1]);
  function sash(face, x, y, w, h, cols, rows) {
    const sill=seatedSill(m.ground,y,y+h,face.at(x-w/2,y),face.at(x+w/2,y));
    if(sill===null)return false;
    h-=sill-y;y=sill;
    face.rect(trim, x-w/2-.10, x+w/2+.10, y-.09, y+h+.10, white, .042);
    face.rect(trim, x-w/2, x+w/2, y, y+h, glass, .064);
    for (let i=1; i<cols; i++) {
      const t=x-w/2+w*i/cols;
      face.rect(trim, t-.018, t+.018, y, y+h, shade, .074);
    }
    for (let i=1; i<rows; i++) {
      const t=y+h*i/rows;
      face.rect(trim, x-w/2, x+w/2, t-.020, t+.020, shade, .075);
    }
    face.rect(trim, x-w/2-.13, x+w/2+.13, y-.09, y, shade, .10);
    return true;
  }
  function shuttered(face, x, y, w, h, cols, rows) {
    if(!sash(face,x,y,w,h,cols,rows))return;
    for(const k of [-1,1])face.rect(trim,x+k*(w/2+.30)-.24,x+k*(w/2+.30)+.24,y-.02,y+h+.02,shutter,.06);
  }
  // Fieldstone shows wherever the ground falls below the floor at the sides and back.
  function basement(face) {
    face.rect(trim,0,face.length,36.7,cellar,stone,.014);
    for(let y=36.95;y<cellar-.1;y+=.27)face.rect(trim,0,face.length,y,y+.022,'#756e63',.02);
  }
  function column(x, z) {
    const r=.162, n=12;
    for (let i=0; i<n; i++) {
      const outline=(angle, radius, y)=>[x+radius*Math.cos(angle),y,z+radius*Math.sin(angle)];
      const a=i*2*Math.PI/n, b=(i+1)*2*Math.PI/n;
      for (const [low,high,base,top] of [[floor+.04,floor+.18,.245,.23],[floor+.18,eave-.43,r+.035,r],[eave-.43,eave-.28,.20,.25]]) {
        quad(trim, outline(a,base,low),outline(b,base,low),outline(b,top,high),outline(a,top,high),white);
      }
    }
    block(x-.26,x+.26,z-.26,z+.26,eave-.29,eave-.19,white,trim);
  }
  function shrub(x,z,r,h) {
    const base=m.terrain(x,z), n=9, greens=['#395032','#4b6140','#405a37'];
    const p=(i,s,y)=>[x+r*Math.cos(2*Math.PI*i/n)*s,base+y*h,z+r*Math.sin(2*Math.PI*i/n)*s];
    for(let i=0;i<n;i++) {
      quad(trim,p(i,.45,0),p(i+1,.45,0),p(i+1,1,.2),p(i,1,.2),greens[i%3]);
      quad(trim,p(i,1,.2),p(i+1,1,.2),p(i+1,.48,.75),p(i,.48,.75),greens[(i+1)%3]);
      tri(trim,p(i,.48,.75),p(i+1,.48,.75),[x,base+h,z],greens[i%3]);
    }
  }
  // Each wing steps back from the pediment. The middle bay continues behind them.
  block(.6,7.72,1.75,12.20,36.7,eave,white,trim);
  block(-3.92,.62,1.75,10.04,36.7,42.12,white,trim);
  block(7.7,11.77,1.75,10.67,36.7,42.12,white,trim);
  for (const [lo,hi,back] of [[-3.92,.62,10.04],[7.7,11.77,10.67]]) {
    block(lo-.10,hi+.10,1.67,back+.09,42.1,42.24,shade,trim);
    block(lo-.13,hi+.13,1.64,back+.13,42.24,42.31,roof,tile);
    const face=wall([lo,1.75],[hi,1.75],[0,-1]);
    shuttered(face,(hi-lo)/2,39.34,1.13,1.67,3,4);
    for (let y=38.48; y<41.91; y+=.19) {
      face.rect(trim,0,face.length,y,y+.012,shade,.012);
    }
    const outer=lo<0?lo:hi,side=wall([outer,1.75],[outer,back],[lo<0?-1:1,0]);
    const rear=wall([lo<0?lo:hi,back],[lo<0?.6:7.72,back],[0,1]);
    basement(side);basement(rear);
    // Three windows on the east wing side; the west side is not photographed.
    for(const t of lo<0?[1.55,4.15,6.75]:[2.0,5.6]) shuttered(side,t,39.36,.96,1.46,3,4);
    // A low hipped roof over each wing.
    const l=lo-.13,r=hi+.13,n=1.64,b=back+.13,mid=(lo+hi)/2,rise=1.05,inset=(r-l)/2;
    const top=42.31,ridgeA=[mid,top+rise,n+inset],ridgeB=[mid,top+rise,b-inset];
    m.roofFace([[l,top,n],[r,top,n],ridgeA],roof);
    m.roofFace([[r,top,n],[r,top,b],ridgeB,ridgeA],roof);
    m.roofFace([[r,top,b],[l,top,b],ridgeB],roof);
    m.roofFace([[l,top,b],[l,top,n],ridgeA,ridgeB],roof);
  }
  // Rear gable of the middle block: two triple windows with transom lights,
  // two small gable lights beside a blind oval, corner pilasters and two
  // cellar windows in the fieldstone base.
  {
    const back=wall([7.72,12.20],[.60,12.20],[0,1]),mid=back.length/2;
    basement(back);
    for(const x of [mid-1.75,mid+1.75]) {
      for(const d of [-.84,0,.84])sash(back,x+d,39.52,.76,1.62,2,3);
      for(const d of [-.84,0,.84])sash(back,x+d,41.30,.76,.42,2,1);
      sash(back,x,37.62,1.15,.58,3,1);
    }
    for(const x of [mid-1.42,mid+1.42])sash(back,x,43.78,.50,.50,2,2);
    for(let i=0;i<16;i++){
      const a=2*Math.PI*i/16,b=a+2*Math.PI/16,at=(v,r)=>back.at(mid+Math.cos(v)*.42*r,44.30+Math.sin(v)*.28*r,.05);
      trim.tri(back.at(mid,44.30,.05),at(a,1),at(b,1),shade);
    }
    for(const x of [.14,back.length-.14])back.rect(trim,x-.17,x+.17,cellar,eave-.12,white,.07);
    back.rect(trim,-.05,back.length+.05,eave-.16,eave+.02,shade,.1);
  }
  // A painted chimney rises at the back of the ridge.
  block(center-.36,center+.36,10.7,11.4,44.6,46.45,white,trim);
  block(center-.42,center+.42,10.64,11.46,46.45,46.58,shade,trim);
  // A full-width raised landing and two broad treads meet the path at its center.
  for(const [i,tread] of zetaTreads.entries()) {
    const edge=i===2?.02:-.18;
    block(edge,8.56-edge,tread.front,tread.back,37.48,tread.top,i===2?shade:white,trim);
    block(edge,8.56-edge,tread.front,tread.front+.065,tread.top-.068,tread.top+.012,white,trim);
  }
  // Narrow deck boards read under the colonnade at walking distance.
  for(let z=-.21;z<1.75;z+=.26)block(.06,8.50,z,z+.012,floor+.004,floor+.010,white,trim);
  // The photograph shows one narrow dark walk centered on the full-width steps.
  for(let z=-7;z<-1.55;z+=.45){
    const far=Math.min(z+.45,-1.55),y=(x,v)=>m.terrain(x,v)+.038;
    quad(trim,[3.73,y(3.73,z),z],[4.83,y(4.83,z),z],
      [4.83,y(4.83,far),far],[3.73,y(3.73,far),far],'#626763');
  }
  inner.rect(trim,0,8.56,37.74,eave-.15,white);
  inner.rect(trim,center-.63,center+.63,floor,floor+2.59,'#233e34',.08);
  for(const x of [center-.82,center+.82]) sash(inner,x,floor+.10,.27,2.42,1,6);
  sash(inner,center,floor+2.69,2.0,.40,7,2);
  for(const x of [1.28,7.28])sash(inner,x,floor+.90,.54,1.75,2,5);
  // Shallow raised door panels and a brass pull on the green leaf.
  for(const [low,high] of [[floor+.21,floor+1.16],[floor+1.36,floor+2.37]]){
    inner.rect(trim,center-.48,center+.48,low,high,'#315348',.096);
    inner.rect(trim,center-.41,center+.41,low+.07,high-.07,'#234337',.108);
  }
  inner.rect(trim,center+.34,center+.39,floor+1.06,floor+1.16,'#baaa76',.096);
  for (const x of [.23,8.33]) {
    block(x-.21,x+.21,-.01,.37,floor,eave-.19,white,trim);
    block(x-.28,x+.28,-.06,.41,eave-.32,eave-.19,shade,trim);
  }
  // Four round columns: a pair beside the end piers and a wide pair at the door.
  for (const x of [.86,2.72,5.84,7.70]) column(x,.15);
  block(-.12,8.68,-.14,1.82,eave-.20,eave+.04,white,trim);
  block(-.16,8.72,-.17,1.85,eave-.42,eave-.28,shade,trim);
  for(let x=-.04;x<8.64;x+=.19)block(x,x+.085,-.19,-.13,eave-.41,eave-.27,white,trim);
  tri(trim,[-.13,eave,-.12],[8.69,eave,-.12],[center,crest,-.12],white);
  tri(trim,[.60,eave,12.20],[7.72,eave,12.20],[center,crest,12.20],white);
  for (const [x,z] of [[-.18,0],[8.74,0]]) {
    quad(tile,[x,eave+.07,z-.21],[center,crest+.06,z-.21],[center,crest+.06,12.35],[x,eave+.07,12.35],roof);
    front.strip(x,eave+.025,center,crest,.14,shade,.19);
  }
  front.rect(trim,-.13,8.69,eave-.05,eave+.04,shade,.22);
  const circle=(a,r,d)=>front.at(center+Math.cos(a)*r,eave+.72+Math.sin(a)*r,d);
  for(let i=0;i<24;i++) {
    const a=2*Math.PI*i/24,b=a+2*Math.PI/24;
    trim.quad(circle(a,.35,.16),circle(b,.35,.16),circle(b,.44,.16),circle(a,.44,.16),shade);
    trim.tri(front.at(center,eave+.72,.16),circle(a,.34,.16),circle(b,.34,.16),glass);
  }
  shrub(-2.49,1.10,.50,1.10);
  shrub(10.49,1.10,.66,1.61);
}
