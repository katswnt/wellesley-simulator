// The LiDAR mesh is packed in decimetres, in local east/elevation/south order.
function unpack(survey){
  const points=[];
  for(let i=0;i<survey.v.length;i+=3)points.push([survey.v[i]/10,survey.v[i+1]/10,survey.v[i+2]/10]);
  return points;
}

// A height field has no walls: where a tall block meets a lower roof the
// laser mesh joins them with a face that is nearly upright. A face steeper
// than any roof here, and taller than a parapet, is that wall.
const wallSlope=Math.cos(60*Math.PI/180),wallRise=2;
export function isWallFace(a,b,c){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2];
  const ny=uz*wx-ux*wz,length=Math.hypot(uy*wz-uz*wy,ny,ux*wy-uy*wx);
  return Math.max(a[1],b[1],c[1])-Math.min(a[1],b[1],c[1])>wallRise&&Math.abs(ny)<length*wallSlope;
}

// With `step` ({wall, color}) each wall face is drawn as one: its upper
// points gain a foot on the lower roof beneath them, the face lies on the
// feet as roof, and an upright wall joins the points to their feet.
export function addSurveyRoof(batch,survey,color,step){
  const points=unpack(survey),t=survey.t,uv=p=>[p[0]/3,p[2]/3];
  const slope=(a,b,c)=>batch.tri(a,b,c,color,[uv(a),uv(b),uv(c)]);
  const stepped=[],below=new Map();
  for(let i=0;i<t.length;i+=3){
    const ids=[t[i],t[i+1],t[i+2]],[a,b,c]=ids.map(id=>points[id]);
    if(!step||!isWallFace(a,b,c)){slope(a,b,c);continue;}
    const rising=[...ids].sort((p,q)=>points[p][1]-points[q][1]),y=rising.map(id=>points[id][1]);
    const up=rising.slice(y[1]-y[0]>y[2]-y[1]?1:2);
    for(const id of up)for(const low of rising)if(!up.includes(low)){
      if(!below.has(id))below.set(id,new Map());
      below.get(id).set(low,Math.hypot(points[id][0]-points[low][0],points[id][2]-points[low][2])||.01);
    }
    stepped.push([ids,up]);
  }
  // One foot for each point, weighted to the nearest lower neighbours, so adjoining faces and walls meet.
  const feet=new Map();
  for(const [id,lower] of below){
    let weight=0,height=0;
    for(const [low,distance] of lower){weight+=1/distance;height+=points[low][1]/distance;}
    feet.set(id,[points[id][0],height/weight,points[id][2]]);
  }
  for(const [ids,up] of stepped){
    const [a,b,c]=ids.map(id=>up.includes(id)?feet.get(id):points[id]);
    if(isWallFace(a,b,c))step.wall.tri(a,b,c,step.color);else slope(a,b,c);
    if(up.length<2)continue;
    const [p,q]=up.map(id=>points[id]),[p0,q0]=up.map(id=>feet.get(id)),length=Math.hypot(q[0]-p[0],q[2]-p[2])/3.5;
    step.wall.quad(p0,q0,q,p,step.color,[[0,0],[length,0],[length,(q[1]-q0[1])/3.5],[0,(p[1]-p0[1])/3.5]]);
  }
}

// Interpolate along the nearest measured outer or courtyard ring.
export function surveyEaves(survey){
  if(!survey)return (x,z,fallback)=>fallback;
  const points=unpack(survey),spans=[];
  for(const edge of survey.edges??[])for(let i=0,j=edge.length-1;i<edge.length;j=i++){
    const a=points[edge[j]],b=points[edge[i]],dx=b[0]-a[0],dz=b[2]-a[2];
    spans.push({a,dx,dz,dy:b[1]-a[1],length:dx*dx+dz*dz});
  }
  return (x,z,fallback)=>{
    let height=fallback,distance=Infinity;
    for(const {a,dx,dz,dy,length} of spans){
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(length||1)));
      const d=(x-a[0]-t*dx)**2+(z-a[2]-t*dz)**2;
      if(d<distance){distance=d;height=a[1]+t*dy;}
    }
    return height;
  };
}

export function addSurveyWalls(wall,trim,survey,base,wallColor,capColor,skip){
  const points=unpack(survey);
  for(const ring of survey.edges??[]){
    let distance=0;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const p=points[ring[j]],q=points[ring[i]],dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz);
      if(len<.025)continue;
      if(skip?.(p,q)){distance+=len;continue;}
      const u=distance/3.5,v=(distance+len)/3.5;
      wall.quad([p[0],base,p[2]],[q[0],base,q[2]],q,p,wallColor,[[u,0],[v,0],[v,(q[1]-base)/3.5],[u,(p[1]-base)/3.5]]);
      const a=[p[0],p[1]-.15,p[2]],b=[q[0],q[1]-.15,q[2]];
      // A drip edge uses a thin overhang on both sides of the measured ring.
      for(const side of [-1,1]){
        const ox=side*dz/len*.055,oz=-side*dx/len*.055;
        trim.quad([a[0]+ox,a[1],a[2]+oz],[b[0]+ox,b[1],b[2]+oz],[q[0]+ox,q[1]+.02,q[2]+oz],[p[0]+ox,p[1]+.02,p[2]+oz],capColor);
      }
      distance+=len;
    }
  }
}
