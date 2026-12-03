import * as T from './vendor/three.module.min.js';

// Reuse a single line buffer for footfalls, surface strokes and the initial
// splash. Old rings stay anchored in the lake as the swimmer moves on.
export function createWaterTrail(scene){
  const slots=10,segments=28,positions=new Float32Array(slots*segments*6);
  const geometry=new T.BufferGeometry(),position=new T.BufferAttribute(positions,3);
  position.setUsage(T.DynamicDrawUsage);geometry.setAttribute('position',position);
  const colors=new Float32Array(slots*segments*8).fill(1),color=new T.BufferAttribute(colors,4);
  color.setUsage(T.DynamicDrawUsage);geometry.setAttribute('color',color);
  const material=new T.LineBasicMaterial({color:'#d1e5d9',vertexColors:true,transparent:true,opacity:.56,depthWrite:false});
  const lines=new T.LineSegments(geometry,material);lines.name='Swimmer wake';
  lines.frustumCulled=false;lines.visible=false;scene.add(lines);
  const rings=[];let nextBeat=0,side=1,wasWet=false,time=0;
  function reset(){rings.length=0;nextBeat=0;wasWet=false;lines.visible=false;}
  function update(pos,facing,speed,state,dt){
    time+=dt;
    // A diver well below the surface leaves no rings on it.
    if(state.water&&(state.swimming||state.wading)&&!(state.under>.9)){
      if(time>=nextBeat||!wasWet){
        const entry=!wasWet,offset=entry?0:state.swimming?.29:.14;side=-side;
        rings.push({x:pos.x+side*Math.cos(facing)*offset,z:pos.z-side*Math.sin(facing)*offset,
          y:state.water.surface+.028,radius:entry?.92:state.swimming?.68:.43,born:time});
        if(rings.length>slots)rings.shift();
        nextBeat=time+(state.swimming?(speed>.42?.56/Math.max(.85,speed/1.55):1.15):(speed>.15?.79/speed:1.85));
      }
      wasWet=true;
    }else wasWet=false;
    while(rings.length&&time-rings[0].born>1.5)rings.shift();
    lines.visible=rings.length>0;if(!lines.visible)return;
    let k=0;
    for(const ring of rings){
      const age=(time-ring.born)/1.5,r=.12+ring.radius*age;
      const span=age<.5?1:1-(age-.5)*.67;
      const alpha=(1-age)**1.3;
      for(let i=0;i<segments;i++){
        const a=i*Math.PI*2/segments,b=(i+span)*Math.PI*2/segments;
        const v=k/3;colors[v*4+3]=colors[(v+1)*4+3]=alpha;
        positions[k++]=ring.x+Math.cos(a)*r;positions[k++]=ring.y;positions[k++]=ring.z+Math.sin(a)*r;
        positions[k++]=ring.x+Math.cos(b)*r;positions[k++]=ring.y;positions[k++]=ring.z+Math.sin(b)*r;
      }
    }
    geometry.setDrawRange(0,k/3);position.needsUpdate=color.needsUpdate=true;
  }
  return {update,reset,dispose(){lines.removeFromParent();geometry.dispose();material.dispose();}};
}
