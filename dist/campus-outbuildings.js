import {lowestGround,seatedSill} from './landscape-kit.js';
import {addSurveyRoof,addSurveyWalls,surveyEaves} from './survey-roof.js';

// Three of the register's unnamed College footprints, drawn as Street View shows them
// instead of as generic brick blocks. All three are stained timber with vertical boards.
//  288 the field house by the west campus track: north panorama, September 2012, from the
//      car park; south-west and close panoramas, July 2017. The surveyed walls and roof stay.
//  308 a garage among the trees east of the Botanic Gardens: drive panorama, July 2017.
//  309 a one-storey cabin above the softball field: path panorama, September 2012.
// Openings are placed from the photographs; where a model-room entrance stands on a
// face, its door stays at the mapped station so the walk-in keeps working.

const timber={288:['#8a6845','#77583a'],308:['#5b4334','#4a372b'],309:['#8f6a43','#7a5937']};
const concrete='#a19e95',frame='#4a3628';

// Each face of a footprint, with its outward normal and a point helper.
function faces(poly){
  const s=Math.sign(poly.reduce((sum,p,i)=>{const q=poly[(i+1)%poly.length];return sum+p[0]*q[1]-q[0]*p[1];},0));
  return poly.map((a,i)=>{
    const q=poly[(i+1)%poly.length],len=Math.hypot(q[0]-a[0],q[1]-a[1]),ux=(q[0]-a[0])/len,uz=(q[1]-a[1])/len,nx=uz*s,nz=-ux*s;
    return {a,len,ux,uz,nx,nz,at:(t,y,d=0)=>[a[0]+ux*t+nx*d,y,a[1]+uz*t+nz*d]};
  });
}
const rect=(batch,f,l,r,y0,y1,color,d,uv)=>batch.quad(f.at(l,y0,d),f.at(r,y0,d),f.at(r,y1,d),f.at(l,y1,d),color,uv);
const slanted=(batch,f,l,r,y0,top,color,d)=>batch.quad(f.at(l,y0,d),f.at(r,y0,d),f.at(r,top(r),d),f.at(l,top(l),d),color);

// Board walls up to the roof line `top(x,z)`, sliced so gables and sloping eaves close.
function boardWalls(poly,base,top,[wallColor,battenColor],{modernWall,trim},plinth){
  for(const f of faces(poly)){
    const y=t=>{const p=f.at(t,0);return top(p[0],p[2]);},n=Math.max(1,Math.ceil(f.len/.5));
    for(let k=0;k<n;k++)slanted(modernWall,f,f.len*k/n,f.len*(k+1)/n,base,y,wallColor,0);
    for(let t=.15;t<f.len-.05;t+=.3)slanted(trim,f,t-.02,t+.02,plinth??base,y,battenColor,.02);
    if(plinth)rect(trim,f,0,f.len,base,plinth,concrete,.03);
  }
}
function sash(f,t,w,sill,head,ground,{plainWindows,trim}){
  const y=seatedSill(ground,sill,head,f.at(t-w/2,sill),f.at(t+w/2,sill));
  if(y===null)return;
  rect(trim,f,t-w/2-.08,t+w/2+.08,y-.08,head+.08,frame,.035);
  const v=(y-sill)/(head-sill);
  rect(plainWindows,f,t-w/2,t+w/2,y,head,0xffffff,.055,[[0,v],[1,v],[1,1],[0,1]]);
}
// A plain board door: the shared door pane cut below its arch.
function door(f,t,w,h,ground,{doors,trim}){
  const p=f.at(t,0),y=ground(p[0],p[2])-.03;
  rect(trim,f,t-w/2-.08,t+w/2+.08,y,y+h+.08,frame,.035);
  rect(doors,f,t-w/2,t+w/2,y,y+h,0xffffff,.06,[[0,0],[1,0],[1,.74],[0,.74]]);
  return y+h;
}

