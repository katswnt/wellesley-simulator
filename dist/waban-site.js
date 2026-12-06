// West porch of Waban House, based on the NIOST office photograph and 2025 aerial.
export const wabanPorch=[232.1,733.4,235.1,738.35];
// The south wall extends beyond the old four-corner map outline. Keep this
// single outline shared by map painting, walking and roof-contact collision.
export const wabanFootprint=[[235.1,731.4],[249.1,731.4],[249.1,746.2],[238.94,746.2],[238.32,747.28],[235.72,747.28],[235.1,746.2],[233.1,746.2],[233.1,738.4],[235.1,738.4]];
// The photograph shows round columns in pairs at the porch's two front
// corners; the house wall carries the back of the roof.
export const wabanColumnRadius=.11;
export const wabanColumns=[[232.32,733.64],[232.32,733.98],[232.32,737.77],[232.32,738.11]];
const pairs=[[wabanColumns[0],wabanColumns[1]],[wabanColumns[2],wabanColumns[3]]];
export const wabanColumnBlocks=pairs.map(([a,b])=>{
  const r=wabanColumnRadius,x0=a[0]-r,x1=a[0]+r,z0=Math.min(a[1],b[1])-r,z1=Math.max(a[1],b[1])+r;
  return {name:'Waban House porch columns',poly:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]};
});
const clearOfColumns=(x,z)=>wabanColumns.every(([cx,cz])=>Math.hypot(x-cx,z-cz)>wabanColumnRadius+.25);
export const wabanPorchPassage=(x,z,feet=-Infinity)=>x>232.1&&x<234.95&&z>733.42&&z<738.33&&feet<38.7&&clearOfColumns(x,z);
export const wabanPorchHeight=(x,z,ground)=>wabanPorchPassage(x,z,ground(x,z))?ground(x,z)+.12:null;
