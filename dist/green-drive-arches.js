// Cut the mapped ends out of the existing surveyed facades. The end section
// follows the footprint edges, including those that meet at a small angle.
export function buildDriveArches(poly,drive,trim,brickwork=trim){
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
        const mouth={route,lower:route.foot&&station===route.stations.at(-1),base:station.base,t0:sign===1?0:length,t1:sign===1?length:0,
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

  function footArcade(a,b,length){
    const spring=.81,peak=1.56,near=a.at(-1),far=b.at(-1);
    const point=(t,y,depth=0)=>{
      const x=near[0]+(far[0]-near[0])*t,z=near[2]+(far[2]-near[2])*t;
      return [x+depth*(far[2]-near[2])/length,near[1]+(far[1]-near[1])*t+.95+y,
        z-depth*(far[0]-near[0])/length];
    };
    const masonry=(lo,hi,base,top,tint,depth=0)=>trim.quad(point(lo,base,depth),point(hi,base,depth),
      point(hi,top,depth),point(lo,top,depth),tint);
    masonry(0,1,-.95,.35,'#9f9286');
    for(const [lo,hi] of [[0,.15],[.43,.55],[.83,1]]){
      masonry(lo,hi,.35,2.05,'#a4998e');
      const c=(lo+hi)/2;
      masonry(c-.035,c+.035,.37,.47,'#bfb1a0',-.05);
      masonry(c-.027,c+.027,.44,1.21,'#b8aa96',-.055);
      masonry(c-.042,c+.042,1.21,1.32,'#c1b39d',-.065);
    }
    for(const [lo,hi] of [[.15,.43],[.55,.83]]){
      const opening=(t,d)=>point(lo+(hi-lo)*t,spring+(peak-spring)*(1-Math.abs(2*t-1)**1.45),d);
      for(let j=0;j<8;j++){
        const t=j/8,u=(j+1)/8,up=lo+(hi-lo)*t,v=lo+(hi-lo)*u;
        trim.quad(opening(t,0),opening(u,0),point(v,2.05),point(up,2.05),'#a4998e');
        trim.quad(opening(t,0),opening(u,0),opening(u,.26),opening(t,.26),'#7b6f63');
      }
      for(const t of [lo,hi])trim.quad(point(t,.35),point(t,spring),point(t,spring,.26),point(t,.35,.26),'#807467');
      masonry(lo,hi,.35,peak,'#62564c',.46);
    }
  }

  function footHandrail(a,b){
    const near=a[0],far=b[0];
    const rail=(t,y,side)=>{
      const [x,,z]=near.map((v,i)=>v+(far[i]-v)*t);
      const center=a.at(-1).map((v,i)=>v+(b.at(-1)[i]-v)*t);
      const len=Math.hypot(center[0]-x,center[2]-z);
      return [x+(center[0]-x)*side/len,near[1]+(far[1]-near[1])*t+.95+y,z+(center[2]-z)*side/len];
    };
    for(const side of [.081,.127])trim.quad(rail(0,1.07,side),rail(1,1.07,side),rail(1,1.12,side),rail(0,1.12,side),'#38332e');
    trim.quad(rail(0,1.12,.081),rail(1,1.12,.081),rail(1,1.12,.127),rail(0,1.12,.127),'#514840');
    for(const t of [.19,.56,.84]){
      trim.quad(rail(t-.008,.97,.008),rail(t+.008,.97,.008),rail(t+.008,1.10,.127),rail(t-.008,1.10,.127),'#403832');
    }
  }

  function footLantern(ring,{dx,dz}){
    const [x,base,z]=ring[0];
    const origin=[x-dz*.44,z+dx*.44],y=base+2.53;
    const at=(u,d,h)=>[origin[0]+dz*u+dx*d,y+h,origin[1]-dx*u+dz*d];
    const dark='#343230';
    trim.quad(at(-.03,.045,.55),at(.03,.045,.55),at(.03,.08,.08),at(-.03,.08,.08),dark);
    trim.quad(at(-.024,.05,.45),at(.024,.05,.45),at(.024,.30,.34),at(-.024,.30,.34),dark);
    const square=(radius,height)=>[[-radius,-radius],[radius,-radius],[radius,radius],[-radius,radius]]
      .map(([u,d])=>at(u,.31+d,height));
    const low=square(.074,0),high=square(.11,.22);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      trim.quad(low[i],low[j],high[j],high[i],'#a39d79');
      trim.tri(high[i],high[j],at(0,.31,.33),dark);
      const inside=high[i].map((v,k)=>v+(high[j][k]-v)*.107);
      const toe=low[i].map((v,k)=>v+(low[j][k]-v)*.107);
      trim.quad(low[i],toe,inside,high[i],dark);
    }
    trim.quad(...low,dark);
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
      const arcade=r.foot&&i===1;
      if(arcade)footArcade(a,b,length);
      if(r.foot&&i===rings.length-1)footLantern(b,r.segments[i-1]);
      if(r.foot)footHandrail(a,b);
      if(i===1)sections.push([band(a,.15/length),1],[band(a,.25/length),2]);
      if(i===rings.length-1)sections.push([band(a,1-.25/length),0],[band(a,1-.15/length),2]);
      sections.push([b,i===rings.length-1?1:0]);
      for(let k=1;k<sections.length;k++){
        const [start]=sections[k-1],[end,tone]=sections[k];
        for(let j=1;j<a.length;j++){
          const side=j===1||j===a.length-1;
          if(arcade&&j===a.length-1)continue;
          if(r.foot&&tone===0){
            const face=[start[j-1],end[j-1],end[j],start[j]],w=Math.hypot(end[j][0]-start[j][0],end[j][2]-start[j][2]);
            const h=Math.hypot(start[j][0]-start[j-1][0],start[j][1]-start[j-1][1],start[j][2]-start[j-1][2]);
            brickwork.quad(...face,side?'#925e4e':'#735449',[[0,0],[w/3.5,0],[w/3.5,h/3.5],[0,h/3.5]]);
            continue;
          }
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
      const ends=m.lower?[-half-2.4,half+2.4]:[];
      for(const side of [...ends,-half-.24,-half-.08,...Array.from({length:pieces+1},(_,j)=>sample(m.route,j)),half+.08,half+.24]){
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
      if(m.lower&&Math.abs(side)>half+.24&&Math.abs(side)<half+2.4){
        const top=m.base+1.66;
        for(let y=m.base-1.85,i=0;y<top;y+=.28,i++){
          const tint=['#928e86','#9b978d','#a4a095','#87847b'][i%4];
          f.rect(trim,t,u,y,Math.min(y+.273,top),.026,tint);
        }
        f.rect(trim,t,u,top,top+.065,.064,'#a9a597');
        return null;
      }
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
