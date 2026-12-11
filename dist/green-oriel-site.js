// The stone oriel on the Academic Quad end of Green Hall's north wing (footprint 49, edge 29),
// from the owner's photograph of 11 December 2026: under the tall brick gable at the north end
// of that face (surveyed apex 60.5 m about 6 m along), a three-sided limestone bay rises two
// storeys from the ground, with a shield on its parapet, a flat top and a lancet above it,
// between two buttresses with small gabled caps. Drawing (green-hall.js) and collision
// (world.js, walk-map.js) share these stations. The wall is kept as its two corners so the
// Canvas bundle need not import map data; t runs from the north corner, d outward (west-north-west).
const a=[19.5,-35.6],b=[12.6,-22.9];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
export const greenOrielPoint=(t,d)=>[a[0]+t*ux-d*uz,a[1]+t*uz+d*ux];
// Plan: `width` at the wall, `front` across the face, `depth` out from the wall. Heights in metres
// above sea level, set against the wing's two window storeys (sills 50.1 and 53.1 m) and the
// gable's 56.6 m shoulders: the cap sits about 18 brick courses under the shoulders.
export const greenOriel={wall:29,center:5.8,width:3.1,front:1.9,depth:.62,
  lower:{sill:49.75,head:51.85},upper:{sill:52.55,head:54.25},cornice:54.25,cap:55.2,top:55.36,
  lancet:{sill:55.48,head:56.88,width:.55},
  buttress:{offset:1.95,width:.55,depth:.32,top:54.95},corner:{offset:3.0,width:.55,depth:.42,top:55.9},
  gable:{from:2.5,to:8.9}};
const {center,width,front,depth,buttress}=greenOriel;
const outer=buttress.offset+buttress.width/2;
// Where the slanting side of the bay crosses the buttresses' front line.
const side=(width-front)/2*buttress.depth/depth;
export const greenOrielBlock={name:'Green Hall oriel',hall:'Green Hall',poly:[
  [center-outer,-.3],[center-outer,buttress.depth],[center-width/2+side,buttress.depth],
  [center-front/2,depth],[center+front/2,depth],[center+width/2-side,buttress.depth],
  [center+outer,buttress.depth],[center+outer,-.3]].map(([t,d])=>greenOrielPoint(t,d))};
