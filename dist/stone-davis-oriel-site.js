// The battlemented oriel on Stone-Davis's College Road front stands about
// 1.2 m proud of the wall in the panorama. Drawing and collision share these
// stations along footprint edge 3; kept local so the Canvas bundle need not
// import map data.
const a=[197.8,216.0],b=[184.5,216.7];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
export const stoneDavisOriel={wall:3,from:5.5,to:9.8,depth:1.2,top:50.45};
// d is measured outward, toward College Road.
export const stoneDavisOrielPoint=(t,d)=>[a[0]+t*ux-d*uz,a[1]+t*uz+d*ux];
const {from,to,depth}=stoneDavisOriel;
export const stoneDavisOrielBlock={name:'Stone-Davis Hall oriel',hall:'Stone-Davis Hall',poly:[
  stoneDavisOrielPoint(from,-.3),stoneDavisOrielPoint(to,-.3),stoneDavisOrielPoint(to,depth),stoneDavisOrielPoint(from,depth)]};
