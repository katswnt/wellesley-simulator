// West Lodge's north cross gable on Central Street (footprint 295, edge 3) and
// the three-sided ground-floor bay window under it, from the archive photograph
// and the Central Street views. Drawing and the walking outline share these
// stations; kept local so the Canvas bundle need not import map data.
const a=[-626.7,-280.5],b=[-615.4,-283.2];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
// at is the gable's centre along the wall; the bay's front is depth out from it.
export const westLodgeBay={at:length*.38,gableWidth:3.17,gableDepth:.36,half:.80,outer:1.16,depth:.70};
// d is measured outward, toward Central Street.
export const westLodgePoint=(t,d)=>[a[0]+t*ux+d*uz,a[1]+t*uz-d*ux];
const {at,gableWidth,gableDepth,half,outer,depth}=westLodgeBay;
// The cross gable's stone front and the bay in front of it, added to the mapped wall.
export const westLodgeBayBlock={name:'West Lodge north bay',poly:[
  [at-gableWidth/2,-.3],[at+gableWidth/2,-.3],[at+gableWidth/2,gableDepth],[at+outer,gableDepth],
  [at+half,depth],[at-half,depth],[at-outer,gableDepth],[at-gableWidth/2,gableDepth]].map(([t,d])=>westLodgePoint(t,d))};
