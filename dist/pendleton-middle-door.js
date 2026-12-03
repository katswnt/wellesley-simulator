// Original geometry from the July 2017 Academic Quad walk (panorama
// DXpYl-jmYeRBM5JVbdibsA). The wide leaf, narrow sidelight and transom all
// have diamond glazing. The lattice stops at each panel's actual outline.
function strip(batch,pt,a,b,width,depth,color){
  const dx=b[0]-a[0],dy=b[1]-a[1],k=width/(2*Math.hypot(dx,dy)||1),u=-dy*k,v=dx*k;
  batch.quad(pt(a[0]+u,a[1]+v,depth),pt(b[0]+u,b[1]+v,depth),pt(b[0]-u,b[1]-v,depth),pt(a[0]-u,a[1]-v,depth),color);
}
function lattice(batch,pt,poly,depth){
  for(let i=1;i+1<poly.length;i++)batch.tri(pt(...poly[0],depth),pt(...poly[i],depth),pt(...poly[i+1],depth),'#516961');
  for(const slope of [-.59,.59]){
    const offsets=poly.map(([x,y])=>x-slope*y),spacing=.285;
    for(let line=Math.ceil(Math.min(...offsets)/spacing)*spacing;line<Math.max(...offsets);line+=spacing){
      const crossings=[];
      for(let i=0;i<poly.length;i++){
        const j=(i+1)%poly.length,a=offsets[i],b=offsets[j];
        if((a>line)===(b>line))continue;
        const f=(line-a)/(b-a);
        crossings.push([poly[i][0]+f*(poly[j][0]-poly[i][0]),poly[i][1]+f*(poly[j][1]-poly[i][1])]);
      }
      if(crossings.length===2)strip(batch,pt,...crossings,.028,depth+.008,'#203b37');
    }
  }
}
export function addMiddleLeaf({doors,trim},pt){
  const panel=(l,r,b,t)=>[[l,b],[r,b],[r,t],[l,t]];
  doors.quad(...panel(-1.015,1.015,.01,2.12).map(([x,y])=>pt(x,y,.01)),'#365948',Array.from({length:4},()=>[.5,.03]));
  strip(trim,pt,[.43,0],[.43,2.14],.026,.025,'#233d34');
  for(const [l,r] of [[-.91,.32],[.53,.92]]){
    for(const [lo,hi] of [[.16,.78],[1.00,1.94]])lattice(trim,pt,panel(l,r,lo,hi),.021);
  }
  strip(trim,pt,[-.93,.82],[-.93,.99],.041,.043,'#666d61');
  const top=[];
  for(let i=0;i<=20;i++){
    const u=i/10-1,a=Math.abs(u);top.push([u*.975,2.13+.81*Math.sqrt((1-a)*(1+.18*a))]);
  }
  lattice(trim,pt,top,.024);
}
export function addCornerTracery(trim,pt,depth){
  function oval(x,y,rx,ry,from,to,width){
    let last;
    for(let i=0;i<=24;i++){
      const a=from+(to-from)*i/24,p=[x+rx*Math.cos(a),y+ry*Math.sin(a)];
      if(last)strip(trim,pt,last,p,width,depth+.023,'#c1b7a3');
      last=p;
    }
  }
  for(const sign of [-1,1]){
    const cx=sign*1.19,cy=3.37,rx=.228,ry=.342;
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
      trim.tri(pt(cx,cy,depth),pt(cx+rx*Math.cos(a),cy+ry*Math.sin(a),depth),pt(cx+rx*Math.cos(b),cy+ry*Math.sin(b),depth),'#625e53');
    }
    oval(cx,cy,rx,ry,0,Math.PI*2,.049);
    oval(cx+sign*.022,cy+.153,.114,.151,-Math.PI*.71,Math.PI*.60,.042);
    oval(cx-sign*.022,cy-.155,.114,.151,Math.PI*.28,Math.PI*1.60,.042);
  }
}
export function addPortalLamp(trim,pt,x,y,depth,scale=1){
  const v=(u,h,d)=>pt(x+u*scale,y+h*scale,depth+d*scale),metal='#394c48',glass='#c5bf9e';
  // A bracket projects horizontally before the tapered lantern drops below it.
  trim.quad(v(-.039,.16,0),v(.039,.16,0),v(.039,.16,.43),v(-.039,.16,.43),metal);
  const ring=(w,h)=>[[-w,-w],[w,-w],[w,w],[-w,w]].map(([u,d])=>v(u,h,.42+d));
  const foot=ring(.10,-.45),shoulder=ring(.155,-.08),eave=ring(.177,-.06),cap=v(0,.12,.42);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    trim.quad(foot[i],foot[j],shoulder[j],shoulder[i],glass);
    const blend=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
    trim.quad(foot[i],blend(foot[i],foot[j],.12),blend(shoulder[i],shoulder[j],.12),shoulder[i],metal);
    trim.quad(shoulder[i],shoulder[j],eave[j],eave[i],metal);
    trim.tri(eave[i],eave[j],cap,metal);
  }
}
