// The season on campus. Everything here is a pure function of the date in
// Wellesley, so the trees, the ground, the lake, sound and wildlife can all
// ask the same question and get the same answer.
//
// A season has a name (spring, summer, autumn or winter) and a progress
// through the year from 0 on New Year's Day to 1 at its end. The name is for
// anything that only needs to know which season it is. The progress lets
// leaves open, turn and fall over weeks instead of on one morning.
const eastern=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'});
function easternDate(date){
  const parts={};
  for(const {type,value} of eastern.formatToParts(date))if(type!=='literal')parts[type]=+value;
  parts.hour%=24;
  return parts;
}
const clamp=(value,low=0,high=1)=>Math.min(high,Math.max(low,value));
// 0 below the first day, 1 above the second, and a smooth rise between them.
const rise=(from,to,value)=>{const t=clamp((value-from)/(to-from));return t*t*(3-2*t);};
const DAYS=365;
// The day of a common year, 1 on 1 January, for dates written as month and day.
export const dayOf=(month,day)=>[0,31,59,90,120,151,181,212,243,273,304,334][month-1]+day;

export const seasonNames=Object.freeze(['spring','summer','autumn','winter']);
// What the season menu and the season= link parameter may say.
export const seasonChoices=Object.freeze(['today',...seasonNames]);
export function seasonChoice(value){
  const name=String(value??'').trim().toLowerCase();
  return name==='fall'?'autumn':seasonChoices.includes(name)?name:'today';
}

// How far the year has run in Wellesley: 0 as 1 January begins, 1 as 31 December ends.
export function yearProgress(date=new Date()){
  const {year,month,day,hour,minute}=easternDate(date),start=Date.UTC(year,0,1);
  const length=(Date.UTC(year+1,0,1)-start)/86400000;
  return ((Date.UTC(year,month-1,day)-start)/86400000+(hour+minute/60)/24)/length;
}
// The seasons of the calendar a New England gardener keeps: spring from 1 March,
// summer from 1 June, autumn from 1 September and winter from 1 December.
export function seasonOf(date=new Date()){
  const {month}=easternDate(date);
  return month<3||month===12?'winter':month<6?'spring':month<9?'summer':'autumn';
}
// A season chosen from the menu is shown on the day it looks most itself:
// blossom and half-open leaves, high summer, peak colour, and deep winter.
const showcase=Object.freeze({spring:dayOf(4,28),summer:dayOf(7,16),autumn:dayOf(10,16),winter:dayOf(1,24)});
export function seasonLook(choice='today',date=new Date()){
  const name=seasonChoice(choice);
  if(name==='today')return {season:seasonOf(date),progress:yearProgress(date)};
  return {season:name,progress:(showcase[name]-.5)/DAYS};
}

// What a deciduous crown is doing. leaf is how much of it is in leaf, fresh is
// the bright green of new growth, and turn is how far autumn colour has come.
// Leaves open from mid-April to mid-May, colour peaks in mid-October and the
// leaves are down by mid-November. spring and autumn shift one tree by days,
// later when positive, and holds is the share of dead leaves it keeps all winter.
export function foliageAt(progress,{spring=0,autumn=0,holds=0}={}){
  const day=progress*DAYS;
  if(day<dayOf(7,15)){
    // Last year's held leaves are pushed off as the new ones open.
    const open=rise(dayOf(4,14),dayOf(5,12),day-spring);
    return {leaf:Math.max(open,holds*(1-open)),fresh:1-rise(dayOf(5,8),dayOf(6,14),day-spring),turn:holds?1-open:0};
  }
  const turn=rise(dayOf(9,19),dayOf(10,17),day-autumn);
  return {leaf:Math.max(holds,1-rise(dayOf(10,19),dayOf(11,15),day-autumn)),fresh:0,turn};
}
// How fully a tree is in flower, given the first and last day of its bloom.
export function blossomAt(progress,[first,last]){
  const day=progress*DAYS;
  return rise(first-1,first+4,day)*(1-rise(last-5,last+1,day));
}

// Bulbs, flower beds and reeds through the year, each from 0 to 1. Daffodil leaves push up in
// late March, the flowers open in the second week of April and are over early in May, and the
// leaves die back by mid-June. Bed flowers open through May and last into October; the beds
// stand as dry stalks from mid-November until April. Cattails are green from June to
// mid-September and brown otherwise. Typical dates for eastern Massachusetts, chosen by hand.
export function plantingSeason(progress){
  const day=clamp(progress*DAYS,1,DAYS);
  const span=(from,full,fading,gone)=>+(rise(from,full,day)*(1-rise(fading,gone,day))).toFixed(4);
  return {
    daffodilLeaves:span(dayOf(3,18),dayOf(4,2),dayOf(5,28),dayOf(6,14)),
    daffodilBloom:span(dayOf(4,6),dayOf(4,14),dayOf(5,2),dayOf(5,10)),
    bedBloom:span(dayOf(5,6),dayOf(5,30),dayOf(9,18),dayOf(10,14)),
    bedDormant:+(1-span(dayOf(4,1),dayOf(5,6),dayOf(10,16),dayOf(11,12))).toFixed(4),
    reedBrown:+(1-span(dayOf(5,1),dayOf(6,5),dayOf(9,12),dayOf(10,20))).toFixed(4)
  };
}

// The ground through the year, as multipliers on its summer colours, and the
// lake. lawn is mown turf: it greens early and lies dormant and tawny from
// late autumn, never grey. meadow is everything unmown, the wood floor
// included: it bleaches to straw and takes the fallen leaves. Snow is weather,
// not season, so none is painted here. The lake carries ice only in deep winter.
const groundYear=[
  // day, lawn, meadow
  [dayOf(1,1),[1.34,.93,1.55],[1.44,.87,1.62]],
  [dayOf(3,5),[1.31,.94,1.50],[1.42,.88,1.58]],
  [dayOf(4,25),[.98,1.06,.88],[1.08,1.00,.98]],
  [dayOf(5,20),[.95,1.08,.86],[.97,1.07,.88]],
  [dayOf(6,20),[1,1,1],[1,1,1]],
  [dayOf(8,10),[1,1,1],[1,1,1]],
  [dayOf(9,10),[1.02,1.00,1.00],[1.08,.99,.98]],
  [dayOf(10,18),[1.05,.99,1.00],[1.24,.95,.98]],
  [dayOf(11,18),[1.24,.95,1.34],[1.40,.88,1.36]],
  [dayOf(12,31),[1.34,.93,1.55],[1.44,.87,1.62]]
];
const iceSeason=[dayOf(1,5),dayOf(2,27)];
export function groundSeason(progress){
  const day=clamp(progress*DAYS,1,DAYS);
  let next=groundYear.findIndex(key=>key[0]>=day);
  if(next<1)next=1;
  const a=groundYear[next-1],b=groundYear[next],t=rise(a[0],b[0],day);
  const blend=k=>a[k].map((v,i)=>+(v+(b[k][i]-v)*t).toFixed(4));
  return {lawn:blend(1),meadow:blend(2),lakeIced:day>=iceSeason[0]&&day<=iceSeason[1],ice:'#b5d9f1'};
}
