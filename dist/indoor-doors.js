import * as T from './vendor/three.module.min.js';
import {roomBuilder} from './indoor-kit.js';

// Coordinates are local to the supplied room or floor, in metres. Positive
// swing rotates the leaf from its closed direction toward increasing z.
export function createRoomDoor(parent,{hinge,closedEnd,swing,open=true,height=2.08,color='#aa8562',panel='#be9f7c'}){
  const [hx,hz]=hinge,dx=closedEnd[0]-hx,dz=closedEnd[1]-hz;
  const width=Math.hypot(dx,dz),closedAngle=Math.atan2(dz,dx);
  const leaf=new T.Group();leaf.position.set(hx,0,hz);parent.add(leaf);
  const b=roomBuilder(leaf);
  b.box(width/2,height/2,0,width-.016,height,.052,color);
  for(const side of [-1,1]){
    b.box(width*.5,height*.7,side*.03,width*.25,height*.21,.014,panel);
    b.round(width-.10,Math.min(1,height*.46),side*.059,.055,.055,.055,'#8d816b');
  }
  b.finish();
  let isOpen;
  function setOpen(value){
    isOpen=Boolean(value);
    leaf.rotation.y=-(closedAngle+(isOpen?swing:0));
  }
  function blocksAt(x,z,radius,state){
    const angle=closedAngle+(state?swing:0),c=Math.cos(angle),s=Math.sin(angle);
    const ax=x-hx,az=z-hz,along=Math.max(0,Math.min(width,ax*c+az*s));
    return (ax-along*c)**2+(az-along*s)**2<(radius+.03)**2;
  }
  setOpen(open);
  return {
    get isOpen(){return isOpen;},
    near(x,z){return Math.hypot(x-hx-dx/2,z-hz-dz/2);},
    blocks(x,z,radius=.21){return blocksAt(x,z,radius,isOpen);},
    toggle(x,z,radius=.21){
      if(blocksAt(x,z,radius,!isOpen))return false;
      setOpen(!isOpen);return true;
    },
    setOpen
  };
}
