// Draws Keohane's walls inside the outline (keohane-inner-site.js): the
// octagonal stair tower at the court's west corner, the old hall's south wall
// with its seven high windows, and the brick gable with its round window.
import {contains} from './landscape-kit.js';
import {keohaneStairTower as tower,keohaneTowerCorner,keohaneHallWall as hall,keohaneOculusGable as gable} from './keohane-inner-site.js';

// The gable face runs parallel to the hall's north wall (outline edge 3).
const faceSlope=(hall.b[1]-hall.a[1])/(hall.b[0]-hall.a[0]),faceZ=x=>gable.ridge[1]+(x-gable.ridge[0])*faceSlope;

// The tower's window frames are a deep teal, darker than the checks' glass tones.
const brick='#9c5e51',diaper='#76443b',white='#e4dfd4',teal='#33605c',sash='#ebe7de';
const brickUV=(l,r,y0,y1)=>[[l/3.5,y0/3.5],[r/3.5,y0/3.5],[r/3.5,y1/3.5],[l/3.5,y1/3.5]];

// The survey's tower stands inside the drawn one; its laser top and the
// wall the mesh hangs from it are flattened onto the roof round it, so no
// sliver of it shows through the drawn faces. The mesh also slopes the
// gable's top down 4 m south onto the flat roof, over the drawn face; the
// points along the face and in front of it go down to the flat roof, so the
// survey's roof rises behind the drawn gable instead.
export function keohaneRoofSurvey(survey){
  const v=[...survey.v],reach=tower.apothem/Math.cos(Math.PI/8)+.7,[rx]=gable.ridge;
  for(let i=0;i<v.length;i+=3){
    const x=v[i]/10,z=v[i+2]/10;
    if(Math.hypot(x-tower.x,z-tower.z)<reach&&v[i+1]>573)v[i+1]=573;
    if(Math.abs(x-rx)<gable.half+.3&&z>faceZ(x)-.9&&z<faceZ(x)+5&&v[i+1]>575)v[i+1]=572;
  }
  return {...survey,v};
}

// Frame along a line from `a` in direction `u`; d runs square to it, to the
// south for the east-running lines here.
const frame=(a,u)=>(t,y,d=0)=>[a[0]+u[0]*t-u[1]*d,y,a[1]+u[1]*t+u[0]*d];

const xz=([x,,z])=>[x,z];
function addTower({bricks,trim,plainWindows},ground,court){
  const {roof,top,bands,windows,windowFaces,lights,width}=tower,lip=.3*Math.tan(Math.PI/8);
  const cap=[],inner=[];
  for(let k=0;k<8;k++){
    const p=keohaneTowerCorner(k),q=keohaneTowerCorner(k+1),len=Math.hypot(q[0]-p[0],q[1]-p[1]);
    // d is outward from the face.
    const u=[(q[0]-p[0])/len,(q[1]-p[1])/len],at=(t,y,d=0)=>[p[0]+u[0]*t+u[1]*d,y,p[1]+u[1]*t-u[0]*d];
    // Faces over the court go down under its paving; the rest start under the flat roof.
    const base=contains(court,...xz(at(len/2,0,.6)))?Math.min(ground(...xz(at(.2,0,.6))),ground(...xz(at(len-.2,0,.6))))-.25:56.9;
    const wall=top-.3,rect=(batch,l,r,y0,y1,color,d,uv)=>batch.quad(at(l,y0,d),at(r,y0,d),at(r,y1,d),at(l,y1,d),color,uv);
    rect(bricks,0,len,base,wall,brick,0,brickUV(0,len,base,wall));
    // The diaper: two sets of diagonals 1.3 m apart, t = c + s(y - base), clipped to the face.
    const step=1.3,w=.09,h=wall-base;
    for(const s of [1,-1])for(let c=s>0?-h:0;c<(s>0?len:len+h);c+=step){
      const ya=base+(0-c)/s,yb=base+(len-c)/s;
      const lo=Math.max(base,Math.min(ya,yb)),hi=Math.min(wall,Math.max(ya,yb));
      if(hi-lo<.2)continue;
      const t0=c+s*(lo-base),t1=c+s*(hi-base);
      trim.quad(at(t0-w/2,lo,.015),at(t0+w/2,lo,.015),at(t1+w/2,hi,.015),at(t1-w/2,hi,.015),diaper);
    }
    // White string courses and the coped parapet.
    for(const y of bands)if(y>base+.5)rect(trim,-.02,len+.02,y,y+.2,white,.05);
    rect(trim,-.02,len+.02,wall-.02,top,white,.06);
    cap.push(at(-.02,top,.06));inner.push(at(lip,top,-.3));
    rect(trim,lip,len-lip,roof,top,white,-.3);
    // Three-light windows on the south-east and east faces, each over a white sill.
    if(windowFaces.includes(k))for(const [lo,hi] of windows){
      if(lo<base+.3)continue;
      const l=(len-width)/2;
      rect(trim,l-.08,l+width+.08,lo-.08,hi+.08,teal,.03);
      rect(trim,l-.15,l+width+.15,lo-.22,lo-.08,white,.08);
      for(let n=0;n<lights;n++)rect(plainWindows,l+width*n/lights+.04,l+width*(n+1)/lights-.04,lo,hi,0xffffff,.045,[[0,0],[1,0],[1,1],[0,1]]);
    }
  }
  // The coping's top and the tower's flat roof inside the parapet.
  for(let k=0;k<8;k++){
    const j=(k+1)%8;
    trim.quad(cap[k],cap[j],inner[j],inner[k],white);
    trim.tri([tower.x,roof,tower.z],[inner[k][0],roof,inner[k][2]],[inner[j][0],roof,inner[j][2]],'#6b6d6e');
  }
}

