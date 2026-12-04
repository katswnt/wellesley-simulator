import * as T from './vendor/three.module.min.js';
import {geo} from './map-data.js';
import {triangles,lowestGround} from './landscape-kit.js';
import {sampleGrid} from './swimming.js';
import {campusRoomKit} from './campus-room-kit.js';

function scaleModel(group,building){
  const xs=building.poly.map(p=>p[0]),zs=building.poly.map(p=>p[1]);
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),bottom=Math.max(...zs);
  const cx=(r+l)/2,cz=(t+bottom)/2;
  const base=lowestGround(building.poly,(x,z)=>sampleGrid(geo.dem,x,z))-.25;
  const survey=building.roofSurvey,pos=[],col=[];
  let height=survey?0:building.height;
  if(survey)for(let i=1;i<survey.v.length;i+=3)height=Math.max(height,survey.v[i]/10-base);
  // A small footprint can be taller than it is wide. Keep the entire roof in
  // sight from the standard standing position while preserving its proportions.
  const size=Math.min(2.55/Math.max(r-l,bottom-t,1),1.08/Math.max(height,.01));
  const point=(x,y,z)=>[(x-cx)*size,.82+(y-base)*size,(z-cz)*size-.42];
  const wall=new T.Color('#bb9876'),top=new T.Color('#657d83');
  function triangle(a,b,c,color){pos.push(...a,...b,...c);for(let i=0;i<3;i++)col.push(color.r,color.g,color.b);}
  function side(a,b){const c=[b[0],.82,b[2]],d=[a[0],.82,a[2]];triangle(a,b,c,wall);triangle(a,c,d,wall);}
  if(survey){
    const points=[];
    for(let i=0;i<survey.v.length;i+=3)points.push(point(survey.v[i]/10,survey.v[i+1]/10,survey.v[i+2]/10));
    for(let i=0;i<survey.t.length;i+=3)triangle(points[survey.t[i]],points[survey.t[i+1]],points[survey.t[i+2]],top);
    for(const ring of survey.edges||[])for(let i=0;i<ring.length;i++)side(points[ring[i]],points[ring[(i+1)%ring.length]]);
  }else{
    const height=base+building.height;
    for(const ring of [building.poly,...(building.holes||[])])for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];side(point(a[0],height,a[1]),point(b[0],height,b[1]));
    }
    for(const face of triangles(building.poly,building.holes))triangle(...face.map(([x,z])=>point(x,height,z)),top);
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.name='Footprint scale model';group.add(mesh);
}
export function buildStructureStudy(group,b,p,room){
  const kit=campusRoomKit(group,b,p);
  kit.shell('#ebe5d8','#afada5');
  b.box(0,.39,-.42,2.54,.78,2.48,'#827462');b.box(0,.795,-.42,2.92,.05,2.88,'#ddcda8');
  kit.solid(0,-.42,2.92,2.88);scaleModel(group,geo.buildings[room.footprint]);
  return kit.finish();
}
