// Two small hand-lettered paper signs fastened to the gallery rail.
const strokes={
  h:[[[.06,1],[.04,0]],[[.06,.42],[.32,.63],[.65,.62],[.79,.49],[.79,.04]]],
  o:[[[.48,.64],[.19,.56],[.08,.28],[.19,.06],[.52,.03],[.77,.17],[.82,.43],[.68,.59],[.48,.64]]],
  m:[[[.04,.65],[.04,.02]],[[.06,.44],[.23,.64],[.39,.60],[.45,.45],[.45,.02]],[[.45,.42],[.64,.64],[.80,.60],[.90,.47],[.89,.02]]],
  e:[[[.09,.33],[.72,.40],[.69,.52],[.51,.64],[.25,.59],[.09,.37],[.11,.15],[.32,.03],[.58,.03],[.75,.12]]],
  t:[[[.39,.90],[.35,.18],[.42,.04],[.64,.04]],[[.09,.60],[.74,.63]]],
  w:[[[.04,.60],[.20,.04],[.45,.42],[.63,.02],[.89,.64]]],
  r:[[[.10,.61],[.08,.03]],[[.11,.43],[.33,.62],[.54,.64],[.69,.54]]],
  L:[[[.13,1],[.10,.04],[.88,.03]]],
  v:[[[.05,.64],[.39,.02],[.76,.63]]],
  '♡':[[[.48,.02],[.06,.39],[.04,.59],[.18,.74],[.35,.73],[.48,.57],[.62,.73],[.80,.73],[.94,.60],[.93,.44],[.48,.02]]]
};

function paintedBanner(k,wall,center,y,text){
  const cw=.13,step=.159,width=text.length*step+.22,height=.34;
  const wave=u=>.22+.009*Math.cos(u*8),sag=u=>-.018*(1-(2*u/width)**2);
  const point=(u,v,ink=false)=>wall.at(center+u,y+v+sag(u),wave(u)+(ink?.033:0));
  for(let j=0;j<18;j++){
    const a=width*(j/18-.5),c=width*((j+1)/18-.5);
    k.face(point(a,-height),point(c,-height),point(c,0),point(a,0),j%5===1?'#e6e0d5':'#f2efe7');
  }
  const start=-(text.length-1)*step/2-cw/2;
  for(let i=0;i<text.length;i++)for(const path of strokes[text[i]]||[]){
    const x=start+i*step,y0=-.26+.010*Math.sin(i*2.27),ys=.21+.011*Math.cos(i);
    for(let j=1;j<path.length;j++){
      const [a,b]=path[j-1],[c,d]=path[j],du=cw*(c-a),dv=ys*(d-b);
      const half=.009/Math.hypot(du,dv),su=-dv*half,sv=du*half;
      k.face(point(x+a*cw+su,y0+b*ys+sv,true),point(x+c*cw+su,y0+d*ys+sv,true),
        point(x+c*cw-su,y0+d*ys-sv,true),point(x+a*cw-su,y0+b*ys-sv,true),text[i]==='♡'?'#9d3746':'#633a40');
    }
  }
}

export function galleryHangings(k,back,front,ledge){
  for(const side of [-1,1]){
    // The folds narrow at the tieback and gather again at the floor.
    for(let i=0;i<8;i++){
      const point=(j,y,w)=>back.at(side*(.65-j*w/8),y,.244+.033*(j%2));
      const col=i%2?'#796050':'#a78a73';
      k.face(point(i,2.20,.55),point(i+1,2.20,.55),point(i+1,.97,.19),point(i,.97,.19),col);
      k.face(point(i,.97,.19),point(i+1,.97,.19),point(i+1,.10,.42),point(i,.10,.42),col);
    }
    back.box(side*.56,.97,.28,.21,.054,.063,'#b49a61');
  }
  paintedBanner(k,front,-2.1,ledge+.61,'home♡');
  paintedBanner(k,front,2.1,ledge+.61,'tower Love');
}

export function curtainedWindows(k,wall,u,width,H){
  const top=H-.45,bottom=.28;
  wall.box(u,top+.028,.36,width+.27,.072,.12,'#6f533b');
  for(const s of [-1,1]){
    // A pale gathered sheer remains visible between the red panels and leaded lights.
    for(let j=0;j<6;j++){
      const curtain=(i,y,w,base,n)=>wall.at(u+s*(width/2-base-i*w/6),y,n+.032*(i%2));
      const panel=(lo,hi,w0,w1,base,n,inks)=>k.face(
        curtain(j,lo,w0,base,n),curtain(j+1,lo,w0,base,n),
        curtain(j+1,hi,w1,base,n),curtain(j,hi,w1,base,n),inks[j%2]);
      panel(bottom,top,.23,.31,.13,.325,['#e3ded2','#f5f0e4']);
      panel(bottom,1.55,.29,.14,-.05,.394,['#792f37','#9e4348']);
      panel(1.55,top,.14,.39,-.05,.394,['#792f37','#9e4348']);
    }
    wall.box(u+s*(width/2-.016),1.54,.43,.155,.056,.058,'#b59766');
  }
}
