import {sampleGrid} from './swimming.js';
import {hoopCourse,createHoopRun,createHoopActivity} from './hoop-activity.js';

export function createHoopRolling({container,promptHost,geo,game,world,onStart}) {
  const course=hoopCourse(geo);
  if(!course)return null;
  const run=createHoopRun(course);
  const route=[course.start,...course.line.slice(1,-1).map(([x,z])=>({x,z})),course.finish];
  function paint(ctx,project,angle) {
    ctx.save();
    if(run.phase==='ready'||run.phase==='rolling'||run.phase==='down'){
      ctx.beginPath();
      route.forEach(({x,z},i)=>{
        const [px,py]=project(x,z);
        if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      });
      ctx.strokeStyle='#305181';ctx.lineWidth=2;ctx.setLineDash([4,6]);ctx.stroke();ctx.setLineDash([]);
    }
    for(const [gate,colour] of [[course.start,'#164997'],[course.finish,'#bd8818']]) {
      const ends=[-1,1].map(side=>project(gate.x+side*gate.half*gate.dz,gate.z-side*gate.half*gate.dx));
      ctx.beginPath();ctx.moveTo(...ends[0]);ctx.lineTo(...ends[1]);
      ctx.strokeStyle='#fff6dc';ctx.lineWidth=6;ctx.stroke();
      ctx.strokeStyle=colour;ctx.lineWidth=3;ctx.stroke();
      for(const end of ends){
        ctx.fillStyle=colour;ctx.beginPath();ctx.arc(...end,3.5,0,2*Math.PI);ctx.fill();
      }
    }
    const held=run.phase!=='idle',down=run.phase==='down';
    const spot=held?run.hoop:course.start;
    const [px,py]=project(spot.x,spot.z);
    ctx.translate(px,py);
    ctx.rotate(angle+Math.PI-(held?run.hoop.heading:course.approach.yaw));
    // Match the scale of the walker pictogram, keeping the held rim beside its hand.
    ctx.translate(held&&!down?16:held?0:11,held&&!down?-8:0);
    ctx.beginPath();ctx.ellipse(0,0,down?8:5,down?4:8,held?run.hoop.lean:0,0,2*Math.PI);
    ctx.strokeStyle='#68421b';ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle='#edc784';ctx.lineWidth=2;ctx.stroke();
    if(held&&!down){
      ctx.beginPath();ctx.moveTo(-9,8);ctx.lineTo(-2,3);ctx.strokeStyle='#81502c';ctx.stroke();
    }
    ctx.restore();
  }
  world.setHoopOverlay(paint);
  let previousPhase=run.phase;
  function readState(){
    const state=game.state;
    return {...state,y:sampleGrid(geo.dem,state.x,state.z)+state.y};
  }
  return createHoopActivity({container,promptHost,course,run,game,onStart,readState,visuals:{
    draw(){
      if(run.phase!==previousPhase){world.setHoopOverlay(paint);previousPhase=run.phase;}
    },
    toStart:(x,z,yaw)=>game.teleport(x,z,yaw,yaw),
    dispose:()=>world.setHoopOverlay(null)
  }});
}
