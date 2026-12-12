// All distances and projections use the outdoor world's local metre coordinates.
export const arrivalRadius=3.4;
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);

// title names the walk on its card; arrival is said at the end; ending labels the card's close button.
export function createWalkingTrail(points,instructions,{title='Davis to Lulu',arrival='You’ve reached Lulu Chow Wang Campus Center.',ending='End marked walk',minutes=null}={}){
  if(points.length<2)throw Error('A marked walk needs two points');
  const lengths=[0];
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+distance(points[i-1],points[i]));
  const total=lengths.at(-1);
  function project(x,z){
    let closest=null;
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,len=lengths[i]-lengths[i-1];
      if(!len)continue;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(len*len)));
      const x1=ax+t*dx,z1=az+t*dz,offset=Math.hypot(x1-x,z1-z);
      if(!closest||offset<closest.offset)closest={x:x1,z:z1,along:lengths[i-1]+t*len,offset};
    }
    return closest;
  }
  function at(along){
    let i=1;
    while(i<lengths.length-1&&lengths[i]<along)i++;
    const t=Math.max(0,Math.min(1,(along-lengths[i-1])/(lengths[i]-lengths[i-1]||1)));
    return points[i-1].map((v,k)=>v+(points[i][k]-v)*t);
  }
  const stages=instructions.map(({to,text,through,onFoot})=>({
    end:project(...to).along,through:through&&project(...through).along,text,onFoot,arrival:text.startsWith('Arrive at ')
  })).sort((a,b)=>a.end-b.end);
  function next(state){
    const {x,z}=state,near=project(x,z),off=near.offset>10;
    const end=points.at(-1),remaining=total-near.along;
    const stage=stages.find(s=>s.end>near.along+1.3||s.through>near.along)??stages.at(-1);
    // The landing can be inside the arrival radius before the first step.
    // Keep the cue until the visitor actually clears the flight.
    const arrived=remaining<5&&Math.hypot(x-end[0],z-end[1])<arrivalRadius&&!(stage.through>near.along+.05);
    const dismount=stage.onFoot&&state.riding;
    const text=dismount?'Dismount for the steps.':stage.arrival&&remaining>8?'Follow the path to '+title:stage.text;
    const [tx,tz]=off?[near.x,near.z]:at(Math.min(total,near.along+7));
    return {arrived,off,arrow:(state.yaw||0)-Math.atan2(tx-x,tz-z),
      text:arrived?arrival:off?'Return to the marked path.':text,final:stage.arrival,
      distance:off?near.offset:dismount?0:Math.max(0,stage.end-near.along),remaining:remaining+near.offset};
  }
  return {points,next,total,title,ending,minutes};
}

// The pale casing stays visible over both night photography and the paper map.
export function drawWalkingTrail(ctx,points,project,width=3){
  if(!points?.length)return;
  ctx.save();ctx.lineJoin=ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(...project(...points[0]));
  for(let i=1;i<points.length;i++)ctx.lineTo(...project(...points[i]));
  ctx.strokeStyle='#fff9e7';ctx.lineWidth=width*1.95;ctx.stroke();
  ctx.strokeStyle='#127688';ctx.lineWidth=width;ctx.stroke();
  for(const idx of [0,points.length-1]){
    const [x,y]=project(...points[idx]);
    ctx.beginPath();ctx.arc(x,y,width*1.59,0,Math.PI*2);
    ctx.strokeStyle='#fdfae9';ctx.lineWidth=width*.7;ctx.stroke();
    ctx.fillStyle=idx===0?'#127688':'#8d4b2a';ctx.fill();
  }
  ctx.restore();
}

export function createWalkDirections(container,onEnd){
  const panel=document.createElement('section');
  panel.className='walk-directions';panel.hidden=true;
  const arrow=document.createElement('span'),body=document.createElement('div'),title=document.createElement('small');
  const name=document.createElement('span'),meters=document.createElement('span');
  const instruction=document.createElement('span'),distance=document.createElement('span'),end=document.createElement('button');
  // Only the maneuver is live. The exact distance remains readable without
  // interrupting a screen reader on every metre of progress.
  const milestone=document.createElement('span');
  milestone.className='visually-hidden';milestone.setAttribute('aria-live','polite');
  arrow.className='trail-heading';arrow.setAttribute('aria-hidden','true');
  meters.className='trail-meters';title.append(name,meters);
  instruction.setAttribute('role','status');instruction.setAttribute('aria-live','polite');
  body.append(title,instruction,distance,milestone);
  end.type='button';end.textContent='×';end.onclick=onEnd;
  panel.append(arrow,body,end);container.append(panel);
  let timer,minutes=null,lastDistance=Infinity;
  // The walk the card describes: its name, and what its close button is called.
  function describe(trail){
    name.textContent=trail?.title??'Davis to Lulu';minutes=trail?.minutes??null;
    panel.setAttribute('aria-label','Directions: '+name.textContent);
    end.setAttribute('aria-label',trail?.ending??'End marked walk');
  }
  describe(null);
  function hide(){clearTimeout(timer);panel.hidden=true;}
  function show(step){
    if(panel.hidden){clearTimeout(timer);panel.hidden=false;}
    if(instruction.textContent!==step.text){
      instruction.textContent=step.text;lastDistance=step.distance;milestone.textContent='';
    }
    const detail=step.arrived||step.off||step.final||step.distance<3?'':' · '+Math.round(step.distance)+' m';
    if(distance.textContent!==detail)distance.textContent=detail;
    if(!step.arrived&&!step.off&&step.distance<lastDistance){
      const mark=[10,25,50,100].find(n=>lastDistance>n&&step.distance<=n);
      if(mark)milestone.textContent=mark+' metres to '+(step.final?'the destination.':'the next direction.');
      lastDistance=step.distance;
    }
    arrow.style.transform='rotate('+step.arrow+'rad)';arrow.hidden=end.hidden=step.arrived;
    const left=Math.round(step.remaining);
    const eta=Number.isFinite(step.seconds)
      ?step.seconds<60?Math.max(1,Math.round(step.seconds))+' sec':Math.round(step.seconds/60)+' min'
      :minutes?minutes(step.remaining)+' min':'';
    const label=step.arrived?'':' · '+left+' m'+(eta?' · ~'+eta:'');
    if(meters.textContent!==label)meters.textContent=label;
    if(step.arrived){clearTimeout(timer);timer=setTimeout(hide,4200);}
  }
  return {show,hide,describe,dispose(){hide();panel.remove();}};
}