// 309: a hipped roof of dark shingles over a 2.4 m board wall; the floor is level with the
// path on the north side and a concrete foundation shows where the ground falls to the south.
function cabin(b,ground,batches){
  const poly=b.poly,fs=faces(poly),floor=Math.max(...poly.map(p=>ground(...p)))+.05,base=lowestGround(poly,ground)-.3;
  const o=.4,pitch=.42,eave=floor+2.25;
  // Corners pushed out along both adjacent faces, so the eaves overhang every wall by `o`.
  const out=poly.map((p,i)=>{const m=fs[(i+poly.length-1)%poly.length],n=fs[i];return [p[0]+(m.nx+n.nx)*o,p[1]+(m.nz+n.nz)*o];});
  const inward=(x,z)=>Math.min(...fs.map((f,i)=>-((x-out[i][0])*f.nx+(z-out[i][1])*f.nz)));
  const roofAt=(x,z)=>eave+pitch*inward(x,z);
  boardWalls(poly,base,roofAt,timber[309],batches,floor-.2);
  const long=fs[0].len>fs[1].len?0:1,L=Math.hypot(out[long+1][0]-out[long][0],out[long+1][1]-out[long][1]);
  const W=Math.hypot(out[long+2][0]-out[long+1][0],out[long+2][1]-out[long+1][1]),ux=(out[long+1][0]-out[long][0])/L,uz=(out[long+1][1]-out[long][1])/L;
  const cx=out.reduce((s,p)=>s+p[0],0)/4,cz=out.reduce((s,p)=>s+p[1],0)/4,half=(L-W)/2,ridge=eave+pitch*W/2;
  const ends=[[cx-ux*half,ridge,cz-uz*half],[cx+ux*half,ridge,cz+uz*half]];
  const near=p=>ends[Math.hypot(p[0]-ends[0][0],p[1]-ends[0][2])<Math.hypot(p[0]-ends[1][0],p[1]-ends[1][2])?0:1];
  const uv=p=>[p[0]/3,p[2]/3],color='#4c4a47';
  for(let i=0;i<4;i++){
    const p=out[i],q=out[(i+1)%4],a=[p[0],eave,p[1]],c=[q[0],eave,q[1]],ra=near(p),rb=near(q);
    if(ra===rb)batches.roofs.tri(a,c,ra,color,[uv(a),uv(c),uv(ra)]);
    else batches.roofs.quad(a,c,rb,ra,color,[uv(a),uv(c),uv(rb),uv(ra)]);
    batches.trim.quad([p[0],eave-.16,p[1]],[q[0],eave-.16,q[1]],c,a,'#3e3128');
  }
  // North face toward the path (face 3, measured from its west end): two sash windows with dark
  // trim and a door near the east end. The model-room door keeps its mapped station, about 2 m
  // west of the photographed door, which takes the place of the middle window.
  const north=fs[3];
  sash(north,2.7,.8,floor+.85,floor+2.0,ground,batches);
  door(north,5.32,.9,2.0,ground,batches);
  return true;
}

// 308: a long garage under a steep gable, the gable end to the drive with a wide open bay,
// a lean-to over the wider west end, dark boards on a low concrete base, no windows seen.
function garage(b,ground,batches){
  const poly=b.poly,fs=faces(poly),origin=poly[5],U=[fs[5].ux,fs[5].uz],V=[-U[1],U[0]];
  const floor=Math.max(...poly.map(p=>ground(...p)))+.05,base=lowestGround(poly,ground)-.3;
  const o=.3,pitch=.6,eave=floor+2.35,depth=5.13,length=10.8,bump=3.55,back=7.43,low=eave-.25;
  const local=(x,z)=>[(x-origin[0])*U[0]+(z-origin[1])*U[1],(x-origin[0])*V[0]+(z-origin[1])*V[1]];
  const world=(u,v,y)=>[origin[0]+U[0]*u+V[0]*v,y,origin[1]+U[1]*u+V[1]*v];
  const gable=v=>eave+pitch*Math.min(v+o,depth+o-v),shedTop=gable(depth),shed=v=>shedTop-(shedTop-low)*(v-depth)/(back+o-depth);
  const roofAt=(x,z)=>{const [u,v]=local(x,z);return u<bump+.2&&v>depth-.01?Math.max(gable(v),shed(v)):gable(v);};
  boardWalls(poly,base,roofAt,timber[308],batches,floor+.3);
  const ridge=gable(depth/2),uv=p=>[p[0]/3,p[2]/3],color='#4f4a45',roof=(...p)=>batches.roofs.quad(...p,color,p.map(uv));
  roof(world(-o,-o,eave),world(length+o,-o,eave),world(length+o,depth/2,ridge),world(-o,depth/2,ridge));
  roof(world(-o,depth/2,ridge),world(length+o,depth/2,ridge),world(length+o,depth+o,eave),world(-o,depth+o,eave));
  roof(world(-o,depth,shedTop),world(bump+o,depth,shedTop),world(bump+o,back+o,low),world(-o,back+o,low));
  // The open bay fills the north half of the east gable end, dark inside a board frame.
  const east=fs[0];
  rect(batches.trim,east,.35,3.05,floor-.05,floor+2.3,frame,.035);
  rect(batches.trim,east,.47,2.93,floor-.04,floor+2.18,'#2b2622',.045);
  // The model-room door on the south side, near the east corner.
  door(fs[1],1.81,.95,2.0,ground,batches);
  return true;
}

