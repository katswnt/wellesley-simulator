// The grand piano faces +z. The same instrument is rotated to fit the
// photographed positions in the shared rooms of Cazenove and Pomeroy.
export function grandPiano(b,x,z,yaw=0){
  const cos=Math.cos(yaw),sin=Math.sin(yaw),black='#292b2a',lip='#413b35';
  function part(shape,lx,y,lz,w,h,d,color){
    b[shape](x+cos*lx+sin*lz,y,z-sin*lx+cos*lz,w,h,d,color,yaw);
  }
  part('round',0,.88,-.36,1.27,.39,1.42,black);
  part('box',0,.89,.14,1.36,.39,.85,black);
  part('box',0,.76,.69,1.36,.16,.29,lip);
  for(let i=0;i<35;i++){
    const keyX=(i-17)*.036;
    part('box',keyX,.862,.70,.034,.033,.23,'#e9e6db');
    if(![2,6].includes(i%7))part('box',keyX+.015,.896,.65,.018,.045,.126,black);
  }
  for(const [dx,dz] of [[-.52,.43],[.52,.43],[0,-.77]])part('box',dx,.34,dz,.11,.68,.13,black);
  part('box',0,.47,1.17,.82,.08,.37,black);
  part('box',0,.22,1.17,.58,.44,.24,lip);
  const points=[[-.7,-1.35],[.7,-1.35],[.7,1.35],[-.7,1.35]].map(([lx,lz])=>[x+cos*lx+sin*lz,z-sin*lx+cos*lz]);
  return [Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
}
