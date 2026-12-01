// A local character role in the game, independent of online identity.
const key='wellesley.society';
let sessionChoice;
export function isTzeMember(){
  if(sessionChoice!==undefined)return sessionChoice;
  try{return localStorage.getItem(key)==='tze';}catch{return false;}
}
export function setTzeMember(member){
  const active=member===true;
  try{
    if(active)localStorage.setItem(key,'tze');else localStorage.removeItem(key);
    sessionChoice=undefined;
  }catch{sessionChoice=active;}
}