// 288: the surveyed walls and roof, in stained boards and brown shingles, with the openings
// the three panoramas show. Stations are read off oblique views and are approximate.
function fieldHouse(b,ground,batches){
  const survey=b.roofSurvey,poly=b.poly,fs=faces(poly),base=lowestGround(poly,ground)-.3,top=surveyEaves(survey);
  const [wallColor,battenColor]=timber[288];
  addSurveyWalls(batches.modernWall,batches.trim,survey,base,wallColor,'#5d4a38');
  addSurveyRoof(batches.roofs,survey,'#6e6254',{wall:batches.modernWall,color:wallColor});
  for(const f of fs){
    const y=t=>{const p=f.at(t,0);return top(p[0],p[2],0)-.2;};
    for(let t=.15;t<f.len-.05;t+=.3)slanted(batches.trim,f,t-.02,t+.02,base,y,battenColor,.02);
  }
  const at=(f,t)=>{const p=f.at(t,0);return ground(p[0],p[2]);},headroom=(f,t,w)=>Math.min(...[t-w/2,t,t+w/2].map(s=>{const p=f.at(s,0);return top(p[0],p[2],0);}))-.25;
  // North gable end on the car park: an overhead door with a row of small lights and a name
  // board over it, and a small window in the lower west wing.
  const north=fs[3],g=at(north,8.8);
  rect(batches.trim,north,7.25,10.35,g-.03,g+2.45,frame,.035);
  rect(batches.trim,north,7.35,10.25,g-.02,g+2.37,'#9a7a55',.045);
  for(let k=1;k<4;k++)rect(batches.trim,north,7.35,10.25,g+k*.59-.015,g+k*.59+.015,'#6f5539',.05);
  for(let k=0;k<4;k++)rect(batches.trim,north,7.62+k*.68,7.62+k*.68+.42,g+1.88,g+2.18,'#2f3335',.055);
  rect(batches.trim,north,7.35,10.25,g+2.5,Math.min(g+2.8,headroom(north,8.8,3)+.1),'#3d3730',.04);
  sash(north,2.4,.85,at(north,2.4)+1.2,Math.min(at(north,2.4)+2.05,headroom(north,2.4,.85)),ground,batches);
  // West face of the south block (from its south end): a door under a small gable hood. The
  // north-west block beside it has two small square lights high under its eave.
  const west=fs[0],head=door(west,1.05,.95,2.05,ground,batches);
  const hood=[west.at(.35,head+.15,0),west.at(1.75,head+.15,0),west.at(1.75,head+.15,.85),west.at(.35,head+.15,.85)];
  const peak=[west.at(1.05,head+.55,0),west.at(1.05,head+.55,.85)],hoodColor='#55524c';
  batches.roofs.quad(hood[0],peak[0],peak[1],hood[3],hoodColor);batches.roofs.quad(peak[0],hood[1],hood[2],peak[1],hoodColor);
  batches.trim.tri(hood[3],hood[2],peak[1],wallColor);
  for(const t of [1.2,2.6]){const h=headroom(fs[2],t,.6);sash(fs[2],t,.6,h-.65,h,ground,batches);}
  // South face (from its east end), two storeys on the falling ground: a square window low
  // and a smaller light above it under the gable.
  const south=fs[5];
  sash(south,4.8,1.0,at(south,4.8)+1.0,at(south,4.8)+2.0,ground,batches);
  sash(south,4.0,.8,at(south,4.0)+3.4,Math.min(at(south,4.0)+4.3,headroom(south,4.0,.8)),ground,batches);
  // East face, behind the solar array and not photographed: the model-room door only.
  door(fs[4],7.4,.95,2.05,ground,batches);
  return true;
}

const drawn={288:fieldHouse,308:garage,309:cabin};
export const outbuildingFootprints=Object.keys(drawn).map(Number);
export function addOutbuilding(index,b,ground,batches){
  return drawn[index]?.(b,ground,batches)??false;
}
