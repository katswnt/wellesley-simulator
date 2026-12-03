import * as T from './vendor/three.module.min.js';
import {Batch,texture} from './landscape-kit.js';

// Elevations are modeled in metres. The College's admission aerial and the
// Guild of Carillonneurs' front elevation show an open, three-light belfry and
// clustered corner pinnacles on the largely unfenestrated brick shaft.
// https://www.wellesley.edu/admission-aid/apply/first-year-applicants/international-applicants
// https://sites.google.com/wellesley.edu/music-department-ensembles/home/guild-of-carillonneurs
// https://sah-archipedia.org/buildings/MA-01-WL11.3
export function makeTower(){
  const group=new T.Group();group.name='Galen Stone Tower';
  const masonry=new Batch(),carving=new Batch();
  const brick='#986957',brickEdge='#915e4d',brickShade='#785041';
  const stone='#c7bba7',light='#d5cbb9',weathered='#a89e8e',inset='#716b60';
  const joint='#5b554c',glass='#40525a';
  const brickColors=new Set([brick,brickEdge,brickShade]);
  let side=0;
  function turn([x,y,z]){
    if(side===1)return [z,y,-x];
    if(side===2)return [-x,y,-z];
    if(side===3)return [-z,y,x];
    return [x,y,z];
  }
  function quad(a,b,c,d,color){
    const points=[a,b,c,d].map(turn);
    if(!brickColors.has(color)){carving.quad(...points,color);return;}
    const dx=b[0]-a[0],dz=b[2]-a[2];
    const uv=[a,b,c,d].map(([x,y,z])=>[Math.abs(dx)>=Math.abs(dz)?x/3.3:z/3.3,y/3.3]);
    masonry.quad(...points,color,uv);
  }
  function panel(x,y,z,w,h,color){
    quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color);
  }
  function box(x,y,z,w,h,d,color){
    const l=x-w/2,r=x+w/2,f=z+d/2,k=z-d/2,t=y+h;
    quad([l,y,f],[r,y,f],[r,t,f],[l,t,f],color);
    quad([r,y,k],[l,y,k],[l,t,k],[r,t,k],color);
    quad([l,y,k],[l,y,f],[l,t,f],[l,t,k],color);
    quad([r,y,f],[r,y,k],[r,t,k],[r,t,f],color);
    quad([l,t,f],[r,t,f],[r,t,k],[l,t,k],color);
  }
  // Vertical profiles are rings of (height, radius) revolved about one axis.
  function profile(x,z,rings,color,n=8){
    for(let j=1;j<rings.length;j++){
      const [lo,r0]=rings[j-1],[hi,r1]=rings[j];
      for(let k=0;k<n;k++){
        const a=(k+.5)*2*Math.PI/n,b=(k+1.5)*2*Math.PI/n;
        const p=(v,y,r)=>[x+Math.sin(v)*r,y,z+Math.cos(v)*r];
        quad(p(a,lo,r0),p(b,lo,r0),p(b,hi,r1),p(a,hi,r1),color);
      }
    }
  }
  // Both halves are tangent to their jambs at the spring and meet at a point.
  function arch(x,y,width,shoulder,tip,z,segments=7){
    const r=width/2,points=[[x-r,y,z]];
    const edge=(s,t)=>[x+s*r*(1-t*t),shoulder+(tip-shoulder)*t,z];
    for(let i=0;i<=segments;i++)points.push(edge(-1,i/segments));
    for(let i=segments-1;i>=0;i--)points.push(edge(1,i/segments));
    points.push([x+r,y,z]);return points;
  }
  function ribbon(a,b,color){
    for(let i=1;i<a.length;i++)quad(a[i-1],a[i],b[i],b[i-1],color);
  }
  function pointed(x,y,z,w,h,color){
    const spring=y+h-Math.min(h*.45,w*.92);
    panel(x,y,z,w,spring-y,color);
    const steps=6,r=w/2;
    for(let k=0;k<steps;k++){
      const t=k/steps,u=(k+1)/steps,H=y+h-spring;
      quad([x-r*(1-t*t),spring+t*H,z],[x+r*(1-t*t),spring+t*H,z],
        [x+r*(1-u*u),spring+u*H,z],[x-r*(1-u*u),spring+u*H,z],color);
    }
  }
  function trimArch(x,y,z,w,shoulder,tip,thickness,projection,color){
    const outer=arch(x,y,w,shoulder,tip,z),inner=arch(x,y,w-2*thickness,shoulder,tip-thickness*1.42,z+projection);
    ribbon(outer,inner,color);
  }
  function chevronBar(ax,ay,bx,by,z,width,color){
    const len=Math.hypot(bx-ax,by-ay),dx=(by-ay)*width/(2*len),dy=(ax-bx)*width/(2*len);
    quad([ax-dx,ay-dy,z],[bx-dx,by-dy,z],[bx+dx,by+dy,z],[ax+dx,ay+dy,z],color);
  }
  // A front and rear rail hold the open tracery; the four-lobed shapes project
  // against the interior shadow rather than being painted dots on the facade.
  function screen(x,y,z,width,height,count){
    const step=width/count;
    box(x,y,z,width+.14,.12,.28,weathered);
    box(x,y+height-.10,z,width+.19,.13,.32,light);
    for(let i=0;i<=count;i++)box(x-width/2+i*step,y+.10,z,.095,height-.18,.23,stone);
    for(let i=0;i<count;i++){
      const cx=x-width/2+(i+.5)*step,m=y+height*.52,sw=step*.42,sh=height*.36;
      for(const sign of [-1,1]){
        chevronBar(cx,m+sh,cx+sign*sw,m,z+.105,.087,stone);
        chevronBar(cx+sign*sw,m,cx,m-sh,z+.105,.087,stone);
      }
      for(const sign of [-1,1])chevronBar(cx+sign*sw*.4,m+sh*.6,cx+sign*sw*.66,m+sh*.08,z+.121,.052,light);
    }
  }
  function slit(x,y,z,w,h){
    pointed(x,y-.06,z,w+.14,h+.18,brickShade);
    pointed(x,y,z+.012,w,h,'#423e39');
    panel(x,y+.09,z+.024,w*.3,h*.68,'#545854');
    box(x,y-.07,z+.015,w+.12,.085,.12,weathered);
  }
  // A stepped brick buttress has a narrow front face and two splayed cheeks.
  function pier(x,z,y0,y1,w,d,color){
    const vertices=[[-w*.52,-.05],[-w*.52,d*.45],[-w*.32,d],[w*.32,d],[w*.52,d*.45],[w*.52,-.05]];
    for(let i=1;i<vertices.length;i++){
      const [ax,az]=vertices[i-1],[bx,bz]=vertices[i];
      quad([x+ax,y0,z+az],[x+bx,y0,z+bz],[x+bx,y1,z+bz],[x+ax,y1,z+az],color);
    }
  }
  function blindGable(x,y,z,w,h){
    pointed(x,y,z,w,h,inset);pointed(x,y+.06,z+.012,w*.65,h*.77,weathered);
    trimArch(x,y,z+.025,w+.08,y+h-w*.72,y+h+.1,.07,.065,light);
  }
  function belfry(){
    const z=4.40,w=3.74,y=31.95,shoulder=42.72,tip=45.04,r=w/2,wall=4.66;
    panel(0,0,z,wall*2,y,brick);
    panel(0,tip,z,wall*2,49.55-tip,brick);
    for(const s of [-1,1]){
      panel(s*(wall+r)/2,y,z,wall-r,shoulder-y,brick);
      for(let i=0;i<8;i++){
        const t=i/8,u=(i+1)/8;
        const lower=shoulder+(tip-shoulder)*t,upper=shoulder+(tip-shoulder)*u;
        quad([s*r*(1-t*t),lower,z],[s*wall,lower,z],[s*wall,upper,z],[s*r*(1-u*u),upper,z],brick);
      }
    }
    // Deep reveals frame actual voids with bells and daylight visible across
    // the chamber. Moldings step back from the outer hood into the opening.
    const hole=arch(0,y,w,shoulder,tip,z);
    ribbon(hole,arch(0,y,w,shoulder,tip,z-.57),weathered);
    trimArch(0,y,z+.019,w+.72,shoulder,tip+.54,.16,.115,stone);
    trimArch(0,y,z+.132,w+.40,shoulder,tip+.312,.10,.072,light);
    trimArch(0,y,z+.207,w+.20,shoulder,tip+.17,.13,-.19,weathered);
    // Two uninterrupted mullions, with trefoils at the lower transom and
    // two slender upper lights over each one. The bell opening is unglazed.
    const transom=39.14,bottom=y+.11;
    for(const x of [-w/6,w/6]){
      box(x,bottom,z+.006,.15,3.73+transom-bottom,.23,stone);
      box(x,bottom,z+.115,.064,3.72+transom-bottom,.041,light);
    }
    for(const x of [-w/3,0,w/3]){
      const span=w/3,top=42.69+(1-Math.abs(x)/(w/3))*.75;
      trimArch(x,transom-.46,z+.045,span-.02,transom+.19,transom+.92,.092,.065,stone);
      for(const s of [-1,1]){
        const lx=x+s*span*.235;
        trimArch(lx,transom+.22,z+.043,span*.49,top-.78,top-.20,.073,.055,stone);
        trimArch(lx,top-.41,z+.048,span*.48,top-.13,top+.21,.066,.05,light);
      }
      profile(x,z+.09,[[transom+.19,.075],[top-.39,.075],[top-.27,.036]],stone,5);
    }
    for(const s of [-1,1]){
      const line=arch(s*.42,43.17,.84,43.64,44.38,z+.041);
      ribbon(line,arch(s*.42,43.17,.69,43.64,44.25,z+.072),stone);
    }
    box(0,y-.48,z+.28,4.46,.22,.83,weathered);
    box(0,y-.27,z+.29,4.49,.17,.89,light);
    for(let i=-2;i<=2;i++)box(i*.82,y-.69,z+.18,.32,.24,.52,weathered);
    screen(0,y-.13,z+.67,4.12,1.03,4);
    // The crown has dark diaper brick between the slender blind stone lights.
    // Keep this relief within the parapet, above the belfry hood and below
    // the coping. It is repeated on each face without changing the skyline.
    const low=46.80,high=49.36,zp=z+.025;
    for(const [left,right] of [[-4.0,-2.68],[-2.05,-.39],[.39,2.05],[2.68,4.0]]){
      // Clip each diagonal to its panel so the diamonds stop at the piers.
      for(const slope of [-1,1])for(let offset=-8;offset<=8;offset++){
        const intercept=47.93+offset*.43;
        const xa=Math.max(left,Math.min((low-intercept)/slope,(high-intercept)/slope));
        const xb=Math.min(right,Math.max((low-intercept)/slope,(high-intercept)/slope));
        if(xb>xa)chevronBar(xa,intercept+slope*xa,xb,intercept+slope*xb,zp,.065,brickShade);
      }
      const count=3,step=(right-left)/count;
      for(let i=0;i<count;i++){
        const x=left+(i+.5)*step;
        pointed(x,47.10,zp+.013,.17,1.82,inset);
        trimArch(x,47.10,zp+.027,.24,48.67,49.00,.045,.018,weathered);
      }
    }
    box(0,49.40,z,9.32,.18,.30,weathered);
    box(0,49.55,z,9.42,.10,.37,stone);
    slit(0,20.1,z+.01,.27,2.55);
    for(const s of [-1,1])slit(s*.68,28.86,z+.01,.22,1.47);
    // A low stone balustrade and a small window below the bare shaft.
    pointed(0,10.7,z+.02,1.18,2.27,weathered);
    pointed(0,10.88,z+.045,.91,1.87,glass);
    box(0,10.86,z+.06,.075,1.65,.075,stone);
    box(0,11.59,z+.06,.92,.075,.075,stone);
    screen(0,10.42,z+.20,5.46,.58,6);
  }
  function flankingPin(x){
    pier(x,4.34,0,42.1,.60,.59,brickEdge);
    pier(x,4.39,42.1,49.0,.53,.52,brickEdge);
    const z=4.64;
    // Each pin ends in a short spire under a bulb finial.
    profile(x,z,[[44.2,.25],[44.55,.33],[48.8,.31],[49.12,.36],[50.7,.27],[50.86,.33],[52.25,.07],[52.38,.14],[52.52,.12],[52.7,0]],stone,6);
    blindGable(x,48.91,z+.25,.32,1.67);
    for(let i=0;i<4;i++)for(const s of [-1,1]){
      const h=45+i*.8;
      profile(x+s*.23,z+.12,[[h,.045],[h+.12,.095],[h+.25,.018]],weathered,5);
    }
  }
  function corner(){
    const x=4.22,z=4.22;
    profile(x,z,[[0,1.02],[30.85,1.02],[31.40,.95],[38.9,.95],[39.4,.86]],brickEdge);
    // The corner rises as a bundle of stone shafts. The principal one ends in a
    // crocketed spire under a finial, 55.5 m above the ground (the College gives the
    // tower's height as 182 feet); the shorter shafts cluster round its foot.
    const spire=[[51.3,.74],[52.6,.5],[53.9,.27],[54.62,.14]];
    profile(x,z,[[31.05,.97],[31.55,.94],[48.05,.92],[48.44,.97],[50.75,.84],[50.98,.93],[51.3,.9],
      ...spire,[54.74,.25],[54.96,.27],[55.1,.12],[55.3,.19],[55.49,0]],stone);
    // Crockets step up the eight edges of the spire.
    for(let k=0;k<8;k++){
      const a=(k+.5)*Math.PI/4;
      for(let y=51.75;y<54.4;y+=.5){
        const t=(y-51.3)/(54.62-51.3),r=.74+(.14-.74)*t+.04;
        profile(x+Math.sin(a)*r,z+Math.cos(a)*r,[[y,.02],[y+.1,.085],[y+.24,.012]],light,5);
      }
    }
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4,s=Math.sin(a),c=Math.cos(a),px=x+s*.84,pz=z+c*.84;
      const y0=i%2?34.1:31.7;
      const summit=i%2?51.55:52.75;
      profile(px,pz,[[y0,.25],[y0+.51,.29],[48.8,.27],[49.0,.32],[summit-.82,.23],[summit-.29,.15],[summit,.036]],i%3?light:weathered,6);
      // Recessed dark lancets and gabled stone edges on the radial plane.
      const radial=(u,y,d)=>[x+s*d+c*u,y,z+c*d-s*u];
      const face=(yy,h,w,d,color)=>{
        const base=yy+h-w*.82;
        quad(radial(-w/2,yy,d),radial(w/2,yy,d),radial(w/2,base,d),radial(-w/2,base,d),color);
        carving.tri(turn(radial(-w/2,base,d)),turn(radial(w/2,base,d)),turn(radial(0,yy+h,d)),color);
      };
      face(42.2,5.3,.27,1.14,weathered);face(42.41,4.72,.13,1.151,inset);
      face(49.55,summit-50.16,.22,1.114,weathered);
      const spineY=summit-2.10;
      for(const sgn of [-1,1]){
        const u=sgn*.12;const [cx,,cz]=radial(u,0,1.013);
        profile(cx,cz,[[spineY,.058],[spineY+.75,.069],[spineY+1.02,.021]],light,5);
      }
    }
  }
  // A slender pinnacle stands on the parapet at the middle of each face.
  function centrePin(){
    const z=4.52;
    profile(0,z,[[49.6,.31],[49.92,.36],[51.2,.31],[51.38,.38],[53.05,.08],[53.18,.15],[53.32,.13],[53.5,0]],stone,6);
    blindGable(0,50.05,z+.3,.3,1.25);
    for(let y=51.6;y<52.9;y+=.42)for(const s of [-1,1])profile(s*(.33-(y-51.38)*.17),z,[[y,.018],[y+.09,.07],[y+.2,.01]],light,5);
  }
  for(side=0;side<4;side++){
    belfry();
    centrePin();
    for(const s of [-1,1]){
      flankingPin(s*2.38);
      for(const x of [s*3.65,s*4.26]){
        pier(x,4.55,0,32.3,.52,.45,brickEdge);
        pier(x,4.62,32.3,38.6,.43,.40,brickEdge);
        for(const y of [15,21.7,26.6,31.9,35.0])slit(x,y,5.015,.15,.42);
      }
    }
    corner();
  }
  side=0;
  box(0,30.75,0,8.76,.29,8.76,'#514a40');
  box(0,49.47,0,8.83,.18,8.83,'#68655e');
  // Two steel racks and a graduated set of 32 bronze bells. Their mounting
  // arrangement is illustrative. The outside opening remains transparent.
  for(const x of [-1.75,1.75])for(const z of [-1.55,1.55])box(x,31.03,z,.13,10.37,.14,'#55534b');
  for(let row=0;row<4;row++){
    const y=32.73+row*2.37;
    for(const z of [-1.36,1.36]){
      box(0,y+1.15,z,3.77,.11,.12,'#53554e');
      for(let j=0;j<4;j++){
        const x=(j-1.5)*.88,r=.42-.044*row-.014*j;
        box(x,y+.81,z,.073,.34,.073,'#584f40');
        profile(x,z,[[y,r],[y+.08,r],[y+.22,r*.77],[y+.58,r*.55],[y+.73,r*.41],[y+.78,.06]],
          row%2?'#83785f':'#776b53',8);
      }
    }
  }
  const brickMesh=masonry.mesh(group,typeof document==='undefined'?null:texture('brick'));
  brickMesh.name='Brick shaft and buttresses';
  const stoneMesh=carving.mesh(group);stoneMesh.name='Limestone tracery, pinnacles and carillon';
  for(const mesh of group.children)mesh.castShadow=true;
  return group;
}
