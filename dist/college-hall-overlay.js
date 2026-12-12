import {pavilions,worldPoint} from './college-hall-site.js';

export function neighbours(geo){
  return geo.buildings.filter(b=>b.poly.some(([x,z])=>Math.hypot(x+264,z-92)<=360));
}

// The survey stores decimetres in campus coordinates, including roof
// elevation. Only the modern ground supplies the footing of each wall.
export function outlines(buildings,ground){
  const triangles=[],lines=[];
  const segment=(a,b)=>lines.push(...a,...b);
  for(const b of buildings){
    const survey=b.roofSurvey,top=[];
    const base=Math.min(...b.poly.map(([x,z])=>ground(x,z)))-.2;
    if(survey){
      for(let i=0;i<survey.v.length;i+=3)top.push([survey.v[i]/10,survey.v[i+1]/10,survey.v[i+2]/10]);
      for(const i of survey.t)triangles.push(...top[i]);
    }
    const rings=survey?survey.edges.map(r=>r.map(i=>top[i])):[b.poly.map(([x,z])=>[x,base+b.height,z])];
    for(const ring of rings)for(let j=0;j<ring.length;j++){
      const a=ring[j],b=ring[(j+1)%ring.length],c=[b[0],base,b[2]],d=[a[0],base,a[2]];
      triangles.push(...a,...b,...d,...d,...b,...c);
      segment(a,b);segment(c,d);
      // Vertical lines mark corners. Ignore intermediate LiDAR samples.
      const prev=ring[(j+ring.length-1)%ring.length];
      const ax=a[0]-prev[0],az=a[2]-prev[2],bx=b[0]-a[0],bz=b[2]-a[2];
      if(Math.abs(ax*bz-az*bx)>.24*Math.hypot(ax,az)*Math.hypot(bx,bz))segment(a,d);
    }
  }
  return {triangles,lines};
}

export async function modernContext(geo,hall,ground,canvas){
  const buildings=neighbours(geo),ctx=canvas.getContext('2d');
  let group;
  if(hall){
    const T=await import('./vendor/three.module.min.js');
    const {triangles,lines}=outlines(buildings,ground);
    group=new T.Group();group.name='Present-day outlines';
    const geometry=array=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(array,3));
      return g;
    };
    const shared={transparent:true,depthWrite:false,fog:false};
    const shells=new T.Mesh(geometry(triangles),new T.MeshBasicMaterial({...shared,color:0x408dad,
      depthTest:true,opacity:.12,side:T.DoubleSide}));
    shells.material.forceSinglePass=true;
    const rims=new T.LineSegments(geometry(lines),new T.LineBasicMaterial({...shared,color:0x174f68,opacity:.58}));
    shells.renderOrder=8;rims.renderOrder=9;
    group.add(shells,rims);hall.scene.add(group);
  }
  // A north-up inset works on the illustrated tour too. No labels or
  // projected markers can cover the historical view.
  const chart=document.createElement('canvas');
  chart.width=canvas.width=520;chart.height=canvas.height=380;
  const g=chart.getContext('2d'),scale=1.02,toX=x=>(x+264)*scale+260,toZ=z=>(z-52)*scale+190;
  const path=ring=>{
    g.moveTo(toX(ring[0][0]),toZ(ring[0][1]));
    for(const [x,z] of ring)g.lineTo(toX(x),toZ(z));
    g.closePath();
  };
  g.fillStyle='#f8f5e9';g.fillRect(0,0,520,380);
  for(const w of geo.water){g.beginPath();path(w.poly);g.fillStyle='#bfdde1';g.fill();}
  for(const b of buildings){
    g.beginPath();path(b.poly);for(const hole of b.holes??[])path(hole);
    g.fillStyle='#6899ac94';g.fill('evenodd');g.strokeStyle='#355c74';g.lineWidth=2;g.stroke();
  }
  g.beginPath();
  for(const {x,z,w,d} of pavilions)path([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>worldPoint(x+a*w/2,z+b*d/2)));
  g.fillStyle='#a2442ddb';g.fill();
  g.fillStyle='#17384c';g.font='bold 27px sans-serif';g.fillText('N',478,36);
  g.beginPath();g.moveTo(488,44);g.lineTo(475,79);g.lineTo(488,72);g.lineTo(501,79);g.fill();
  let lastX,lastZ,lastYaw;
  function update(x,z,yaw,today){
    if(group)group.visible=!today;
    if(lastX===x&&lastZ===z&&lastYaw===yaw)return;
    lastX=x;lastZ=z;lastYaw=yaw;
    ctx.drawImage(chart,0,0);ctx.save();ctx.translate(toX(x),toZ(z));ctx.rotate(-yaw);
    ctx.fillStyle='#0f2545';ctx.strokeStyle='#fff';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(0,22);ctx.lineTo(-12,-12);ctx.lineTo(0,-7);ctx.lineTo(12,-12);
    ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
  return {update,dispose(){
    if(group){group.removeFromParent();for(const m of group.children){m.geometry.dispose();m.material.dispose();}}
  }};
}
