// Locations in the College's 2022 Botanic Gardens map, Garden Features 12 and 9.
export const gardenClassroom={id:'betsys-garden-classroom',name:'Betsy’s Garden Classroom',x:208.13,z:-187.86};
export const oldLabyrinth={id:'woodland-labyrinth',name:'Old woodland labyrinth site',x:39.21,z:-237.30};

// Rough slabs on the grass slope beside the oak. The Paulson photographs
// establish their form. The individual stone outlines and spacing are approximate.
const stones=[
  [208.3,-190.1,2.07,.76,-.16],[210.3,-188.7,1.68,.78,.32],
  [211.3,-186.7,1.59,.82,.74],[210.6,-185.15,1.83,.72,-.22],
  [209.1,-186.0,1.19,.86,.31],[208.85,-188.25,1.52,.65,-.55]
];
export const classroomStones=stones.map(([x,z,length,width,angle])=>{
  const c=Math.cos(angle),s=Math.sin(angle);
  return [[-.5,-.34],[-.31,-.5],[.41,-.5],[.5,-.14],[.44,.46],[-.35,.5],[-.5,.27]].map(([u,v])=>
    [x+c*u*length-s*v*width,z+s*u*length+c*v*width]);
});

export function classroomObstacles(ground){
  return classroomStones.map(poly=>({name:'',poly,roofY:Math.max(...poly.map(([x,z])=>ground(x,z)))+.29}));
}

// Five grass circuits separated by upright cross-cut rounds. Leave the
// entrance on the footpath side and alternate the opening beside each turn.
const turn=.32,inner=1.14,step=.99,outer=inner+5*step;
const at=(r,a)=>[oldLabyrinth.x+r*Math.cos(a),oldLabyrinth.z+r*Math.sin(a)];
export const timberRows=[];
for(let ring=0;ring<=5;ring++){
  const r=inner+ring*step,gate=1.02/r;
  const a0=turn+(ring%2===1?gate:0),a1=turn+2*Math.PI-(ring%2===0?gate:0);
  const count=Math.ceil((a1-a0)*r/.245);
  timberRows.push(Array.from({length:count+1},(_,i)=>at(r,a0+(a1-a0)*i/count)));
}
const count=Math.ceil((outer-inner)/.23);
timberRows.push(Array.from({length:count-1},(_,i)=>at(inner+(i+1)*(outer-inner)/count,turn)));
export function drawLabyrinthMap(ctx){
  ctx.save();ctx.strokeStyle='#796347';ctx.lineWidth=.22;
  for(const row of timberRows){
    ctx.beginPath();ctx.moveTo(...row[0]);
    for(const p of row.slice(1))ctx.lineTo(...p);
    ctx.stroke();
  }
  ctx.fillStyle='#b79c70';ctx.beginPath();ctx.arc(oldLabyrinth.x,oldLabyrinth.z,.58,0,Math.PI*2);ctx.fill();ctx.restore();
}
