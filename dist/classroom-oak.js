import {addSurveyTree} from './survey-trees.js';

// College Garden Trees inventory, feature 1068, accession 1925-2755A.
// The single white oak stem measured 40 inches at breast height in 2022.
export const classroomOak={inventoryId:1068,x:209.8205,z:-183.3803,diameter:1.016};

export function classroomOakRow(row){
  const [x,z,height,major,minor,angle,base,taper,east,south]=row;
  return [classroomOak.x,classroomOak.z,height,major,minor,angle,base,taper,
    x+east-classroomOak.x,z+south-classroomOak.z];
}

export function addClassroomOak(row,hAt,parts,treeTops){
  // Keep the surveyed canopy, and draw the photographed low fork over its
  // measured stem. Branch dimensions and directions are approximate.
  const dressed=addSurveyTree(row,'Quercus alba',hAt,{...parts,timber:null,fineWood:null},treeTops);
  const [x,z]=row,y=hAt(x,z);
  const trunk=[[0,0,0],[-.06,2.63,.14],[-.37,4.24,.20]];
  const limbs=[
    [trunk[1],[-1.97,3.63,-.16],[-4.90,4.30,.56]],
    [trunk[2],[-1.12,6.10,-.94],[-2.08,7.70,-2.63]],
    [trunk[2],[.84,5.57,1.57],[3.27,6.44,3.22]],
    [trunk[2],[-.65,6.83,.11],[-.29,8.50,1.29]]
  ];
  const radius=classroomOak.diameter/2;
  function segment(group,a,b,radius,tint){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    group.add(x+(a[0]+b[0])/2,y+(a[1]+b[1])/2,z+(a[2]+b[2])/2,
      radius,Math.hypot(dx,dy,dz),radius,tint,Math.atan2(dz,-dx),Math.atan2(Math.hypot(dx,dz),dy));
  }
  const breastHeightTaper=1-(1-.69)*1.37/trunk[1][1];
  segment(parts.timber,trunk[0],trunk[1],radius/breastHeightTaper,'#746d61');
  segment(parts.timber,trunk[1],trunk[2],radius*.87,'#746d61');
  for(const [a,b,c] of limbs){
    segment(parts.fineWood,a,b,radius*.60,'#756e61');
    segment(parts.fineWood,b,c,radius*.38,'#7f786b');
  }
  return dressed;
}
