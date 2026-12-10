// Cheever House's two porches and wing entry away from the drive (footprint 16), counted
// from Google Earth's 2022 3D mesh; no ground photograph reaches either.
// The east (garden) side, edge 0, has a one-storey enclosed porch across its
// middle bay; the north end of the wing, edge 23, a one-storey porch on four
// posts across its whole width, its openings dark (screened, or in shadow).
// Drawing and collision share these stations; kept local so the Canvas
// bundle need not import map data. t runs along the edge from its first
// corner, d outward.
const frame=(a,b)=>{
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
  return (t,d)=>[a[0]+t*ux+d*uz,a[1]+t*uz-d*ux];
};
const eastPoint=frame([190.8,1045.9],[185.1,1064.0]),northPoint=frame([183.3,1025.0],[195.6,1028.9]);
export const cheeverWingPoint=frame([191.9,1036.0],[188.9,1045.3]);
export const cheeverEastPorch={from:6.2,to:13.0,depth:2.2,posts:[6.45,8.4,10.9,12.75],door:9.65};
export const cheeverNorthPorch={from:.15,to:12.75,depth:2.4,posts:[.4,4.45,8.45,12.5]};
// The wing's east side, edge 26, has a one-storey flat-roofed entry in its
// north corner, against the step out to edge 24, with one window on its face.
// Probed in Earth's mesh (heading 275, tilt 62), it stands about 0.7 m proud
// of the wall, from the corner to 2.2 m along it, its roof at about 3 m.
export const cheeverWingEntry={from:0,to:2.2,depth:.7,window:.9,roof:3.0};
// Each porch is one block that tucks a few centimetres into the wall and
// reaches just past the drawn sides and front.
const block=(name,point,{from,to,depth})=>({name,poly:[point(from-.15,-.05),point(to+.15,-.05),point(to+.15,depth+.1),point(from-.15,depth+.1)]});
export const cheeverRearBlocks=[block('Cheever House garden porch',eastPoint,cheeverEastPorch),block('Cheever House north porch',northPoint,cheeverNorthPorch),
  block('Cheever House wing entry',cheeverWingPoint,cheeverWingEntry)];