// The hall's eave along its south wall: the survey's upper points at the
// step, in order along the wall, joined.
function hallEave(survey){
  const [ax,az]=hall.a,len=Math.hypot(hall.b[0]-ax,hall.b[1]-az),ux=(hall.b[0]-ax)/len,uz=(hall.b[1]-az)/len,pts=[];
  for(let i=0;i<survey.v.length;i+=3){
    const x=survey.v[i]/10,y=survey.v[i+1]/10,z=survey.v[i+2]/10,t=(x-ax)*ux+(z-az)*uz,d=-(x-ax)*uz+(z-az)*ux;
    if(y>60.3&&y<61.4&&d>22&&d<hall.offset&&t>hall.from-1&&t<hall.to+1)pts.push([t,y]);
  }
  pts.sort((p,q)=>p[0]-q[0]);
  return t=>{
    if(!pts.length)return 60.9;
    if(t<=pts[0][0])return pts[0][1];
    for(let i=1;i<pts.length;i++)if(t<=pts[i][0]){const [t0,y0]=pts[i-1],[t1,y1]=pts[i];return y0+(y1-y0)*(t-t0)/((t1-t0)||1);}
    return pts[pts.length-1][1];
  };
}

function addHall({bricks,trim,plainWindows},survey){
  const len=Math.hypot(hall.b[0]-hall.a[0],hall.b[1]-hall.a[1]),u=[(hall.b[0]-hall.a[0])/len,(hall.b[1]-hall.a[1])/len];
  // d runs south of the wall face, which stands `offset` south of edge 3.
  const at=(t,y,d=0)=>frame(hall.a,u)(t,y,hall.offset+d),topAt=hallEave(survey);
  const rect=(batch,l,r,y0,y1,color,d,uv)=>batch.quad(at(l,y0,d),at(r,y0,d),at(r,y1,d),at(l,y1,d),color,uv);
  const {from,to,foot}=hall,{first,spacing,count,width,sill,head}=hall.windows;
  for(let t=from;t<to-.01;t+=2){
    const r=Math.min(to,t+2),a=topAt(t),b=topAt(r);
    bricks.quad(at(t,foot,0),at(r,foot,0),at(r,b,0),at(t,a,0),brick,brickUV(t,r,foot,(a+b)/2));
    trim.quad(at(t,a-.18,.04),at(r,b-.18,.04),at(r,b+.02,.04),at(t,a+.02,.04),'#86837c');
  }
  for(let n=0;n<count;n++){
    const c=from+first+n*spacing,l=c-width/2,r=c+width/2,y1=Math.min(head,topAt(c)-.5);
    rect(trim,l-.1,r+.1,sill-.12,y1+.1,sash,.03);
    rect(trim,l-.15,r+.15,sill-.2,sill-.08,white,.09);
    // One pane, with the meeting rail and the centre mullion over it.
    const mid=(sill+y1)/2;
    rect(plainWindows,l,r,sill,y1,0xffffff,.045,[[0,0],[1,0],[1,1],[0,1]]);
    rect(trim,l,r,mid-.05,mid+.05,sash,.06);rect(trim,c-.035,c+.035,sill,y1,sash,.06);
  }
}

function addGable({bricks,trim,plainWindows}){
  const u=[hall.b[0]-hall.a[0],hall.b[1]-hall.a[1]],l=Math.hypot(...u);
  // Stations from the ridge; d is distance south (proud) of the face.
  const at=frame(gable.ridge,[u[0]/l,u[1]/l]);
  const {half,foot,apex}=gable,{y:oy,radius}=gable.oculus;
  bricks.quad(at(-half,foot),at(half,foot),at(half,foot+.01),at(-half,foot+.01),brick);
  bricks.tri(at(-half,foot),at(half,foot),at(0,apex),brick,[[-half/3.5,foot/3.5],[half/3.5,foot/3.5],[0,apex/3.5]]);
  // Stone coping along each rake, its face and its top.
  for(const s of [-1,1]){
    const e=at(s*(half+.2),foot-.05,.12),k=at(0,apex+.28,.12),e2=at(s*(half+.2),foot+.25,.12),k2=at(0,apex+.58,.12);
    trim.quad(e,k,k2,e2,white);
    trim.quad(e2,k2,at(0,apex+.58,-.5),at(s*(half+.2),foot+.25,-.5),white);
  }
  // The round window: a white surround, the glass, and a grid of white bars.
  const ring=24,o=(r,a,d)=>at(r*Math.cos(a),oy+r*Math.sin(a),d);
  for(let n=0;n<ring;n++){
    const a=2*Math.PI*n/ring,b=2*Math.PI*(n+1)/ring;
    trim.quad(o(radius,a,.04),o(radius+.18,a,.04),o(radius+.18,b,.04),o(radius,b,.04),white);
    const uv=(r,ang)=>[.5+r*Math.cos(ang)/(2*radius),.5+r*Math.sin(ang)/(2*radius)];
    plainWindows.tri(at(0,oy,.03),o(radius,a,.03),o(radius,b,.03),0xffffff,[uv(0,0),uv(radius,a),uv(radius,b)]);
  }
  for(const c of [-radius/2,0,radius/2]){
    const h=Math.sqrt(radius*radius-c*c),w=.035;
    trim.quad(at(c-w,oy-h,.05),at(c+w,oy-h,.05),at(c+w,oy+h,.05),at(c-w,oy+h,.05),white);
    trim.quad(at(-h,oy+c-w,.05),at(h,oy+c-w,.05),at(h,oy+c+w,.05),at(-h,oy+c+w,.05),white);
  }
}

export function addKeohaneInner(batches,ground,court,survey){
  addTower(batches,ground,court);
  addHall(batches,survey);
  addGable(batches);
}
