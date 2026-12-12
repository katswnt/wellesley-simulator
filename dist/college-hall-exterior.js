// Openings, cornice courses and dormer groups follow the oblique view
// from the lawn. The west kitchen and the lake elevation are less certain.
import {pavilions,turrets,porchPosts} from './college-hall-site.js';
const stone='#e2c59d',shade='#9b7653',brick='#a65039',light='#efd8b5',dark='#63382c',
  slate='#53606a',metal='#394c50',glass='#36444d',sash='#987e62';

export function buildHallExterior(k){
  const {box,post,rod,ball,batch,face,horizontal}=k;
  function pane(f,u,y,w,h,large=false){
    const r=w/2,rise=r*(large?1.34:.78),spring=y+h-rise,depth=.049;
    f.panel(u,y,w,spring-y,glass,depth);
    f.panel(u,y,w,(spring-y)*.38,'#455b65',depth+.005);
    f.panel(u,spring-.17,w,.17,'#202f39',depth+.007);
    f.arch(u,spring,r,rise,0,depth,glass,'fill',0,6);
    f.arch(u,spring,r,rise,.13,.088,stone,'ring',0,6);
    f.arch(u,spring,r+.13,rise+.13,.06,.085,dark,'ring',0,6);
    f.trim(u,y-.04,w+.42,.12,.25,light,.079);
    f.panel(u,y,.044,spring-y+.02,sash,.069);
    for(const s of [-1,1]){
      f.panel(u+s*(r+.06),y,.11,spring-y,stone,.055);
      f.trim(u+s*(r+.05),spring,w*.23,.115,.19,light,.073);
    }
    const count=large?6:2;
    for(let i=1;i<=count;i++)f.panel(u,y+(spring-y)*i/count-.014,w,.036,sash,.07);
    if(large)for(let i=-1;i<2;i++)f.panel(u+r*i*.53,y,.028,spring-y,shade,.072);
  }

  function dormer(f,u,y,w,projection=0){
    const z=.38+projection,top=y+2.42;
    f.trim(u,y+.88,w,.01+2,.91,dark,z-.44);
    f.panel(u,y,w-.21,1.94,glass,z+.01);
    f.panel(u,y,.068,1.94,stone,z+.03);
    f.panel(u,y+.9,w-.13,.06,stone,z+.03);
    for(const s of [-1,1])f.trim(u+s*(w/2-.07),y+.91,.14,1.98,.2,light,z+.02);
    const front=f.point(u,top+.47,z+.12),back=f.point(u,top+.47,z-.95);
    const left=f.point(u-w*.62,y+1.8,z+.12),right=f.point(u+w*.62,y+1.8,z+.12);
    batch().tri(left,right,front,stone);
    for(const s of [-1,1]){
      const a=s<0?left:right,b=f.point(u+s*w*.62,y+1.8,z-.95);
      batch().quad(a,b,back,front,metal);
      rod(a,front,.09,slate);
    }
    const p=f.point(u,y+2.17,z+.14);
    ball(...p,.17,.17,.17,shade);
    f.trim(u,y-.03,w+.17,.14,.26,stone,z);
  }

  function roof(b){
    const {x,z,w,d,top,roof:r,name}=b,center=name==='center';
    const ring=(h,m)=>[[x-w/2-m,h,z-d/2-m],[x+w/2+m,h,z-d/2-m],[x+w/2+m,h,z+d/2+m],[x-w/2-m,h,z+d/2+m]];
    const rings=[ring(top-.18,.58),ring(top+.13,.54),ring(top+.61,.28),ring(top+r-.3,-.53),ring(top+r,-.54),ring(top+r+.15,-.37),ring(top+r+1.32,-1.76)];
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<4;j++){
      const a=rings[i],b=rings[i+1],p=(j+1)%4,span=j%2?d:w;
      batch(i===2||i===5?'slate':'stone').quad(a[j],a[p],b[p],b[j],[shade,metal,slate,metal,stone,slate][i],
        [[0,0],[span/3,0],[span/3,1.3],[0,1.3]]);
    }
    const y=top+r+1.32;
    if(!center)horizontal(x,y,z,w-3.52,d-3.52,metal);
    else{
      // Leave the skylight open through the roof above the inner court.
      for(const s of [-1,1]){
        horizontal(s*7.36,y,0,2.76,d-3.52,metal);
        horizontal(0,y,s*9.23,12,10.02,metal);
      }
    }
    if(['east end','center','cross wing'].includes(name)){
      for(const sx of [-1,1])for(const sz of [-1,1]){
        const a=x+sx*(w/2-1.88),b=z+sz*(d/2-1.88);
        post(a,y+.36,b,.048,.88,metal);ball(a,y+.82,b,.113,.113,.113,metal);
      }
    }
  }

  for(const b of pavilions){
    const {x,z,w,d,name,top}=b,center=name==='center',wing=name==='cross wing',
      bay=name.endsWith('oriel'),kitchen=name==='west service';
    for(const [nx,nz] of [[0,-1],[0,1],[-1,0],[1,0]]){
      const f=face(x+nx*w/2,z+nz*d/2,nx,nz),len=nz?w:d,front=center&&nz===-1;
      if(nx&&(name==='range'||name==='end'||name==='east end'&&nx===-1))continue;
      const sections=front?[[-(len/2+2.1)/2,len/2-2.1],[(len/2+2.1)/2,len/2-2.1]]:[[0,len]];
      for(const [u,span] of sections){
        f.panel(u,-.53,span,top+.53,brick,0,'brick',3.3);
        f.trim(u,.02,span,.68,.23,shade);
        f.trim(u,.41,span,.14,.32,stone);
      }
      if(front)f.panel(0,4.04,4.2,top-4.04,brick,0,'brick',3.3);
      for(const y of kitchen?[3.9]:[4.3,8.28,12.22]){
        f.trim(0,y,len,.137,.22,stone);
        f.panel(0,y-.31,len,.046,shade,.029);
      }
      f.trim(0,top-.25,len+.38,.18,.45,dark);
      f.trim(0,top-.11,len+.62,.13,.56,stone);
      f.panel(0,top-.71,len,.4,'#764333',.03);
      const n=Math.floor(len/.79);
      for(let i=0;i<n;i++)f.trim(((i+.5)/n-.5)*len,top-.44,.22,.37,.32,shade,.12);
      for(const s of [-1,1]){
        const a=s*(len*.5-.28);
        f.panel(a,.5,.45,top-1.2,'#893e2d',.038);
        for(let h=.8;h<top-.71;h+=.58)f.panel(a,h,.5,.12,'#c08a65',.042);
      }
      const count=nx?Math.round(len/3.04):b.bays,step=len/count;
      for(let i=0;i<count;i++){
        const u=(i-(count-1)/2)*step;
        // Omit the blank areas against the adjoining ranges and bays.
        if(nx&&name!=='east end'&&!kitchen&&!bay&&Math.abs(u)<8)continue;
        if(nx&&kitchen&&nx>0&&Math.abs(z+u)<8)continue;
        if(wing&&nz&&Math.abs(u)<4.15)continue;
        if(bay&&nx)continue;
        const paired=bay||wing;
        if((!front||Math.abs(u)>2.1)&&!(name==='east end'&&nx===1&&Math.abs(u)<2)){
          if(paired){
            for(const s of [-1,1])pane(f,u+s*.53,.97,.8,2.53);
          }else pane(f,u,.97,1.24,2.6);
        }
        if(paired){
          for(const s of [-1,1])pane(f,u+s*.53,5.15,.84,6.31,true);
        }else{
          pane(f,u,4.96,1.24,kitchen?1.97:2.6);
          if(!kitchen)pane(f,u,8.84,1.23,2.61);
        }
        if(!kitchen&&(!bay||nz)&&i%2===(count%2?0:1))dormer(f,u,top+.61,1.52);
      }
    }
    roof(b);
    if(kitchen)for(const a of [-18,-5]){
      box(x,10,a,1.1,5.3,1.55,'#8a4937');box(x,12.75,a,1.32,.43,1.74,stone);
    }
  }
  // Projecting stone entrance on the short east elevation.
  const end=face(72.39,0,1,0);
  end.panel(0,.28,2.09,2.37,'#693d2b',.12);
  end.arch(0,2.65,1.045,.817,.162,.13,stone);
  end.arch(0,2.65,1.045,.817,0,.11,glass,'fill');
  end.trim(0,1.48,.098,2.4,.1,shade,.18);
  for(const s of [-1,1]){
    end.panel(s*.52,1.3,.78,1.18,glass,.134);
    post(73.62,1.76,s*1.64,.148,3.23,stone);
    post(73.62,.43,s*1.64,.24,.22,light);
    post(73.62,3.51,s*1.64,.26,.27,light);
  }
  box(73.16,.155,0,1.81,.31,4.04,shade);
  box(73.16,3.71,0,1.91,.27,4.12,light);
  box(73.16,3.92,0,2.07,.16,4.28,slate);
  // Raised shoulders around the center dormers seen from the green.
  for(const s of [-1,1]){
    const tower={name:'shoulder',x:s*8.31,z:-13.59,w:4.9,d:5.82,top:15.36,roof:4.56};
    for(const [nx,nz] of [[0,-1],[s,0]]){
      const w=nx?tower.d:tower.w;
      const f=face(tower.x+nx*tower.w/2,tower.z+nz*tower.d/2,nx,nz);
      f.panel(0,12.18,w,3.18,brick,0,'brick',3.3);
      f.trim(0,12.31,w+.12,.168,.25,stone);
      f.trim(0,15.24,w+.39,.18,.37,stone);
      for(const x of [-.76,.76])pane(f,x,12.77,.81,1.61);
      dormer(f,0,15.93,1.82);
    }
    roof(tower);
  }
  // A sequence of polygonal collars makes the change from bay window to
  // slate turret. The taller lake spires and short lanterns differ in profile.
  for(const t of turrets){
    const {x,z,r,spire}=t,N=8;
    const point=(i,y,a)=>[x+Math.sin((i+.5)*2*Math.PI/N)*a,y,z+Math.cos((i+.5)*2*Math.PI/N)*a];
    function tier(y,a,h,b,color){
      for(let i=0;i<N;i++)batch().quad(point(i,y,a),point(i+1,y,a),point(i+1,h,b),point(i,h,b),color);
    }
    tier(-.55,r,14,r,'#994e39');
    for(const y of [.5,4.22,8.17,12.09,13.88]){
      tier(y-.17,r+.09,y,r+.09,stone);tier(y,r+.13,y+.12,r,shade);
    }
    for(let i=0;i<N;i++){
      const nx=Math.sin(i*2*Math.PI/N),nz=Math.cos(i*2*Math.PI/N),k=r*Math.cos(Math.PI/N);
      const f=face(x+nx*k,z+nz*k,nx,nz);
      for(let j=0;j<3;j++)pane(f,0,1.02+j*3.93,.82,2.26);
    }
    if(spire){
      tier(14,r+.15,17,r*.86,slate);tier(17,r*.86,20,r*.77,brick);
      tier(20,r*.84,20.4,r*.86,stone);tier(20.4,r*.86,22.7,r*.78,metal);
      for(let i=0;i<N;i++)rod(point(i,20.3,r*.85),point(i,22.72,r*.8),.12,stone);
      tier(22.7,r*.91,23.05,r*.92,shade);tier(23.05,r*.92,34.7,.075,slate);
      for(let i=0;i<N;i++)rod(point(i,23,r*.91),point(i,34.7,.075),.044,metal);
      post(x,35.38,z,.08,1.74,metal);box(x,35.68,z,1.17,.155,.157,metal);
    }else{
      tier(14,r+.33,14.25,r+.25,stone);tier(14.25,r+.23,15.92,r*.99,slate);
      tier(15.92,r*.99,18.43,r*.52,slate);tier(18.43,r*.62,18.67,r*.61,shade);
      tier(18.67,r*.61,20.7,.12,metal);post(x,20.94,z,.048,.78,metal);
    }
  }

  // A real opening through the carriage porch to the palm court.
  const portal=face(0,-22,0,-1);
  for(const x of porchPosts){
    box(x,1.54,-22,.52,3.08,.52,shade);
    box(x,.22,-22,.78,.44,.74,stone);
    box(x,2.91,-22,.74,.28,.71,light);
    box(x,3.52,-22,.52,1,.52,stone);
  }
  for(let i=0;i<3;i++){
    const x=(porchPosts[i]+porchPosts[i+1])*.5,r=(porchPosts[i+1]-porchPosts[i])*.5-.26;
    portal.arch(x,2.98,r,.91,0,.26,stone,'wall',4.25);
    portal.arch(x,2.98,r,.91,.24,.31,light);
    portal.arch(x,2.98,r,.91,.52,.26,shade,'soffit');
    portal.arch(x,2.98,r,.91,0,-.26,shade,'wall',4.25);
  }
  for(const s of [-1,1]){
    const cheek=face(6*s,-19,s,0);
    cheek.arch(0,2.96,2.74,.98,0,.26,stone,'wall',4.25);
    cheek.arch(0,2.96,2.74,.98,.25,.31,light);
    cheek.arch(0,2.96,2.74,.98,.52,.26,shade,'soffit');
    box(s*6,1.77,-16.24,.55,3.6,.48,stone);
  }
  box(0,4.18,-19,12.89,.36,6.46,shade);
  box(0,4.41,-19,13.21,.16,6.68,light);
  box(0,4.54,-19,13.42,.13,6.84,metal);
  for(const s of [-1,1]){
    box(s*2.02,1.99,-16,.25,4.1,.47,dark);
    box(s*1.98,1.78,-15.1,.16,3.54,1.91,'#654130');
    for(const h of [.42,1.76,3.11])box(s*1.878,h,-15.1,.082,.12,1.9,shade);
    ball(s*1.83,1.06,-14.51,.083,.083,.083,'#d6a457');
  }
  box(0,3.92,-16,4.38,.32,.48,dark);
  box(0,3.59,-16,3.84,.36,.06,glass);
  for(let i=-5;i<=5;i++)box(i*.34,3.61,-16.055,.035,.37,.08,shade);
  box(0,3.4,-16,3.82,.08,.1,dark);
}
