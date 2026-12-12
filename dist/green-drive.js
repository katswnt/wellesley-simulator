// Covered ways use OSM centre lines. Their widths are approximate and their
// vertical clearances are illustrative; no vehicle clearance is represented.
export function createGreenDrive(paths,groundHeight=()=>0,footGround=groundHeight) {
  const routes=paths.filter(p=>p.greenDrive&&p.tunnel==='building_passage').map(p=>{
    const half=p.width/2,foot=p.kind==='footway';
    const stations=p.points.map(([x,z])=>({x,z,base:(foot?footGround:groundHeight)(x,z)}));
    const segments=stations.slice(1).map((b,i)=>{
      const a=stations[i],length=Math.hypot(b.x-a.x,b.z-a.z);
      return {a,b,length,dx:(b.x-a.x)/length,dz:(b.z-a.z)/length};
    });
    // The spring line and crown follow the shallow, pointed masonry profile
    // visible in the ground-level Green Hall passage photograph.
    function clearance(side) {
      const u=Math.min(1,Math.abs(side)/half);
      return foot?2.05+.78*(1-u**.72):2.48+1.08*Math.sqrt(1-u);
    }
    return {half,foot,stations,segments,clearance};
  });
  function fits(x,z,feet,height) {
    if(x<11||x>75||z< -22||z>53)return false;
    for(const r of routes)for(const {a,b,length,dx,dz} of r.segments){
      const along=(x-a.x)*dx+(z-a.z)*dz;
      if(along<-.65||along>length+.65)continue;
      const side=(x-a.x)*dz-(z-a.z)*dx;
      if(Math.abs(side)>r.half-.20)continue;
      const base=a.base+Math.min(1,Math.max(0,along/length))*(b.base-a.base);
      if(feet+height<base+r.clearance(side))return true;
    }
    return false;
  }
  // The chase camera needs space for its lens, not a second person's height above it.
  const canPass=(x,z,feet=-Infinity)=>fits(x,z,feet,1.45);
  const cameraFits=(x,z,y)=>fits(x,z,y,.20);
  return {routes,canPass,cameraFits};
}

// Visible pavement at the junctions, traced from the 2025 MassGIS ortho.
// North is a modest pull-off including the occupied pavement visible in the
// photograph. No stalls are inferred. The centre of Harris Court stays lawn.
export const greenDriveAprons=[
  // The service drive and diagonal footway meet immediately south of the
  // western Green passage. Their separate ribbons leave a triangular grass
  // slit at the shared OSM node; one paved landing joins their mapped edges.
  [[23.4,29.2],[23.6,26.1],[25.2,24.4],[27.7,25.5],
   [28.3,28.2],[30.1,29.2],[29.0,31.0],[25.8,31.1]],
  [[54.2,-39.4],[58.7,-35.5],[62.4,-30.4],[59.7,-29.5],
   [55.9,-27.8],[51.2,-30.5],[48.1,-33.0],[49.8,-35.7],[53.5,-34.1],[55.6,-33.2]],
  [[51.3,47.7],[54.6,50.1],[56.7,53.0],[60.9,55.8],[64.8,57.1],[67.5,57.2],
   [70.7,56.6],[74.9,55.2],[77.1,53.7],[78.2,51.6],[79.0,48.5],[80.3,44.4],
   [84.1,45.2],[83.2,53.2],[83.1,57.9],[85.9,64.5],[83.7,65.0],
   [81.4,62.8],[79.6,61.7],[77.5,61.5],[74.9,62.0],[69.2,63.8],
   [62.2,66.4],[58.7,68.6],[55.6,71.8],[51.7,71.7],[54.9,64.2],[55.9,61.3],[53.8,54.4]]
];
