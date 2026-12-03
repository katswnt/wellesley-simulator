// Critically damp the height used by the camera. Feet still land on each
// individual tread. Carry jumps, swimming and climbs with the explorer.
export function followCameraHeight(state,floor,freeMotion,dt,snap=false){
  const previous=state.y;
  if(snap){
    state.y=floor;
    state.velocity=0;
  }else{
    const rate=16,offset=state.y+freeMotion-floor;
    const slope=state.velocity+rate*offset,decay=Math.exp(-rate*dt);
    state.y=floor+(offset+slope*dt)*decay;
    state.velocity=(state.velocity-rate*slope*dt)*decay;
  }
  return state.y-previous;
}
