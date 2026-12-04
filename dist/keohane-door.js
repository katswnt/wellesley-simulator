import {keohaneDoorPoint as point,keohaneDoorWidth as width,keohaneDoorFront as front,keohaneDoor2,
  keohanePlanter,keohanePlanterHeight} from './keohane-door-site.js';

export function addKeohaneDoor({bricks,trim,roofs,doors},ground){
  const floor=ground(...keohaneDoor2.door),brick='#ac6553',band='#c9c5b7',frame='#326965',lining='#283330';
  const rear=-.23,eaves=3.43,crest=4.56,leaf=front-.10;
  const at=(u,height,v)=>{
    const [x,z]=point(u,v);return [x,floor+height,z];
  };
  const frontRect=(u,r,lo,hi,v,color,batch=trim)=>batch.quad(at(u,lo,v),at(r,lo,v),at(r,hi,v),at(u,hi,v),color);
  const sideRect=(v,w,lo,hi,u,color,batch=trim)=>batch.quad(at(u,lo,v),at(u,lo,w),at(u,hi,w),at(u,hi,v),color);

  // Keep the masonry piers between the recessed leaf and corner glazing.
  for(const [a,b] of [[0,.22],[.83,1.31],[4.69,5.10],[6.18,width]]){
    frontRect(a,b,-.27,eaves,front,brick,bricks);
  }
  frontRect(0,width,3.17,eaves,front,brick,bricks);
  frontRect(0,width,3.04,3.17,front+.009,band);
  bricks.tri(at(0,eaves,front),at(width,eaves,front),at(width/2,crest,front),brick,[[0,0],[2.6,0],[1.3,1.7]]);
  for(const u of [0,width]){
    sideRect(rear,.27,-.27,eaves,u,brick,bricks);
    sideRect(.27,front,3.17,eaves,u,brick,bricks);
    sideRect(.27,front,3.04,3.17,u+(u===0?-.009:.009),band);
  }

  const panes=(draw,lo,hi,top,door=false)=>{
    draw(lo,hi,-.02,top,frame);
    const cols=door?[lo,lo+1.02,hi-1.02,hi]:[lo,hi];
    const rows=door?[.12,2.17,top]:[.17,1.01,2.04,top];
    for(let col=1;col<cols.length;col++)for(let row=1;row<rows.length;row++){
      draw(cols[col-1]+.043,cols[col]-.043,rows[row-1]+.036,rows[row]-.036,
        row===rows.length-1?'#7c9898':col%2?'#536e72':'#607e80',.007);
    }
  };
  const onFront=v=>(u,r,lo,hi,color,layer=0)=>frontRect(u,r,lo,hi,v+layer,color);
  // The shadowed lining closes the view beyond the glazed shell.
  // Glazing detailing sits on the same door plane as the shared leaf batch.
  frontRect(.05,width-.05,-.20,3.11,leaf-.41,lining);
  sideRect(.10,front-.025,-.20,3.11,.40,lining);
  sideRect(.10,front-.025,-.20,3.11,width-.40,lining);
  doors.quad(at(1.25,-.025,leaf),at(4.75,-.025,leaf),at(4.75,2.17,leaf),at(1.25,2.17,leaf),frame);
  panes(onFront(leaf+.006),1.25,4.75,3.04,true);
  for(const [a,b] of [[.21,.85],[5.09,6.19]])panes(onFront(front+.003),a,b,3.04);
  for(const [u,sign] of [[0,-1],[width,1]]){
    panes((v,w,lo,hi,color,layer=0)=>sideRect(v,w,lo,hi,u+sign*(.005+layer),color),.26,front,3.04);
  }
  for(const u of [2.84,3.16])frontRect(u-.017,u+.017,.91,1.16,leaf+.024,'#cbc0a4');
  // Small door number on the right stile.
  frontRect(3.98,4.16,1.91,2.10,leaf+.018,frame);
  for(const [a,b,h] of [[4.022,4.109,2.060],[4.022,4.109,2.015],[4.022,4.109,1.970]]){
    frontRect(a,b,h,h+.010,leaf+.021,'#dedbd1');
  }
  frontRect(4.099,4.109,2.021,2.060,leaf+.021,'#dedbd1');
  frontRect(4.022,4.032,1.977,2.015,leaf+.021,'#dedbd1');

  for(const u of [-.13,width+.13]){
    roofs.quad(at(u,eaves+.035,rear),at(u,eaves+.035,front+.18),at(width/2,crest+.045,front+.18),
      at(width/2,crest+.045,rear),'#828688',[[0,0],[1,0],[1,.7],[0,.7]]);
    trim.quad(at(u,eaves-.02,front+.18),at(width/2,crest-.035,front+.18),at(width/2,crest+.045,front+.18),
      at(u,eaves+.035,front+.18),'#7a7b74');
  }

  // A low concrete planter beside the tower frames the approach. Its base
  // follows the paved court, and stays behind the line of the glazing.
  const bottom=keohanePlanter.map(([x,z])=>[x,ground(x,z)-.08,z]);
  const top=bottom.map(([x,y,z])=>[x,y+.08+keohanePlanterHeight,z]);
  for(let i=0;i<top.length;i++){
    const j=(i+1)%top.length;
    trim.quad(bottom[i],bottom[j],top[j],top[i],'#aaa59a');
  }
  trim.quad(...top,'#686f4d');
}
