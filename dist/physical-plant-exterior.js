import {plantYardParts,plantPartTop,plantEquipmentPad} from './physical-plant-site.js';

export function addPlantYard(bricks,trim,ground){
  trim.quad(...plantEquipmentPad.map(([x,z])=>[x,ground(x,z)+.18,z]),'#a49e8e');
  for(const part of plantYardParts){
    const {poly,kind}=part,top=plantPartTop(part,ground),wall=kind==='unit'?trim:bricks;
    const rim=poly.map(([x,z])=>[x,top,z]);
    for(let i=0;i<4;i++){
      const j=(i+1)%4,a=rim[i],b=rim[j],loA=ground(...poly[i])-.18,loB=ground(...poly[j])-.18;
      const width=Math.hypot(a[0]-b[0],a[2]-b[2])/3.5;
      wall.quad([a[0],loA,a[2]],[b[0],loB,b[2]],b,a,kind==='unit'?'#868b83':'#9a6452',
        [[0,0],[width,0],[width,(top-loB)/3.5],[0,(top-loA)/3.5]]);
    }
    trim.quad(...rim,kind==='screen'?'#858178':'#a6a395');
  }
}

function hood(f,trim,x,width,low,high,reach){
  const l=x-width/2,r=x+width/2,tone='#9a9c96';
  const bottom=s=>f.p(s,low,reach),top=s=>f.p(s,high,.08);
  trim.quad(top(l),top(r),bottom(r),bottom(l),tone);
  for(const s of [l,r])trim.tri(top(s),bottom(s),f.p(s,low,.08),'#686e69');
  for(let n=1;n<4;n++){
    const s=l+n*width/4;
    trim.quad(top(s-.023),top(s+.023),f.p(s+.023,low+.007,reach+.009),f.p(s-.023,low+.007,reach+.009),'#70756f');
  }
}
function glazing(f,l,r,bottom,top,n){
  f.rect(l-.10,r+.10,bottom-.09,top+.09,'#4d4840',.11);
  f.rect(l,r,bottom,top,'#465754',.126);
  for(let i=1;i<n;i++){const x=l+i*(r-l)/n;f.rect(x-.035,x+.035,bottom,top,'#484945',.14);}
  f.rect(l,r,bottom+(top-bottom)*.62,bottom+(top-bottom)*.62+.075,'#504f47',.145);
}
export function plantServiceWall(f,i,ground,eaves,trim){
  if(i!==1&&i!==3&&i!==12)return false;
  const x=f.len/2,q=f.p(x,0),base=ground(q[0],q[2]),roof=eaves(q[0],q[2],base+6);
  if(i===12){
    for(const u of [.18,.5,.82]){
      const s=f.len*u;
      f.rect(s-.30,s+.30,roof-.72,roof-.48,'#504a43',.105);
      f.rect(s-.065,s+.065,base+.65,roof-1.52,'#764f42',.106);
    }
    return true;
  }
  if(i===3){
    // The glazed west bay occupies the first span of the long lower wing.
    const w=Math.min(13,f.len*.45);
    glazing(f,.4,w,base+.38,Math.min(base+5.4,roof-.25),8);
    return false;
  }
  const centers=[2.75,7.6,12.45];
  for(const s of centers){
    glazing(f,s-1.9,s+1.9,base+.55,base+2.85,3);
    hood(f,trim,s,4.02,base+2.60,Math.min(roof-.24,base+5.65),.98);
  }
  const s=18.29,p=f.p(s,0),floor=ground(p[0],p[2]);
  f.rect(s-1.42,s+1.42,floor-.12,floor+2.56,'#453e35',.11);
  for(const offset of [-.65,.65]){
    f.rect(s+offset-.62,s+offset+.62,floor,floor+2.47,'#485247',.128);
    f.rect(s+offset-.20,s+offset+.20,floor+1.42,floor+1.94,'#343d3a',.14);
  }
  hood(f,trim,s,3.04,floor+2.58,floor+3.19,.71);
  glazing(f,s-1.33,s+1.33,floor+3.85,Math.min(roof-.25,floor+5.12),3);
  return true;
}
