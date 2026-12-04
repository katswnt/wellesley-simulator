// College's 2024 road-front photograph shows a narrow sidewalk and curb
// against the two canopied doors. Only the 27 m photographed span is drawn;
// widths and curb height are approximate, and the mapped entrance is retained.
const origin=[-742.3,-188.9],edge=[46.7,-11.6],len=Math.hypot(...edge);
const u=edge.map(v=>v/len),out=[u[1],-u[0]];
export const distributionFrontPoint=(s,d)=>[origin[0]+u[0]*s+out[0]*d,origin[1]+u[1]*s+out[1]*d];
export const distributionFrontPaving=[[0,.03],[27,.03],[27,2.05],[0,2.05]].map(p=>distributionFrontPoint(...p));
export function addDistributionFront(batch,surface,ground){
  const at=(s,d,dy)=>{const [x,z]=distributionFrontPoint(s,d);return [x,ground(x,z)+dy,z];};
  for(let s=0;s<27;s+=1){const t=Math.min(s+1,27);
    const paving=[at(s,.03,.045),at(t,.03,.045),at(t,2.05,.045),at(s,2.05,.045)];
    batch.quad(...paving,'#777972');surface.quad(...paving);
    batch.quad(at(s,1.91,.058),at(t,1.91,.058),at(t,2.05,.058),at(s,2.05,.058),'#aaa69a');
    batch.quad(at(s,2.05,-.025),at(t,2.05,-.025),at(t,2.05,.058),at(s,2.05,.058),'#88867f');
  }
}
