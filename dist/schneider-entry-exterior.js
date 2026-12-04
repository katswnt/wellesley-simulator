import {walkLift} from './pavement-dimensions.js';
import {schneiderDoor,schneiderEntryStation as center,schneiderLeafDepth as leaf,schneiderWalkLift} from './schneider-entry-site.js';

export function addSchneiderEntry(f,trim,ground){
  const floor=ground(...schneiderDoor)+walkLift+schneiderWalkLift;
  const l=center-2.23,r=center+2.23,frame='#383d39',tint='#596b68',head=3.02;
  const rect=(a,b,y,z,depth,color)=>f.rect(a,b,floor+y,floor+z,color,depth);
  rect(l-.07,r+.07,-.12,head,leaf-.012,frame);
  for(const [a,b] of [[l,center-1.03],[center-1.03,center],[center,center+1.03],[center+1.03,r]]){
    rect(a+.045,b-.045,.085,2.32,leaf+.011,tint);
    rect(a+.045,b-.045,2.42,head-.09,leaf+.011,'#778480');
  }
  for(const x of [center-.14,center+.14])rect(x-.018,x+.018,1.02,1.28,leaf+.031,'#b4a692');
  for(const x of [l,r]){
    trim.quad(f.p(x,floor-.11,0),f.p(x,floor-.11,leaf-.01),f.p(x,floor+head,leaf-.01),f.p(x,floor+head,0),frame);
  }
  const outset=1.26,a=l-.24,b=r+.24;
  trim.quad(f.p(a,floor+3.22,0),f.p(b,floor+3.22,0),f.p(b,floor+3.14,outset),f.p(a,floor+3.14,outset),'#716b62');
  trim.quad(f.p(a,floor+3.06,0),f.p(b,floor+3.06,0),f.p(b,floor+3.02,outset),f.p(a,floor+3.02,outset),'#9d8e76');
  rect(a,b,3.02,3.14,outset,'#aa846e');
  for(const x of [a,b]){
    trim.quad(f.p(x,floor+3.06,0),f.p(x,floor+3.02,outset),f.p(x,floor+3.14,outset),f.p(x,floor+3.22,0),'#977762');
  }
}
