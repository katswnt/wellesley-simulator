import {createFoundersWestStair} from './founders-west-stair.js';

export function addFoundersWestStair(walks,trim,surface,ground){
  const {slab,rail}=createFoundersWestStair(ground);
  const palettes=['#aaaead','#a7aaa9','#b1b2af','#adaeac'];
  let end;
  for(const [i,[a,d,c,b]] of slab.entries()){
    walks.quad(a,d,c,b,palettes[i%palettes.length]);
    surface.quad(a,d,c,b);
    if(end&&Math.abs(end[0][1]-a[1])>.008)trim.quad(end[0],end[1],d,a,'#9d9890');
    for(const [u,v,w,t] of [[a,b,d,c],[c,d,b,a]]){
      const base=([x,y,z])=>[x,Math.min(y-.14,ground(x,z)-.12),z];
      const verge=([x,y,z],[kx,,kz])=>{
        const scale=.20/Math.hypot(x-kx,z-kz),qx=x+(x-kx)*scale,qz=z+(z-kz)*scale;
        return [qx,ground(qx,qz)+.03,qz];
      };
      const top=([x,y,z])=>[x,y-.04,z];
      trim.quad(u,v,base(v),base(u),'#817e76');
      trim.quad(top(u),top(v),verge(v,t),verge(u,w),'#625646');
    }
    end=[b,c];
  }
  for(const {x,z,cap,deck} of rail){
    const base=Math.min(deck,ground(x,z))-.08,r=.023;
    for(const [a,b,c,d] of [[-r,-r,r,-r],[r,-r,r,r],[r,r,-r,r],[-r,r,-r,-r]]){
      trim.quad([x+a,base,z+b],[x+c,base,z+d],[x+c,cap,z+d],[x+a,cap,z+b],'#33342f');
    }
  }
  for(let i=1;i<rail.length;i++){
    const a=rail[i-1],b=rail[i],len=Math.hypot(b.x-a.x,b.z-a.z);
    const nx=(b.z-a.z)/len*.022,nz=(a.x-b.x)/len*.022;
    const pt=(p,side,dy)=>[p.x+side*nx,p.cap+dy,p.z+side*nz];
    trim.quad(pt(a,-1,0),pt(b,-1,0),pt(b,1,0),pt(a,1,0),'#45463f');
    for(const side of [-1,1])trim.quad(pt(a,side,0),pt(b,side,0),
      pt(b,side,-.038),pt(a,side,-.038),'#363831');
  }
}
