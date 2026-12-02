// The College campus-map photograph resolves two curb treads, the landing
// and four porch treads. It does not establish surveyed grades or road limits.
import {porches,porchPoint} from './campus-passages.js';

const porch=porches.find(p=>p.name==='Harambee House portico');
const center=Math.hypot(porch.b[0]-porch.a[0],porch.b[1]-porch.a[1])/2;
const left=center-1.48,right=center+1.48;
const deckLeft=-.10,deckRight=2*center+.10;
export const harambeeDeckRise=1.02;
export const harambeeEntryBands=[
  {front:-5.08,back:-4.72,rise:.15,left,right,tone:'#999384'},
  {front:-4.72,back:-4.36,rise:.30,left,right,tone:'#a6a18e'},
  {front:-4.36,back:-1.76,rise:.30,left,right,tone:'#77776d'},
  {front:-1.76,back:-1.40,rise:.48,left,right,tone:'#c3bbab'},
  {front:-1.40,back:-1.04,rise:.66,left,right,tone:'#c8c0af'},
  {front:-1.04,back:-.68,rise:.84,left,right,tone:'#d0c9b9'},
  {front:-.68,back:-.32,rise:harambeeDeckRise,left,right,tone:'#d5cdbd'},
  {front:-.32,back:1.28,rise:harambeeDeckRise,left:deckLeft,right:deckRight,tone:'#ddd5c4'}
];
export const harambeeBeds=[[-.76,left-.08,-4.84,-.42],[right+.08,7.95,-4.84,-.42]];
export const harambeeRailT=[left+.08,right-.08];
export const harambeeEntryPoint=(t,d)=>porchPoint(porch,t,d);
export const harambeeDeckBase=ground=>ground(...porch.mid);
const local=(x,z)=>{
  if(x< -105||x> -94||z<257||z>271)return null;
  const dx=x-porch.a[0],dz=z-porch.a[1];
  return [dx*porch.ux+dz*porch.uz,-dx*porch.uz+dz*porch.ux];
};
const within=(t,d,left,right,front,back)=>t>=left&&t<=right&&d>=front&&d<back;
function band(t,d){
  return harambeeEntryBands.find(b=>within(t,d,b.left,b.right,b.front,b.back));
}
export function harambeeEntryHeight(x,z,ground){
  const p=local(x,z);if(!p)return null;
  const b=band(...p);
  return b?harambeeDeckBase(ground)+b.rise:null;
}
export function harambeeEntryPaving(x,z){
  const p=local(x,z);if(!p)return false;
  const [t,d]=p;
  return Boolean(band(t,d))||within(t,d,deckLeft-.5,deckRight+.5,-6.32,-5.08);
}
export function harambeeEntryPlanting(x,z){
  const p=local(x,z);return p&&harambeeBeds.some(b=>within(...p,...b));
}
export function harambeeEntryBarrier(x,z,feet=-Infinity,ground){
  const p=local(x,z);if(!p)return false;
  const [t,d]=p;
  const rail=d>=-1.85&&d<=.18&&harambeeRailT.some(r=>Math.abs(t-r)<.20);
  const side=d>=-.30&&d<1.28&&Math.min(Math.abs(t-deckLeft),Math.abs(t-deckRight))<.25;
  const front=d>=-.51&&d<=-.32&&t>=deckLeft-.15&&t<deckRight+.15&&(t<left||t>right);
  if(!rail&&!side&&!front)return false;
  return !ground||feet<harambeeDeckBase(ground)+harambeeDeckRise+(rail?.90:-.08);
}

const panel=(l,r,a,b)=>[[l,a],[r,a],[r,b],[l,b]].map(p=>harambeeEntryPoint(...p));
export const harambeePavingPlan=[
  panel(deckLeft-.5,deckRight+.5,-6.32,-5.08),
  panel(left,right,-5.08,-.32),
  panel(deckLeft,deckRight,-.32,1.28)
];
export const harambeeTreadPlan=harambeeEntryBands.filter((b,i)=>b.rise!==harambeeEntryBands[i-1]?.rise)
  .map(b=>[harambeeEntryPoint(b.left,b.front),harambeeEntryPoint(b.right,b.front)]);
export const harambeeRailPlan=harambeeRailT.map(t=>[harambeeEntryPoint(t,-1.85),harambeeEntryPoint(t,.18)]);
