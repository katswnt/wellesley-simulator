// The white boarded lean-to shed in Tau Zeta Epsilon House's north-east inside
// corner (footprint 59), seen in the July 2017 trekker view of that corner: it
// stands against the east block's north wall, beside the recessed door in the
// north block's east end, under a slate lean-to roof about 2.0 m high at the
// front and 2.7 m at the wall. Its front reaches the east block's east face.
// Local x runs from the footprint's first corner toward its second, local z
// across it, as in society-exteriors.js. Kept local so the Canvas bundle need
// not import map data.
const o=[-97.4,342.6],q=[-86.7,338.8];
const length=Math.hypot(q[0]-o[0],q[1]-o[1]),ux=(q[0]-o[0])/length,uz=(q[1]-o[1])/length;
export const tzeShed={x0:11.37,x1:12.86,z0:2.45,z1:4.05,eave:2.0,top:2.7};
export const tzePoint=(x,z)=>[o[0]+ux*x-uz*z,o[1]+uz*x+ux*z];
// The block tucks a few centimetres into both house walls so no seam opens.
const {x0,x1,z0,z1}=tzeShed;
export const tzeShedBlock={name:'Tau Zeta Epsilon House shed',poly:[[x0-.05,z0],[x1,z0],[x1,z1+.05],[x0-.05,z1+.05]].map(p=>tzePoint(...p))};
