// A path is laid in flat pieces between points on the ground. Where the ground between them is
// crowned, across a wide road or over a crest, it stands above the flat piece and the lawn (or the
// snow) shows through the pavement in patches. The walk on 11 December 2026 found them campus-wide.
// These choose how many pieces a way is cut into across its width, and where each stretch is cut
// along it, so that no piece sags more than a few centimetres under the ground it covers.

// A 1.8 m walk on a bank may need two strips to cross the crest.
// Use smaller cuts only where the coarser faces sag into the lawn.
const walkLimits={shortest:.45,columnWidth:.8},roadLimits={shortest:1,columnWidth:2};
const reading=.75;

// How far the ground stands above one flat triangle, at its worst. Corners are [x, ground, z].
function triangleSag(ground,p,q,r){
  const span=Math.max(Math.hypot(p[0]-q[0],p[2]-q[2]),Math.hypot(q[0]-r[0],q[2]-r[2]),Math.hypot(r[0]-p[0],r[2]-p[2]));
  // A short survey ridge can run between readings on a steep bank.
  const rise=Math.max(p[1],q[1],r[1])-Math.min(p[1],q[1],r[1]);
  const steps=Math.max(2,Math.ceil(span/(rise>span*.25 ? .25 : reading)));
  let worst=-Infinity;
  for(let i=0;i<=steps;i++)for(let j=0;i+j<=steps;j++){
    if(i===steps||j===steps||i+j===0)continue;
    const u=i/steps,v=j/steps,w=1-u-v;
    const x=p[0]*w+q[0]*u+r[0]*v,z=p[2]*w+q[2]*u+r[2]*v;
    worst=Math.max(worst,ground(x,z)-(p[1]*w+q[1]*u+r[1]*v));
  }
  return worst;
}

// One stretch of a way, between t and u, in `columns` pieces across, split as the ribbon splits its quads.
function stretchSag(ground,at,t,u,columns){
  let worst=-Infinity;
  for(let k=0;k<columns;k++){
    const a=at(t,k/columns),b=at(t,(k+1)/columns),c=at(u,(k+1)/columns),d=at(u,k/columns);
    worst=Math.max(worst,triangleSag(ground,a,b,c),triangleSag(ground,a,c,d));
  }
  return worst;
}

// The cuts along one segment from a to b, as fractions from 0 to 1. The segment starts in pieces
// of `spacing` metres, as before, and a piece that sags is halved until it does not.
function cutsFor(ground,at,len,spacing,columns,tolerance,minimum){
  const n=Math.max(1,Math.ceil(len/spacing)),cuts=[0];
  let sagging=0;
  const refine=(t,u)=>{
    if(stretchSag(ground,at,t,u,columns)<=tolerance)cuts.push(u);
    else if((u-t)*len<2*minimum){cuts.push(u);sagging++;}
    else{const middle=(t+u)/2;refine(t,middle);refine(middle,u);}
  };
  for(let j=0;j<n;j++)refine(j/n,j+1===n?1:(j+1)/n);
  cuts.sagging=sagging;
  return cuts;
}

// A way's points [x,z], the normal at each point (lengthened at a bend), its half-width and the
// ground. Returns the number of pieces across, one count for the whole way so that neighbouring
// pieces share every edge, and the cuts along each segment: of the counts that leave fewest pieces
// sagging more than the tolerance, the one with fewest pieces.
export function fitRibbon(points,normals,half,ground,{spacing=4,tolerance=.05,profile=null,road=false}={}){
  const segments=[];
  let distance=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(len<.1){segments.push(null);continue;}
    const na=normals[i-1],nb=normals[i],start=distance;
    distance+=len;
    const at=(t,f)=>{
      const section=profile?.at(start+t*len);
      const offset=(section?.offset??0)+(section?.half??half)*(2*f-1);
      const x=a[0]+(b[0]-a[0])*t+(na[0]+(nb[0]-na[0])*t)*offset,z=a[1]+(b[1]-a[1])*t+(na[1]+(nb[1]-na[1])*t)*offset;
      return [x,ground(x,z),z];
    };
    segments.push({at,len});
  }
  const {shortest,columnWidth}=road?roadLimits:walkLimits;
  const widest=Math.max(1,Math.ceil(2*(profile?.reach??half)/columnWidth));
  let best=null;
  for(let columns=1;columns<=widest;columns++){
    const cuts=segments.map(s=>s?cutsFor(ground,s.at,s.len,spacing,columns,tolerance,shortest):[0,1]);
    const pieces=columns*cuts.reduce((sum,c)=>sum+c.length-1,0),sagging=cuts.reduce((sum,c)=>sum+(c.sagging??0),0);
    // Fewest pieces still sagging first, then fewest triangles.
    if(!best||sagging<best.sagging||sagging===best.sagging&&pieces<best.pieces)best={columns,cuts,pieces,sagging};
    // Nothing sags: more columns would only add triangles.
    if(!sagging)break;
  }
  return best;
}
