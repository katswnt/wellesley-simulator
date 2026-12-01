// Solar direction at the Wellesley map origin. Coordinates are east, up, south.
// NOAA fractional-year approximation to declination and equation of time.
const radians=Math.PI/180;
const latitude=42.2932*radians, longitude=-71.3055;
const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});
export function campusTime(date=new Date()){
  const hour=date.getUTCHours()+date.getUTCMinutes()/60;
  const day=(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate())-Date.UTC(date.getUTCFullYear(),0,0))/86400000;
  const gamma=2*Math.PI/365*(day-1+(hour-12)/24);
  const decl=.006918-.399912*Math.cos(gamma)+.070257*Math.sin(gamma)-.006758*Math.cos(2*gamma)+.000907*Math.sin(2*gamma)-.002697*Math.cos(3*gamma)+.00148*Math.sin(3*gamma);
  const equation=229.18*(.000075+.001868*Math.cos(gamma)-.032077*Math.sin(gamma)-.014615*Math.cos(2*gamma)-.040849*Math.sin(2*gamma));
  const angle=(hour*15+longitude+equation/4-180)*radians;
  const east=-Math.cos(decl)*Math.sin(angle);
  const up=Math.sin(latitude)*Math.sin(decl)+Math.cos(latitude)*Math.cos(decl)*Math.cos(angle);
  const south=Math.sin(latitude)*Math.cos(decl)*Math.cos(angle)-Math.cos(latitude)*Math.sin(decl);
  const altitude=Math.asin(up)/radians;
  return {label:clock.format(date),phase:altitude< -6?'night':altitude<9?'dusk':'day',direction:[east,up,south]};
}

export function readObservation(data, now=Date.now()){
  const p=data?.properties;
  const age=now-Date.parse(p?.timestamp);
  if(!p||!Number.isFinite(age)||age< -600000||age>3*3600000)return null;
  const coverage={CLR:0,SKC:0,FEW:.2,SCT:.45,BKN:.77,OVC:1,VV:1};
  const clouds=Math.max(0,...(p.cloudLayers??[]).map(layer=>coverage[layer.amount]??0));
  const temp=p.temperature?.unitCode==='wmoUnit:degC'&&Number.isFinite(p.temperature.value)?Math.round(p.temperature.value*9/5+32):null;
  return {label:[p.textDescription?.trim(),temp===null?'':temp+'°F'].filter(Boolean).join(' · '),
    clouds,visibility:p.visibility?.unitCode==='wmoUnit:m'&&Number.isFinite(p.visibility.value)?p.visibility.value:null};
}
export function createCampusClock({world,mode,clockLabel,weatherLabel,weatherSwitch,active}){
  let enabled=false,pending=false,nextRefresh=0,nextTick=0,observation=null;
  try{enabled=localStorage.getItem('wellesley.liveWeather')==='1'}catch{}
  weatherSwitch.checked=enabled;
  function draw(date){
    const local=campusTime(date),live=mode.value==='local',phase=live?local.phase:mode.value;
    clockLabel.textContent=live?local.label:({day:'3:30 PM',dusk:'6:45 PM',night:'10:00 PM'}[phase]||local.label);
    clockLabel.title=live?'Time in Wellesley, Massachusetts':'Simulated time';
    const wx=enabled?observation:null;
    world()?.setTime(phase,{direction:live&&phase!=='night'?local.direction:null,weather:wx});
    weatherLabel.textContent=enabled?(wx?.label|| (pending?'Updating weather…':'Weather unavailable')):'';
    weatherLabel.title=enabled?'National Weather Service observation at nearby Norwood Memorial Airport':'';
  }
  async function refreshWeather(){
    try{
      const response=await fetch('https://api.weather.gov/stations/KOWD/observations/latest',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)});
      observation=response.ok?readObservation(await response.json()):null;
    }catch{observation=null}
    finally{pending=false}
    if(active())draw(new Date());
  }
  function tick(force=false){
    const now=Date.now();
    if(!active()||(!force&&now<nextTick))return;
    nextTick=now+30000;
    if(enabled&&now>=nextRefresh&&!pending){
      nextRefresh=now+1800000;pending=true;draw(new Date(now));
      return refreshWeather();
    }
    if(active())draw(new Date());
  }
  weatherSwitch.onchange=()=>{
    enabled=weatherSwitch.checked;
    try{localStorage.setItem('wellesley.liveWeather',enabled?'1':'0')}catch{}
    tick(true);
  };
  mode.onchange=()=>tick(true);
  return {tick};
}
