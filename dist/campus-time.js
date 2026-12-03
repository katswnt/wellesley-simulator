// The sun over the Wellesley map origin, for the live clock. The steps are the
// textbook ones: declination, equation of time, hour angle, then altitude and
// azimuth. All angles below are in degrees unless a name says otherwise.
const DEG=Math.PI/180;
const sin=a=>Math.sin(a*DEG),cos=a=>Math.cos(a*DEG);
const site={latitude:42.2932,longitude:-71.3055};
const eastern=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});
const easternClock=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'numeric',hourCycle:'h23'});
// The hour on the clock in Wellesley, with its minutes as a fraction.
function clockHour(date){
  const part=type=>+easternClock.formatToParts(date).find(p=>p.type===type).value;
  return part('hour')%24+part('minute')/60;
}
// The sun's altitude decides the light: night below civil twilight, dusk while it is low.
const CIVIL_TWILIGHT=-6,LOW_SUN=10;

// 1.0 at the first midnight (UTC) of the year, counting days and their fractions.
const dayOfYear=date=>1+(date.getTime()-Date.UTC(date.getUTCFullYear(),0,1))/86400000;
// The axial tilt seen from the Earth's place on its orbit, which is counted from
// the December solstice ten days before the new year and nudged for eccentricity.
function declination(day){
  const orbit=360/365.24*(day+10)+360/Math.PI*.0167*sin(360/365.24*(day-2));
  return -Math.asin(sin(23.44)*cos(orbit))/DEG;
}
// Minutes by which a sundial runs ahead of a clock.
function equationOfTime(day){
  const b=360/365*(day-81);
  return 9.87*sin(2*b)-7.53*cos(b)-1.5*sin(b);
}
// Zero at solar noon and 15 degrees for each hour after it.
function hourAngle(date,day){
  const utcMinutes=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
  return (utcMinutes+equationOfTime(day))/4+site.longitude-180;
}
// Altitude above the horizon and azimuth clockwise from north.
export function sunPosition(date){
  const day=dayOfYear(date),tilt=declination(day),hour=hourAngle(date,day),lat=site.latitude;
  const altitude=Math.asin(sin(lat)*sin(tilt)+cos(lat)*cos(tilt)*cos(hour))/DEG;
  const azimuth=Math.atan2(-cos(tilt)*sin(hour),cos(lat)*sin(tilt)-sin(lat)*cos(tilt)*cos(hour))/DEG;
  return {altitude,azimuth};
}
const dayPhase=altitude=>altitude<CIVIL_TWILIGHT?'night':altitude<LOW_SUN?'dusk':'day';
// Map axes are east, up and south, so north is the negative third component.
export function campusTime(date=new Date()){
  const {altitude,azimuth}=sunPosition(date),flat=cos(altitude);
  return {label:eastern.format(date),hour:clockHour(date),phase:dayPhase(altitude),direction:[flat*sin(azimuth),sin(altitude),-flat*cos(azimuth)]};
}

// What each kind of weather does to the sky, and what it lays on the ground.
export const weatherKinds=Object.freeze({
  rain:{label:'Rain',clouds:1,visibility:2600,snow:0,wet:1},
  snow:{label:'Snow',clouds:.9,visibility:1500,snow:1,wet:0}
});
// A reported observation ("Light Snow", "Rain Showers") names its own kind.
export function weatherKindOf(text='') {
  if(/snow|sleet|ice pellets|flurr/i.test(text))return 'snow';
  if(/rain|drizzle|shower|thunder/i.test(text))return 'rain';
  return null;
}

export function readObservation(data, now=Date.now()){
  const p=data?.properties;
  const age=now-Date.parse(p?.timestamp);
  if(!p||!Number.isFinite(age)||age< -600000||age>3*3600000)return null;
  const coverage={CLR:0,SKC:0,FEW:.2,SCT:.45,BKN:.77,OVC:1,VV:1};
  const clouds=Math.max(0,...(p.cloudLayers??[]).map(layer=>coverage[layer.amount]??0));
  const temp=p.temperature?.unitCode==='wmoUnit:degC'&&Number.isFinite(p.temperature.value)?Math.round(p.temperature.value*9/5+32):null;
  return {label:[p.textDescription?.trim(),temp===null?'':temp+'°F'].filter(Boolean).join(' · '),kind:weatherKindOf(p.textDescription),
    clouds,visibility:p.visibility?.unitCode==='wmoUnit:m'&&Number.isFinite(p.visibility.value)?p.visibility.value:null};
}
// The weather shown is the visitor's choice: clear, rain, snow, or the latest observation near Wellesley.
export function createCampusClock({world,mode,clockLabel,weatherLabel,weatherChoice,active}){
  let choice='clear',pending=false,nextRefresh=0,nextTick=0,observation=null;
  try{
    const saved=localStorage.getItem('wellesley.weather');
    // Before the choice existed, one switch turned the live observation on.
    choice=['clear','rain','snow','live'].includes(saved)?saved:localStorage.getItem('wellesley.liveWeather')==='1'?'live':'clear';
  }catch{}
  weatherChoice.value=choice;
  let enabled=choice==='live';
  function draw(date){
    const local=campusTime(date),live=mode.value==='local',phase=live?local.phase:mode.value;
    clockLabel.textContent=live?local.label:({day:'3:30 PM',dusk:'6:45 PM',night:'10:00 PM'}[phase]||local.label);
    clockLabel.title=live?'Time in Wellesley, Massachusetts':'Simulated time';
    const wx=enabled?observation:weatherKinds[choice]?{...weatherKinds[choice],kind:choice}:null;
    // A fixed time has no hour of its own, so the world uses the one its label shows.
    world()?.setTime(phase,{direction:live&&phase!=='night'?local.direction:null,weather:wx,hour:live?local.hour:undefined});
    weatherLabel.textContent=enabled?(wx?.label|| (pending?'Updating weather…':'Weather unavailable')):wx?.label??'';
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
  weatherChoice.onchange=()=>{
    choice=weatherChoice.value;enabled=choice==='live';
    try{localStorage.setItem('wellesley.weather',choice)}catch{}
    tick(true);
  };
  mode.onchange=()=>tick(true);
  return {tick};
}
