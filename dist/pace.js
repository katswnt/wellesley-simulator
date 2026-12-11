// How fast the explorer goes. Walk is the pace the campus has always had; Shift (or the run key)
// still runs at Run's pace, or faster if a faster pace is chosen. On the bicycle the pace sets the
// top speed, and in the water Run and Sprint swim the faster stroke. Speeds are metres a second.
export const paces=Object.freeze([
  {id:'stroll',name:'Stroll',foot:1.5,bike:4.2},
  {id:'walk',name:'Walk',foot:3.8,bike:6.9},
  {id:'jog',name:'Jog',foot:5.5,bike:8.6},
  {id:'run',name:'Run',foot:7.2,bike:10.6},
  {id:'sprint',name:'Sprint',foot:9.5,bike:12}
].map(Object.freeze));
export const defaultPace=1;
const runPace=3;
const storageKey='wellesley.pace';

const valid=index=>Number.isInteger(index)&&index>=0&&index<paces.length;
export const paceIndex=id=>paces.findIndex(p=>p.id===id);

export function footSpeed(pace,running=false){return paces[running?Math.max(pace,runPace):pace].foot;}
export function bikeTop(pace,running=false){return paces[running?Math.max(pace,runPace):pace].bike;}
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
