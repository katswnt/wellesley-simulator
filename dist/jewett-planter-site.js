// The raised planter along Jewett's west wall in the passage south of the Davis yard: the
// July 2017 panorama from the Davis plaza (42.2936017,-71.3070099, heading 15) shows a
// plain concrete kerb wall about 0.45 m high, a metre out from the brick, holding a mulched
// bed. Wall corner, face corner, face corner, wall corner: the north end stands against the
// loading dock's south end, where the music wing's recess under the slab begins (station
// v -66.94 in Jewett's frame), and the south end at the plaza (v -43.47). The same view
// shows the kerb running on past both round columns under the slab to the dock, with both
// columns standing in the mulch.
// yard-walls.js draws the kerb and the bed in front of the wall line; campus-passages.js
// and jewett-arts.js carry the same bed on back under Jewett's slab. All read the line
// here, so the beds stay one level and meet.
// No imports: the Canvas walk reaches this through those files.
export const jewettPassagePlanter={poly:[[-114.07,-66.65],[-115.01,-66.96],[-122.48,-44.72],[-121.53,-44.4]],height:.45,thick:.15,mulch:.39};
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
// The point on the kerb face line at a given z: where the Davis yard's asphalt meets the
// passage's concrete (dist/service-courts.js), both run up to the face.
export const planterFaceAtZ=z=>{
  const [,f0,f1]=jewettPassagePlanter.poly,k=(z-f0[1])/(f1[1]-f0[1]);
  return [+(f0[0]+(f1[0]-f0[0])*k).toFixed(2),z];
};
// The planter's plan bounds, for a quick rejection.
export const planterBounds=(()=>{
  const xs=jewettPassagePlanter.poly.map(p=>p[0]),zs=jewettPassagePlanter.poly.map(p=>p[1]);
  return [Math.min(...xs)-1,Math.min(...zs)-1,Math.max(...xs)+1,Math.max(...zs)+1];
})();
