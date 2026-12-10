// The raised planter along Jewett's west wall in the passage south of the Davis yard: the
// July 2017 panorama from the Davis plaza (42.2936017,-71.3070099, heading 15) shows a
// plain concrete kerb wall about 0.45 m high, a metre out from the brick, holding a mulched
// bed from the gallery link to the plaza. Wall corner, face corner, face corner, wall corner.
// yard-walls.js draws the kerb and its bed; campus-passages.js carries the same bed on
// under Jewett's slab. Both read the line here, so the two beds stay one level.
// No imports: the Canvas walk reaches this through both files.
export const jewettPassagePlanter={poly:[[-115.89,-61.18],[-116.84,-61.5],[-122.48,-44.72],[-121.53,-44.4]],height:.45,thick:.15,mulch:.39};
// Distance along the kerb face from its north corner, distance in from the face, and the face's length.
export const planterFrame=(x,z)=>{
  const [w0,f0,f1]=jewettPassagePlanter.poly,ax=f1[0]-f0[0],az=f1[1]-f0[1],len=Math.hypot(ax,az);
  return [((x-f0[0])*ax+(z-f0[1])*az)/len,((x-f0[0])*(w0[0]-f0[0])+(z-f0[1])*(w0[1]-f0[1]))/Math.hypot(w0[0]-f0[0],w0[1]-f0[1]),len];
};
// The point on the kerb face level with (x,z), held to the face's two ends. The bed's
// level is the survey's there (the passage is not graded), plus the mulch.
export const planterFacePoint=(x,z)=>{
  const [t,,len]=planterFrame(x,z),[,f0,f1]=jewettPassagePlanter.poly,k=Math.min(1,Math.max(0,t/len));
  return [f0[0]+(f1[0]-f0[0])*k,f0[1]+(f1[1]-f0[1])*k];
};
