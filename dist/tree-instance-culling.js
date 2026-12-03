// Keep only instances that could survive the foliage shader's distance mask in
// the active draw range. Swap the complete transform and tint together. The
// fixed tile bound still encloses every instance when the camera comes back.
// Anything else kept for each instance (mesh.userData.perInstance, a list of
// arrays with one entry for each) is swapped with it.
export function limitTreeInstances(mesh,x,z,maxDistance){
  const matrices=mesh.instanceMatrix.array,colors=mesh.instanceColor.array,others=mesh.userData?.perInstance??[];
  const maxSquared=maxDistance*maxDistance,total=mesh.instanceMatrix.count;
  function inRange(index){
    const p=index*16,dx=matrices[p+12]-x,dz=matrices[p+14]-z;
    return dx*dx+dz*dz<=maxSquared;
  }
  let front=0,back=total-1,swapped=false;
  while(front<=back){
    while(front<=back&&inRange(front))front++;
    while(front<=back&&!inRange(back))back--;
    if(front<back){
      for(let k=0;k<16;k++){
        const first=front*16+k,last=back*16+k,temp=matrices[first];
        matrices[first]=matrices[last];matrices[last]=temp;
      }
      for(let k=0;k<3;k++){
        const first=front*3+k,last=back*3+k,temp=colors[first];
        colors[first]=colors[last];colors[last]=temp;
      }
      for(const {array} of others){const temp=array[front];array[front]=array[back];array[back]=temp;}
      front++;back--;swapped=true;
    }
  }
  if(swapped){
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    for(const {attribute} of others)if(attribute)attribute.needsUpdate=true;
  }
  mesh.count=front;mesh.visible=front>0;
}
