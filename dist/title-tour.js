// Bearings run clockwise from south in the simulator's east/south metre grid.
// Heights and aim points refer to the local terrain at the landmark.
const shots = [
  {id:'galen-stone-tower', angle:[1.48,1.95], radius:[85,102], height:[35,43], aim:[-3,23,0]},
  {id:'lake-waban', angle:[-.79,-.31], radius:[264,202], height:[63,46], aim:[0,-1,0]},
  {id:'tower-court', angle:[.61,1.04], radius:[141,112], height:[68,65], aim:[0,12,0]},
  {id:'davis-museum', angle:[-1.14,-.62], radius:[95,86], height:[56,62], aim:[-1,17,-3]},
  {id:'houghton-chapel', angle:[1.02,1.55], radius:[85,67], height:[68,63], aim:[0,12,0]},
  {id:'science-center', angle:[-.78,-1.22], radius:[144,128], height:[85,77], aim:[0,15,0]},
  {id:'hazard-quadrangle', angle:[-.26,.22], radius:[139,118], height:[60,48], aim:[0,9,25]},
  {id:'campus-center', angle:[-.82,-.40], radius:[103,92], height:[38,32], aim:[-1,9,-2]}
];

const shotSeconds=12;
const mix=(a,b,k)=>a+(b-a)*k;

export function createTitleTour(camera, landmarks, groundHeight, towerPosition) {
  const anchors=shots.map(shot=>{
    const mark=landmarks.find(mark=>mark.id===shot.id);
    const {x,z}=mark;
    const base=shot.id==='galen-stone-tower'?towerPosition.y:groundHeight(x,z);
    return {...shot,name:mark.name,x,z,base};
  });
  return function moveCamera(elapsed) {
    const seconds=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
    const sequence=Math.floor(seconds/shotSeconds),phase=seconds%shotSeconds;
    const index=sequence%anchors.length,shot=anchors[index],k=phase/shotSeconds;
    const theta=mix(...shot.angle,k);
    // Give broad sites space on a phone while retaining the opening composition.
    const portrait=index===0?0:Math.max(0,Math.min(1,(.95-camera.aspect)/.52));
    const radius=mix(...shot.radius,k)*(1+portrait*.39);
    const x=shot.x+Math.sin(theta)*radius,z=shot.z+Math.cos(theta)*radius;
    const y=Math.max(groundHeight(x,z)+25,shot.base+mix(...shot.height,k)*(1+portrait*.20));
    camera.position.set(x,y,z);
    camera.lookAt(shot.x+shot.aim[0],shot.base+shot.aim[1],shot.z+shot.aim[2]);
    return {name:shot.name,sequence,phase};
  };
}
