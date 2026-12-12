// Clip at vertical planes in world space, preserving the slope of every visible triangle.
export function splitPaving(points,ring){
  let inside=points;
  const visible=[];
  for(let k=0;k<ring.length&&inside.length>=3;k++){
    const [x,z]=ring[k],[xx,zz]=ring[(k+1)%ring.length];
    const side=p=>(xx-x)*(p[2]-z)-(zz-z)*(p[0]-x);
    const inner=[],outer=[];
    let a=inside.at(-1),da=side(a);
    for(const b of inside){
      const db=side(b);
      if((da>=0)!==(db>=0)){
        const t=da/(da-db),point=a.map((v,i)=>v+(b[i]-v)*t);
        inner.push(point);outer.push(point);
      }
      (db>=0?inner:outer).push(b);
      a=b;da=db;
    }
    if(outer.length>=3)visible.push(outer);
    inside=inner;
  }
  return {visible,inside};
}

// A nearly flush finish over the survey. Clip the two triangles on each
// NW–SE diagonal to the convex paving outline, preserving every grade break.
// Use the active ground function so the paved surface also reflects any grading.
export function paveSurvey(ring,grid,ground,lift,edge){
  const {x,z,step}=grid,faces=[];
  const cols=ring.map(([u])=>(u-x)/step),rows=ring.map(([,v])=>(v-z)/step);
  const up=(u,v)=>[u,ground(u,v)+lift,v];
  for(let i=Math.floor(Math.min(...cols));i<Math.ceil(Math.max(...cols));i++)
    for(let j=Math.floor(Math.min(...rows));j<Math.ceil(Math.max(...rows));j++){
      const l=x+i*step,n=z+j*step,r=l+step,f=n+step;
      const a=up(l,n),b=up(r,n),c=up(r,f),d=up(l,f);
      for(const tri of [[a,b,c],[a,c,d]]){
        const {inside}=splitPaving(tri,ring);
        for(let t=1;t+1<inside.length;t++)faces.push([inside[0],inside[t],inside[t+1]]);
        if(edge&&inside.length>=3)for(let k=0;k<inside.length;k++){
          const p=inside[k],q=inside[(k+1)%inside.length];
          for(let n=0;n<ring.length;n++){
            const [x,z]=ring[n],[u,v]=ring[(n+1)%ring.length];
            const on=([a,,b])=>Math.abs((a-x)*(v-z)-(b-z)*(u-x))<1e-7;
            if(on(p)&&on(q)){edge(p,q,n);break;}
          }
        }
      }
    }
  return faces;
}
