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
// The photograph shows the deck raised on a white skirt, with a railing
// between the column pairs; the treads come down the middle of the west front.
// The deck stands three risers over the ground at the porch's middle.
export const wabanDeckRise=.54;
export const wabanDeckHeight=ground=>ground(233.5,735.9)+wabanDeckRise;
export const wabanStepBase=ground=>ground(231.4,735.9);
export const wabanSteps={x:232.1,tread:.3,count:2,z0:735.15,z1:736.65};
// Rails in plan: [x0,z0,x1,z1], thin strips the walker cannot pass.
const rail=.06;
export const wabanRails=[
  [232.32-rail,733.98+.11,232.32+rail,wabanSteps.z0],
  [232.32-rail,wabanSteps.z1,232.32+rail,737.77-.11],
  [232.32+.11,733.64-rail,235.1,733.64+rail]
];
export const wabanPorchBlocks=[...wabanColumnBlocks,...wabanRails.map(([x0,z0,x1,z1])=>({name:'Waban House porch railing',poly:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]}))];
const clearOfColumns=(x,z)=>wabanColumns.every(([cx,cz])=>Math.hypot(x-cx,z-cz)>wabanColumnRadius+.25);
const clearOfRails=(x,z)=>wabanRails.every(([x0,z0,x1,z1])=>x<x0-.25||x>x1+.25||z<z0-.25||z>z1+.25);
const onDeck=(x,z)=>x>232.1&&x<235.1&&z>733.42&&z<738.33;
export const wabanPorchPassage=(x,z,feet=-Infinity)=>x>232.1&&x<234.95&&z>733.42&&z<738.33&&feet<38.7+wabanDeckRise&&clearOfColumns(x,z)&&clearOfRails(x,z);
// Footing: the deck, then each tread down the west front.
export const wabanPorchHeight=(x,z,ground)=>{
  const deck=wabanDeckHeight(ground);
  if(onDeck(x,z))return deck;
  const {x:front,tread,count,z0,z1}=wabanSteps;
  if(z<z0||z>z1||x>=front||x<front-tread*count)return null;
  const k=Math.floor((front-x)/tread)+1,base=wabanStepBase(ground);
  return base+(deck-base)*(count+1-k)/(count+1);
};
