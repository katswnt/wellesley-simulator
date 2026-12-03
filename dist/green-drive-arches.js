// Cut the mapped ends out of the existing surveyed facades. The end section
// follows the footprint edges, including those that meet at a small angle.
export function buildDriveArches(poly,drive,trim){
  const faces=new Map(),pieces=12;
  const stone='#b9aa94',edge='#c7baa4',reveal='#84796a';
  const sample=(r,i)=>r.half*(2*i/pieces-1);

  function registerEnd(route,station,segment){
    const {x,z}=station,{dx,dz}=segment;
    const center=poly.findIndex(p=>Math.hypot(p[0]-x,p[1]-z)<.05);
    if(center<0)throw Error('Green Hall passage lost its footprint node');
    const halves=[];
    for(const sign of [-1,1]){
      let vertex=center,previous=0;
      // Continue onto the next collinear edge if the footprint has a short
      // vertex between the centre line and the jamb.
      for(let k=0;k<3;k++){
        const next=(vertex+sign+poly.length)%poly.length,a=poly[vertex],b=poly[next];
        const side=(b[0]-x)*dz-(b[1]-z)*dx;
        // A corner can turn back toward the passage axis. That next facade
        // is beside the mouth, not a continuation of it: following it would
        // cut a broad false opening under its windows.
        if(Math.abs(side)<=Math.abs(previous)+1e-6)break;
        const index=sign===1?vertex:next;
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const mouth={route,base:station.base,t0:sign===1?0:length,t1:sign===1?length:0,
          v0:previous,v1:side};
        if(!faces.has(index))faces.set(index,[]);
        faces.get(index).push(mouth);
        halves.push({a,b,lo:previous,hi:side});
        if(Math.abs(side)>=route.half+.24)break;
        previous=side;vertex=next;
      }
    }
    return v=>{
      const s=halves.find(s=>v>=Math.min(s.lo,s.hi)-1e-6&&v<=Math.max(s.lo,s.hi)+1e-6);
      if(!s)throw Error('Green Hall jamb exceeds adjoining face');
      const t=(v-s.lo)/(s.hi-s.lo);
      return [s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t];
    };
  }

  for(const r of drive.routes){
    const rings=r.stations.map((station,i)=>{
      let offset;
      if(i===0||i===r.stations.length-1){
        offset=registerEnd(r,station,r.segments[i===0?0:i-1]);
      }else{
        const a=r.segments[i-1],b=r.segments[i],den=1+a.dx*b.dx+a.dz*b.dz;
        offset=v=>[station.x+v*(a.dz+b.dz)/den,station.z-v*(a.dx+b.dx)/den];
      }
      const point=(v,y)=>{const [x,z]=offset(v);return [x,station.base+y,z];};
      return [point(-r.half,-.95),...Array.from({length:pieces+1},(_,j)=>{
        const v=sample(r,j);return point(v,r.clearance(v));
      }),point(r.half,-.95)];
    });
    for(let i=1;i<rings.length;i++){
      const a=rings[i-1],b=rings[i];
      const band=(r,s)=>r.map((p,j)=>p.map((v,k)=>v+(b[j][k]-a[j][k])*s));
      // The stone architrave returns below the soffit at each daylight end.
      const length=r.segments[i-1].length;
      const sections=[[a,0]];
      if(i===1)sections.push([band(a,.15/length),1],[band(a,.25/length),2]);
      if(i===rings.length-1)sections.push([band(a,1-.25/length),0],[band(a,1-.15/length),2]);
      sections.push([b,i===rings.length-1?1:0]);
      for(let k=1;k<sections.length;k++){
        const [start]=sections[k-1],[end,tone]=sections[k];
        for(let j=1;j<a.length;j++){
          const side=j===1||j===a.length-1;
          trim.quad(start[j-1],end[j-1],end[j],start[j],tone===1?stone:tone===2?'#a79883':side?'#978777':reveal);
        }
      }
    }
  }

  const sideAt=(m,t)=>m.v0+(m.v1-m.v0)*(t-m.t0)/(m.t1-m.t0);
  const cuts=(index,len)=>{
    const list=[0,len],mouths=faces.get(index)||[];
    for(const m of mouths){
      const {half}=m.route;
      for(const side of [-half-.24,-half-.08,...Array.from({length:pieces+1},(_,j)=>sample(m.route,j)),half+.08,half+.24]){
        const t=m.t0+(side-m.v0)*(m.t1-m.t0)/(m.v1-m.v0);
        if(t>.0001&&t<len-.0001)list.push(t);
      }
    }
    return list;
  };
  function wall(index,f,t,u,bottom){
    const mouths=faces.get(index)||[];
    for(const m of mouths){
      const side=sideAt(m,(t+u)/2),{half}=m.route;
      if(Math.abs(side)>half+.24)continue;
      const cap=q=>m.base+m.route.clearance(sideAt(m,q));
      if(Math.abs(side)>=half){
        const spring=m.base+m.route.clearance(half);
        f.rect(trim,t,u,bottom,spring+.25,.036,stone);
        for(let y=m.base+.35;y<spring+.24;y+=.48)f.rect(trim,t,u,y,y+.021,.039,'#9e907d');
        const v=Math.abs(side)-half;
        if(v<.10)f.rect(trim,t,u,bottom,spring+.25,.057,edge);
        return null;
      }
      // Exposed stone course and small projecting rim on the existing wall.
      const a=cap(t),b=cap(u);
      trim.quad(f.pt(t,a,.033),f.pt(u,b,.033),f.pt(u,b+.24,.033),f.pt(t,a+.24,.033),stone);
      trim.quad(f.pt(t,a+.22,.052),f.pt(u,b+.22,.052),f.pt(u,b+.28,.052),f.pt(t,a+.28,.052),edge);
      trim.quad(f.pt(t,a,.075),f.pt(u,b,.075),f.pt(u,b+.062,.075),f.pt(t,a+.062,.075),edge);
      const rib=(sideAt(m,t)/half+1)*pieces/2;
      if(Math.abs(Math.round(rib)-rib)<.001&&u-t>.018){
        const v=t+.018,y=cap(v);
        trim.quad(f.pt(t,a+.064,.038),f.pt(v,y+.064,.038),f.pt(v,y+.22,.038),f.pt(t,a+.22,.038),'#968975');
      }
      return [a,b];
    }
    return null;
  }
  function windowOverlap(index,t,y,width){
    return (faces.get(index)||[]).some(m=>{
      const v=sideAt(m,t),reach=Math.abs((m.v1-m.v0)/(m.t1-m.t0))*width/2;
      return Math.abs(v)<m.route.half+reach+.27&&y<m.base+m.route.clearance(Math.max(0,Math.abs(v)-reach))+.30;
    });
  }
  return {cuts,wall,windowOverlap};
}
