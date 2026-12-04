// The College campus-map image identifies this one-storey former Phi Sigma
// house. Two forward wings frame the center porch on ring edge 6.
// https://www.wellesley.edu/ajax/campus-map/drawer/continuing-education
// https://www.wellesleyma.gov/DocumentCenter/View/42758/PlaqueProfile_PhiSigmaHouse
const white='#f1f1e9',shade='#d9d8ce',glass='#536b6d',brick='#b56c58';
import {continuingEducationStations,continuingEducationFloorRise,continuingEducationStepRise} from './continuing-education-site.js';

export function continuingEducationFront(edge,vert,rect,len,ground,trim){
  if(![2,4,6,8].includes(edge))return false;
  const face=(l,r,lo,hi,color,depth=.055)=>rect(trim,l,r,lo,hi,color,depth);
  const y=ground(len/2);
  function box(l,r,n0,n1,lo,hi,color){
    for(const [a,b,c,d] of [
      [l,n0,r,n0],[r,n0,r,n1],[r,n1,l,n1],[l,n1,l,n0]
    ])trim.quad(vert(a,lo,b),vert(c,lo,d),vert(c,hi,d),vert(a,hi,b),color);
    trim.quad(vert(l,hi,n0),vert(r,hi,n0),vert(r,hi,n1),vert(l,hi,n1),color);
  }
  function sash(x,w,lo,h,cols,rows,depth=.07){
    face(x-w/2-.12,x+w/2+.12,lo-.11,lo+h+.12,white,depth);
    face(x-w/2,x+w/2,lo,lo+h,glass,depth+.02);
    for(let j=1;j<cols;j++)face(x-w/2+w*j/cols-.025,x-w/2+w*j/cols+.025,lo,lo+h,white,depth+.04);
    for(let j=1;j<rows;j++)face(x-w/2,x+w/2,lo+h*j/rows-.025,lo+h*j/rows+.025,white,depth+.045);
    box(x-w/2-.16,x+w/2+.16,depth-.03,depth+.11,lo-.14,lo-.055,white);
  }
  if(edge===4||edge===8){
    // Each projecting wing has a low hipped end and a shallow boxed eave.
    const eave=42.16,peak=43.48,left=-.16,right=len+.16;
    const a=vert(left,eave,.22),b=vert(right,eave,.22);
    const c=vert(right,eave,-3.1),d=vert(left,eave,-3.1);
    const near=vert(len/2,peak,-1.9),far=vert(len/2,peak,-3.1);
    trim.tri(a,b,near,'#666764');
    trim.quad(b,c,far,near,'#5c605e');
    trim.quad(d,a,near,far,'#696b67');
    box(.01,len-.01,-.04,.018,41.50,eave-.12,white);
    box(left,right,-.05,.22,eave-.16,eave,'#d5cec0');
  }
  if(edge!==6){
    sash(len/2,edge===2?2.34:3.16,y+.83,1.70,edge===2?3:8,4);
    if(edge!==2)for(const offset of [-.8,0,.8])face(len/2+offset-.04,len/2+offset+.04,y+.83,y+2.53,white,.123);
    return true;
  }
  // The center is set behind four front supports beneath a boxed roof.
  const floor=y+continuingEducationFloorRise,head=41.72;
  // Two brick stacks break the ridge behind the porch in the College photograph.
  for(const s of [-2.0,len+2.4]){
    box(s-.36,s+.36,-5.2,-4.6,41.7,44.92,'#9e6454');
    box(s-.40,s+.40,-5.24,-4.56,44.86,45.00,'#d5c7ac');
    box(s-.35,s+.35,-5.19,-4.61,45.00,45.08,'#55534e');
  }
  face(0,len,y-.22,head,shade,.025);
  box(-.11,len+.11,0,1.80,head-.34,head+.10,white);
  trim.quad(vert(-.15,head+.10,0),vert(len+.15,head+.10,0),
    vert(len+.15,head+.10,1.86),vert(-.15,head+.10,1.86),'#626668');
  box(.02,len-.02,.02,1.86,floor-.13,floor,brick);
  box(.54,len-.54,1.86,2.32,floor-.21,y+continuingEducationStepRise,brick);
  for(let s=.15;s<len-.1;s+=.31)trim.quad(vert(s,floor+.01,.10),vert(s+.025,floor+.01,.10),
    vert(s+.025,floor+.01,1.78),vert(s,floor+.01,1.78),'#d59a7f');
  // The white entry leaf has a four-pane glazed upper section and lower panel.
  face(len/2-.62,len/2+.62,floor,floor+2.50,white,.10);
  face(len/2-.51,len/2+.51,floor+.10,floor+2.37,'#d8d8d1',.125);
  face(len/2-.40,len/2+.40,floor+1.15,floor+2.21,glass,.145);
  face(len/2-.014,len/2+.014,floor+1.15,floor+2.21,white,.16);
  face(len/2-.40,len/2+.40,floor+1.67,floor+1.70,white,.16);
  face(len/2-.38,len/2+.38,floor+.20,floor+.92,white,.16);
  face(len/2+.35,len/2+.40,floor+.93,floor+1.06,'#9a885a',.17);
  for(const s of [len*.17,len*.83])sash(s,.54,floor+1.35,.72,2,2,.10);
  for(const s of continuingEducationStations(len)){
    if(s<.7||s>len-.7){
      box(s-.13,s+.13,1.54,1.81,floor,head-.31,white);
      continue;
    }
    const depth=1.55,r=.135,n=12;
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n;
      trim.quad(vert(s+r*Math.cos(a),floor+.13,depth+r*Math.sin(a)),
        vert(s+r*Math.cos(b),floor+.13,depth+r*Math.sin(b)),
        vert(s+r*.89*Math.cos(b),head-.28,depth+r*.89*Math.sin(b)),
        vert(s+r*.89*Math.cos(a),head-.28,depth+r*.89*Math.sin(a)),white);
    }
    box(s-.20,s+.20,depth-.20,depth+.20,floor,floor+.14,white);
    box(s-.21,s+.21,depth-.21,depth+.21,head-.31,head-.23,white);
  }
  return true;
}
