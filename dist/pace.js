// How fast the explorer goes. Walk is the pace the campus has always had; Shift (or the run key)
// goes one pace faster than the one chosen while it is held, up to Sprint. On the bicycle the pace
// sets the top speed, and in the water Run and Sprint swim the faster stroke. Speeds are metres a second.
// From Jog up each pace on foot is at least 1.4 times the one below, so every step up is felt.
export const paces=Object.freeze([
  {id:'stroll',name:'Stroll',foot:1.6,bike:4.2},
  {id:'walk',name:'Walk',foot:3.8,bike:7},
  {id:'jog',name:'Jog',foot:6.5,bike:10},
  {id:'run',name:'Run',foot:10,bike:13},
  {id:'sprint',name:'Sprint',foot:14,bike:16}
].map(Object.freeze));
export const defaultPace=1;
const runPace=3;
const storageKey='wellesley.pace';

const valid=index=>Number.isInteger(index)&&index>=0&&index<paces.length;
export const paceIndex=id=>paces.findIndex(p=>p.id===id);

// The pace in effect: the chosen one, or the next faster while Shift is held.
export const heldPace=(pace,running=false)=>running?Math.min(pace+1,paces.length-1):pace;
export function footSpeed(pace,running=false){return paces[heldPace(pace,running)].foot;}
export function bikeTop(pace,running=false){return paces[heldPace(pace,running)].bike;}
// There are only two strokes, so in the water Shift's one pace faster is always the fast stroke.
export function fastStroke(pace,running=false){return running||pace>=runPace;}
// A tap on the touch pace key goes one pace faster, and from Sprint back to Stroll.
export const nextPace=pace=>(pace+1)%paces.length;

export function loadPace(){
  try{const saved=paceIndex(localStorage.getItem(storageKey));return valid(saved)?saved:defaultPace;}
  catch{return defaultPace;}
}
export function savePace(pace){
  if(!valid(pace))return false;
  try{localStorage.setItem(storageKey,paces[pace].id);return true;}catch{return false;}
}
// The number keys 1 to 5 choose a pace, unless the visitor has given that key to another action.
export function paceForKey(code,bindings={}){
  const m=/^Digit([1-9])$/.exec(code);
  if(!m||Object.values(bindings).includes(code))return null;
  const pace=Number(m[1])-1;
  return valid(pace)?pace:null;
}
