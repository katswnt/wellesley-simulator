// Fit a paved area to the survey. The boundary and interior use the same edge subdivisions.
const longest=7,shortest=1.4,stub=.2,sag=.03,proud=.04,deepest=12;

// An edge is cut in half where the ground along it rises or falls away from
// the straight line, whatever the spacing of the terrain under it. The test
// belongs to the edge alone, so the two faces that share an edge cut it alike
// and the sheet has no seams. A face is divided by whichever of its edges are cut.
function cut(a,b,height){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length>longest)return true;
  if(length<stub)return false;
  const start=height(a[0],a[1]),rise=height(b[0],b[1])-start;
  for(const t of [.5,.25,.75]){
    // A short edge is cut only where the ground would come up through it.
    const off=height(a[0]+dx*t,a[1]+dz*t)-start-rise*t;
    if(length<shortest?off>proud:Math.abs(off)>sag)return true;
  }
  return false;
}
// Fine ground can crest inside a face whose edges all lie well. The crest is
// where the ground stands highest over the face, or nothing if it stays under.
const inside=[[1/3,1/3],[.6,.2],[.2,.6],[.2,.2],[.5,.25],[.25,.5],[.25,.25]];
function crest(a,b,c,height){
  const ya=height(a[0],a[1]),yb=height(b[0],b[1]),yc=height(c[0],c[1]);
  let worst=proud,peak=null;
  for(const [u,v] of inside){
    const w=1-u-v,x=a[0]*w+b[0]*u+c[0]*v,z=a[1]*w+b[1]*u+c[1]*v,off=height(x,z)-ya*w-yb*u-yc*v;
    if(off>worst){worst=off;peak=[x,z];}
  }
  return peak;
}
const middle=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
const span=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2;
export function drape(a,b,c,height,emit,depth=0){
  // The depth limit only ends the cutting at a wall of ground no face can follow.
  const ab=depth<deepest&&cut(a,b,height),bc=depth<deepest&&cut(b,c,height),ca=depth<deepest&&cut(c,a,height);
  const count=ab+bc+ca,next=(p,q,r)=>drape(p,q,r,height,emit,depth+1);
  if(!count){
    // A crest becomes a corner of three faces: no edge is cut, so the neighbours are untouched.
    const peak=depth<deepest&&crest(a,b,c,height);
    if(!peak)return emit(a,b,c);
    next(a,b,peak);next(b,c,peak);next(c,a,peak);
    return;
  }
  if(count===3){
    const p=middle(a,b),q=middle(b,c),r=middle(c,a);
    next(a,p,r);next(p,b,q);next(r,q,c);next(p,q,r);
  }else if(count===1){
    // Turn the face so its cut edge is the first.
    const [u,v,w]=ab?[a,b,c]:bc?[b,c,a]:[c,a,b],m=middle(u,v);
    next(u,m,w);next(m,v,w);
  }else{
    // Turn the face so its whole edge is the last, then close the four-sided remainder across its shorter diagonal.
    const [u,v,w]=!ca?[a,b,c]:!ab?[b,c,a]:[c,a,b],p=middle(u,v),q=middle(v,w);
    next(p,v,q);
    if(span(u,q)<=span(p,w)){next(u,p,q);next(u,q,w);}
    else{next(u,p,w);next(p,q,w);}
  }
}
export function pieces(a,b,height,depth=0){
  if(depth>=deepest||!cut(a,b,height))return [a,b];
  const m=middle(a,b);
  return [...pieces(a,m,height,depth+1).slice(0,-1),...pieces(m,b,height,depth+1)];
}
