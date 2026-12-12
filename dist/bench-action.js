import {benchPoint} from './bench-sites.js';

// Walking clearance is deliberately unchanged. A picnic table, guardrail,
// or porch is still solid on foot. A seat has one way in and the same way out.
export function benchAvailable(bench,historical){
  return !(bench.kind==='whitin'&&historical);
}

export function seatedPoint(bench){
  return benchPoint(bench,0,bench.offset??.11);
}

export function nearbySeat(benches,position,free,historical=false){
  let best=null,range=2.5**2;
  for(const bench of benches){
    const dx=position.x-bench.x,dz=position.z-bench.z,d=dx*dx+dz*dz;
    if(d>=range||!benchAvailable(bench,historical))continue;
    if(position.y!==undefined&&Math.abs(position.y-bench.y)>.58)continue;
    const [x,z]=seatedPoint(bench);
    const [ax,az]=bench.access??benchPoint(bench,0,.86);
    // Trace through the existing walking rules to the open side. This keeps
    // the action from reaching through a wall or across a stretch of water.
    function reachable(px,pz){
      const ex=px-ax,ez=pz-az;
      const steps=Math.max(1,Math.ceil(Math.hypot(ex,ez)/.2));
      for(let i=0;i<=steps;i++)if(!free(ax+ex*i/steps,az+ez*i/steps,bench.y))return false;
      return true;
    }
    if(!reachable(position.x,position.z)||(!bench.access&&!reachable(x,z)))continue;
    best={bench,x,z,exit:[ax,az]};range=d;
  }
  return best;
}

// A small park bench at each location, and a different player glyph while
// resting. Hide duplicate symbols where two seats share a table or a deck.
export function drawBenchSymbols(ctx,benches,project,historical,width,height){
  const marked=[];
  ctx.save();
  ctx.lineCap='round';ctx.lineWidth=1.7;ctx.strokeStyle='#684329';ctx.fillStyle='#fff4d6';
  for(const bench of benches){
    if(!benchAvailable(bench,historical))continue;
    const [x,z]=project(bench.x,bench.z);
    if(x<0||z<0||x>width||z>height||marked.some(([px,pz])=>Math.hypot(x-px,z-pz)<15))continue;
    marked.push([x,z]);
    ctx.beginPath();ctx.arc(x,z,7.25,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(x-4,z-2.8);ctx.lineTo(x+4,z-2.8);
    ctx.moveTo(x-5,z+.3);ctx.lineTo(x+5,z+.3);
    for(const side of [-3,3]){ctx.moveTo(x+side,z+.3);ctx.lineTo(x+side,z+3.4);}
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSitter(ctx){
  ctx.fillStyle=ctx.strokeStyle='#fff8e5';ctx.lineWidth=2.3;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.arc(-2,-6,2.2,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.moveTo(-3,-2);ctx.lineTo(-3,1);ctx.lineTo(4,1);ctx.lineTo(5,6);ctx.lineTo(7,6);
  ctx.moveTo(-7,4);ctx.lineTo(0,4);ctx.moveTo(-6,4);ctx.lineTo(-6,7);ctx.stroke();
}

// The picnic table and the rear of Shakespeare's west porch block walking
// even at head height. Limit the camera exception to the air above that
// table or beneath the porch soffit. This never changes movement collision.
export function seatCameraFits(bench,x,z,y){
  if(bench.kind!=='picnic'&&bench.kind!=='porch')return false;
  const c=Math.cos(bench.angle),s=Math.sin(bench.angle);
  const along=(x-bench.x)*c-(z-bench.z)*s,front=(x-bench.x)*s+(z-bench.z)*c;
  if(bench.kind==='picnic')return y>bench.y+.82&&Math.abs(along)<1.44&&Math.abs(front-.575)<1.16;
  return along>-.86&&along<3.05&&front>-.19&&front<1.51&&y>bench.y+.58&&y<bench.y+2.23;
}
