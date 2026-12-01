// The LiDAR mesh is packed in decimetres, in local east/elevation/south order.
function unpack(survey){
  const points=[];
  for(let i=0;i<survey.v.length;i+=3)points.push([survey.v[i]/10,survey.v[i+1]/10,survey.v[i+2]/10]);
  return points;
}

export function addSurveyRoof(batch,survey,color){
  const points=unpack(survey);
  for(let i=0;i<survey.t.length;i+=3){
    const a=points[survey.t[i]],b=points[survey.t[i+1]],c=points[survey.t[i+2]];
    batch.tri(a,b,c,color,[[a[0]/3,a[2]/3],[b[0]/3,b[2]/3],[c[0]/3,c[2]/3]]);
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

export function addSurveyWalls(wall,trim,survey,base,wallColor,capColor){
  const points=unpack(survey);
  for(const ring of survey.edges??[]){
    let distance=0;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const p=points[ring[j]],q=points[ring[i]],dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz);
      if(len<.025)continue;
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
