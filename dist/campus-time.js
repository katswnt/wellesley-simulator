// The sun and the moon over the Wellesley map origin, for the live clock. The
// steps are the textbook ones: declination, equation of time, hour angle, then
// altitude and azimuth. All angles below are in degrees unless a name says otherwise.
import {seasonLook,seasonDay,seasonChoice as chosenSeason} from './season.js';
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

// The moon, from the low-precision series in the Astronomical Almanac: its place
// on the ecliptic to about a third of a degree, turned to the equator and then
// to the horizon, and lowered by its parallax, which is nearly a degree because
// the moon is close. fraction is the lit share of the disc and phase runs from
// 0 at new through 0.5 at full and back to new at 1.
const turns=a=>((a%360)+360)%360;
export function moonPosition(date){
  const days=date.getTime()/86400000-10957.5,t=days/36525;
  const longitude=218.32+481267.881*t+6.29*sin(135+477198.87*t)-1.27*sin(259.3-413335.36*t)+.66*sin(235.7+890534.22*t)
    +.21*sin(269.9+954397.74*t)-.19*sin(357.5+35999.05*t)-.11*sin(186.5+966404.03*t);
  const latitude=5.13*sin(93.3+483202.02*t)+.28*sin(228.2+960400.89*t)-.28*sin(318.3+6003.15*t)-.17*sin(217.6-407332.21*t);
  const parallax=.9508+.0518*cos(135+477198.87*t)+.0095*cos(259.3-413335.36*t)+.0078*cos(235.7+890534.22*t)+.0028*cos(269.9+954397.74*t);
  const tilt=23.439-.013*t;
  const east=cos(latitude)*cos(longitude),north=cos(tilt)*cos(latitude)*sin(longitude)-sin(tilt)*sin(latitude);
  const declination=Math.asin(sin(tilt)*cos(latitude)*sin(longitude)+cos(tilt)*sin(latitude))/DEG;
  const ascension=Math.atan2(north,east)/DEG;
  // Greenwich sidereal time, then the hour angle at the campus.
  const hour=280.46061837+360.98564736629*days+site.longitude-ascension,lat=site.latitude;
  const centre=Math.asin(sin(lat)*sin(declination)+cos(lat)*cos(declination)*cos(hour))/DEG;
  const azimuth=turns(Math.atan2(-cos(declination)*sin(hour),cos(lat)*sin(declination)-sin(lat)*cos(declination)*cos(hour))/DEG);
  const altitude=Math.atan2(sin(centre)-sin(parallax),cos(centre))/DEG;
  const anomaly=357.529+35999.05*t,sun=280.459+36000.77*t+1.915*sin(anomaly)+.02*sin(2*anomaly);
  const elongation=Math.acos(cos(latitude)*cos(longitude-sun))/DEG;
  return {altitude,azimuth,fraction:(1-cos(elongation))/2,phase:turns(longitude-sun)/360};
}
const phaseNames=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'];
// The quarters are moments, so each takes the day and a half around it.
export function moonPhaseName(phase){
  const eighth=phase*8,quarter=Math.round(eighth/2)*2;
  return phaseNames[(Math.abs(eighth-quarter)<.42?quarter:Math.floor(eighth)|1)%8];
}
// A unit vector on the map's axes (east, up, south) towards a place in the sky.
const skyVector=({altitude,azimuth})=>[cos(altitude)*sin(azimuth),sin(altitude),-cos(altitude)*cos(azimuth)];
// The moment today when a Wellesley clock shows the given hour.
export function wellesleyInstant(date,hour){
  const guess=new Date(Math.round((date.getTime()+(hour-clockHour(date))*3600000)/60000)*60000);
  // A clock change between the two moments leaves the guess an hour out.
  const miss=((hour-clockHour(guess)+36)%24)-12;
  return miss?new Date(guess.getTime()+miss*3600000):guess;
}
// What the sky needs at one moment: where the moon is, how much of it is lit,
// and where the sun truly is, below the horizon included, to light it from.
export function nightSky(date=new Date()){
  const moon=moonPosition(date),sun=sunPosition(date);
  const sunDirection=skyVector(sun);
  // sunDirection goes with the moon so that its phase is drawn from the date in every light,
  // a fixed hour included, and never from wherever a preset puts its sun.
  return {moon:{...moon,direction:skyVector(moon),sunDirection,name:moonPhaseName(moon.phase)},sun:{...sun,direction:sunDirection}};
}

const dayPhase=altitude=>altitude<CIVIL_TWILIGHT?'night':altitude<LOW_SUN?'dusk':'day';
// Map axes are east, up and south, so north is the negative third component.
export function campusTime(date=new Date()){
  const {altitude,azimuth}=sunPosition(date),flat=cos(altitude);
  return {label:eastern.format(date),hour:clockHour(date),phase:dayPhase(altitude),direction:[flat*sin(azimuth),sin(altitude),-flat*cos(azimuth)]};
}

// The share of the moon's disc that is lit when it stands in one direction and the sun in
// another: none with the sun behind it, all of it with the sun opposite.
export const moonLitShare=(moonDirection,sunDirection)=>(1-moonDirection.reduce((sum,v,i)=>sum+v*sunDirection[i],0))/2;

// How hard the trees and the grass sway, from 0 (still) upward. A calm day is
// gentle, rain brings gusts, and a reported wind adds to it. Anyone who asks
// their device for less motion gets none.
export function windSway(weather,reducedMotion=false){
  if(reducedMotion)return 0;
  const reported=Number.isFinite(weather?.wind)?Math.min(1.1,weather.wind/32):0;
  return Math.min(1.8,.42+(weather?.kind==='rain'?.55:weather?.kind==='snow'?.12:0)+reported);
}

