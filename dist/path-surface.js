import {Grid} from './landscape-kit.js';

export {walkLift,roadLift,kerb} from './pavement-dimensions.js';

// The same triangles make the visible pavement and its footing. A ribbon
// across a terrain crease or bridge abutment need not follow the height
// directly below it, nor does a bend have a round end.
export function createPavementSurface(){
  const ground=new Grid(8),decks=new Grid(8);
  function triangle(a,b,c,bridge=false){
    const [x,y,z]=a;
    const ux=b[0]-x,uy=b[1]-y,uz=b[2]-z,vx=c[0]-x,vy=c[1]-y,vz=c[2]-z;
    const det=ux*vz-uz*vx;
    if(Math.abs(det)<1e-8)return;
    const grid=bridge?decks:ground;
    grid.add({x,y,z,ux,uy,uz,vx,vy,vz,inv:1/det},[
      Math.min(x,b[0],c[0]),Math.min(z,b[2],c[2]),
      Math.max(x,b[0],c[0]),Math.max(z,b[2],c[2])
    ]);
  }
  function quad(a,b,c,d,bridge=false){
    triangle(a,b,c,bridge);triangle(a,c,d,bridge);
  }
  function height(grid,x,z){
    let top=null;
    for(const t of grid.at(x,z)){
      const dx=x-t.x,dz=z-t.z;
      const u=(dx*t.vz-dz*t.vx)*t.inv,v=(t.ux*dz-t.uz*dx)*t.inv;
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6){
        const y=t.y+u*t.uy+v*t.vy;
        if(top===null||y>top)top=y;
      }
    }
    return top;
  }
  // A corner test misses a narrow path crossing the middle of a seat. Work in
  // the seat's frame and check the two rectangle and three triangle normals.
  function overlapsFootprint(x,z,angle,halfLength,halfDepth){
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const rx=Math.abs(cos)*halfLength+Math.abs(sin)*halfDepth;
    const rz=Math.abs(sin)*halfLength+Math.abs(cos)*halfDepth;
    const separated=(a,b,c,d,e,f)=>{
      const nx=b-d,nz=c-a;
      const edge=nx*a+nz*b,third=nx*e+nz*f;
      const span=Math.abs(nx)*halfLength+Math.abs(nz)*halfDepth;
      return edge>span&&third>span||edge< -span&&third< -span;
    };
    for(const grid of [ground,decks]){
      const size=grid.size;
      for(let i=Math.floor((x-rx)/size);i<=Math.floor((x+rx)/size);i++)
        for(let j=Math.floor((z-rz)/size);j<=Math.floor((z+rz)/size);j++)
          for(const t of grid.at(i*size,j*size)){
            const dx=t.x-x,dz=t.z-z,a=dx*cos-dz*sin,b=dx*sin+dz*cos;
            const c=a+t.ux*cos-t.uz*sin,e=a+t.vx*cos-t.vz*sin;
            if(Math.min(a,c,e)>halfLength||Math.max(a,c,e)< -halfLength)continue;
            const d=b+t.ux*sin+t.uz*cos,f=b+t.vx*sin+t.vz*cos;
            if(Math.min(b,d,f)>halfDepth||Math.max(b,d,f)< -halfDepth)continue;
            if(!separated(a,b,c,d,e,f)&&!separated(c,d,e,f,a,b)&&!separated(e,f,a,b,c,d))return true;
          }
    }
    return false;
  }
  return {triangle,quad,overlapsFootprint,groundAt:(x,z)=>height(ground,x,z),deckAt:(x,z)=>height(decks,x,z)};
}
