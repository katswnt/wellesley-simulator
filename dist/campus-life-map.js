import {createPopulation} from './campus-life-population.js';

// Draw a small class-coloured coat and head, set apart from the blue disc
// of the actual visitor. Only the nearby members of the same cast appear.
export function createMapLife(world,geo){
  const life=createPopulation(world,geo);
  life.draw=(ctx,project,angle=0)=>{
    for(const p of life.people){
      const [x,z]=project(p.x,p.z);
      ctx.save();ctx.translate(x,z);ctx.rotate(angle-p.heading);ctx.globalAlpha=p.opacity;
      ctx.fillStyle=p.colour;ctx.strokeStyle='#fffbed';ctx.lineWidth=1.25;
      ctx.beginPath();ctx.ellipse(0,0,3.6,2.8,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='#43382e';ctx.beginPath();ctx.arc(0,.2,1.5,0,Math.PI*2);ctx.fill();
      if(p.activity==='ride'){
        ctx.strokeStyle='#334947';ctx.lineWidth=1.7;
        ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(0,-3);ctx.moveTo(0,3);ctx.lineTo(0,6);ctx.stroke();
      }
      ctx.restore();
    }
  };
  return life;
}