// What each kind of weather does to the sky, and what it lays on the ground.
export const weatherKinds=Object.freeze({
  rain:{kind:'rain',label:'Rain',clouds:1,visibility:2600,snow:0,wet:1},
  snow:{kind:'snow',label:'Snow',clouds:.9,visibility:1500,snow:1,wet:0},
  'after-snow':{kind:null,ground:'after-snow',label:'After snow',clouds:0,visibility:null,snow:1,wet:0}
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
  // Wind in kilometres an hour, when the station reports one.
  const wind=p.windSpeed?.unitCode==='wmoUnit:km_h-1'&&Number.isFinite(p.windSpeed.value)?p.windSpeed.value:null;
  return {label:[p.textDescription?.trim(),temp===null?'':temp+'°F'].filter(Boolean).join(' · '),kind:weatherKindOf(p.textDescription),
    ground:/freezing (?:rain|drizzle)/i.test(p.textDescription)?'freezing-rain':undefined,
    clouds,wind,visibility:p.visibility?.unitCode==='wmoUnit:m'&&Number.isFinite(p.visibility.value)?p.visibility.value:null};
}
// Snow lies only in a season that can have it: winter, when a season is chosen, and November
// to April when the season follows the date. Snow chosen in winter does not carry into a summer
// chosen after it (owner, 11 December 2026).
const easternMonth=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'numeric'});
export function snowFits(choice,date=new Date()){
  const name=chosenSeason(choice);
  if(name!=='today')return name==='winter';
  const month=Number(easternMonth.format(date));
  return month>=11||month<=4;
}
const snowy=kind=>weatherKinds[kind]?.snow>0;
// The weather shown is the visitor's choice: clear, rain, snow, settled snow, or the latest observation near Wellesley.
// The season is the visitor's choice too: today's, or one of the four by name.
const fixedHour={day:15.5,dusk:18.75,night:22};
// The date on the clock, as the visitor's own language writes it.
const compactDate=new Intl.DateTimeFormat(undefined,{timeZone:'America/New_York',month:'short',day:'numeric'});
const shownDate=new Intl.DateTimeFormat(undefined,{timeZone:'America/New_York',weekday:'short',month:'short',day:'numeric'});
export function createCampusClock({world,mode,clockLabel,dateLabel,weatherLabel,weatherChoice,seasonChoice,initialWeather,sharedSeason=false,active}){
  let choice='clear',pending=false,nextRefresh=0,nextTick=0,observation=null;
  try{
    const saved=localStorage.getItem('wellesley.weather');
    // Before the choice existed, one switch turned the live observation on.
    choice=(saved==='clear'||saved==='live'||Object.hasOwn(weatherKinds,saved))?saved:localStorage.getItem('wellesley.liveWeather')==='1'?'live':'clear';
  }catch{}
  // A shared scene can set a local weather preset for this visit.
  const sharedWeather=initialWeather==='clear'||Object.hasOwn(weatherKinds,initialWeather);
  if(sharedWeather)choice=initialWeather;
  let temporary=sharedWeather||sharedSeason;
  weatherChoice.value=choice;
  let enabled=choice==='live';
  // Snow and settled snow are offered only in a season that can have them; out of season the
  // weather clears. With no season menu (a test) there is nothing to fit.
  function fitWeather(date=new Date()){
    if(!seasonChoice)return;
    const fits=snowFits(seasonChoice.value,date);
    for(const option of weatherChoice.options??[])if(snowy(option.value))option.disabled=!fits;
    if(fits||!snowy(choice))return;
    choice='clear';weatherChoice.value=choice;
    if(!temporary)try{localStorage.setItem('wellesley.weather',choice)}catch{}
  }
  fitWeather();
  // The season by name and how far the year has run, as setTime takes them.
  function season(date=new Date()){
    const look=seasonLook(seasonChoice?.value,date);
    return {season:look.season,yearProgress:look.progress};
  }
  function draw(date){
    fitWeather(date);
    const local=campusTime(date),live=mode.value==='local',phase=live?local.phase:mode.value;
    clockLabel.textContent=live?local.label:({day:'3:30 PM',dusk:'6:45 PM',night:'10:00 PM'}[phase]||local.label);
    clockLabel.title=live?'Time in Wellesley, Massachusetts':'Simulated time';
    if(dateLabel){
      const day=seasonDay(seasonChoice?.value,date);
      dateLabel.title=shownDate.format(day);
      dateLabel.textContent=globalThis.matchMedia?.('(max-width:700px), (max-height:460px)').matches?compactDate.format(day):dateLabel.title;
    }
    const wx=enabled?observation:weatherKinds[choice]??null;
    // A fixed time has no hour of its own, so the world uses the one its label shows,
    // and the moon is where it stands at that hour tonight.
    const sky=nightSky(live?date:wellesleyInstant(date,fixedHour[phase]??fixedHour.day));
    world()?.setTime(phase,{direction:live&&phase!=='night'?local.direction:null,weather:wx,hour:live?local.hour:undefined,
      ...season(date),moon:sky.moon,sun:live?sky.sun:null});
    weatherLabel.textContent=enabled?(wx?.label|| (pending?'Updating weather…':'Weather unavailable')):wx?.label??'Clear';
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
    temporary=false;choice=weatherChoice.value;enabled=choice==='live';
    try{localStorage.setItem('wellesley.weather',choice)}catch{}
    tick(true);
  };
  mode.onchange=()=>tick(true);
  if(seasonChoice)seasonChoice.onchange=()=>tick(true);
  return {tick,season};
}
