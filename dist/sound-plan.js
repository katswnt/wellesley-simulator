// What should be sounding: which beds play and how strongly, and how often each bird, frog and
// owl calls, given the place, the hour, the weather and the season. Nothing here makes a
// sound, so every rule can be tested without a browser.
import {trainTimes} from './train-times.js';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const seasons=['spring','summer','autumn','winter'];

const wellesley=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'});
// The day and time on the clock in Wellesley.
export function campusDate(date){
  const part={};
  for(const {type,value} of wellesley.formatToParts(date))part[type]=value;
  return {weekday:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(part.weekday),month:+part.month,day:+part.day,
    minutes:(+part.hour%24)*60+ +part.minute+(+part.second+date.getMilliseconds()/1000)/60};
}
// The season by the calendar a naturalist keeps: spring is March to May. `early` is its first
// six weeks, which matters in autumn, when the crickets stop with the first hard frosts.
export function seasonOf(date=new Date()){
  const {month,day}=campusDate(date),name=month<3||month===12?'winter':seasons[Math.floor((month-3)/3)];
  const first=name==='winter'?12:{spring:3,summer:6,autumn:9}[name];
  return {name,early:month===first||(month===first%12+1&&day<=15)};
}

// How hard it rains, from 0 (not at all) to 1 (a downpour), from the words of the report.
export function rainStrength(weather){
  if(weather?.kind!=='rain')return 0;
  const words=weather.label??'';
  return /heavy|thunder|downpour/i.test(words)?1:/light|drizzle|sprinkl|mist/i.test(words)?.3:.7;
}

// The clock a fixed light stands for, matching the label the campus clock shows.
const hourOfPhase={day:15.5,dusk:18.75,night:22};
export const birdCalls=['robin','chickadee','cardinal','dove','goose','hawk','owl'];
export const callers=[...birdCalls,'bullfrog'];
export const beds=['rain','water','traffic','peepers','crickets','deep'];
// Calls a minute on a fine day, by season: spring, summer, autumn, winter.
const calls={
  robin:[6,4,.8,.2],chickadee:[3,1.5,1.2,1.8],cardinal:[3.5,2,.6,1],dove:[2,2,.6,.2],
  hawk:[.12,.12,.12,.1],owl:[.5,.3,.6,.8]
};
// How many laps a minute strike the bank where the walker stands at the water's edge, on a calm day.
export const lapsPerMinute=24;
const near=(metres,reach)=>1/(1+(Math.max(0,metres)/reach)**2);

// place is {shore, water, lake, road, woods, loud, over} from sound-places.js; phase is the campus
// light ('day', 'dusk' or 'night'); hour is the clock in Wellesley, when it is known;
// weather is 'rain', 'snow' or nothing; rainfall is rainStrength of that weather; season is one
// of `seasons`. indoors is inside a building, afloat is wading or swimming, and underwater is
// with the head below the surface.
// Fills and returns `out`: `beds`, each bed's strength from 0 to 1; `calls`, each caller's calls
// a minute; `laps`, single laps of the lake a minute; `rain`, how much of the rain is heard, and
// `rainfall`, how hard it falls.
export function soundPlan({place,phase='day',hour,weather=null,rainfall=rainStrength({kind:weather}),season='summer',early=true,indoors=false,afloat=false,underwater=false},out={beds:{},calls:{}}){
  const clock=Number.isFinite(hour)?hour:hourOfPhase[phase]??hourOfPhase.day,index=Math.max(0,seasons.indexOf(season));
  const night=phase==='night',dusk=phase==='dusk',morning=clock<12,evening=dusk&&!morning;
  const rain=weather==='rain',snow=weather==='snow',warm=season==='spring'||season==='summer';
  // Indoors only the weather on the roof and the road outside come through, faintly.
  const outside=indoors?0:1;
  const b=out.beds,c=out.calls;
  // How much of the rain is heard: all of it in the open, and half through a roof, which also
  // takes the brightness out of it, so that less would not be heard at all. The rain is the
  // recorded rain alone, its bed growing with how hard it falls (owner, 11 December 2026).
  out.rainfall=rain?clamp(rainfall,0,1):0;
  out.rain=out.rainfall>0?(indoors?.5:1):0;
  b.rain=out.rain*out.rainfall**.8;
  // Under the surface the lapping gives way to the water's own low rumble. On a dock, a bridge or
  // in the water itself the lake is all round; from the bank it fades over the first 30 metres,
  // half as strong ten metres back and an eighth twenty metres back. It once stopped dead at ten
  // and was silent on the end of a dock (owner, 11 December 2026).
  const onWater=afloat||place.over>0;
  b.water=underwater?0:outside*(onWater?1:clamp(1-(Math.max(0,place.shore)-1)/29,0,1)**2);
  b.deep=underwater?1:0;
  // Single laps over the wash, a minute: most often right at the edge, fewer as the bank recedes.
  out.laps=b.water>0?lapsPerMinute*Math.sqrt(b.water):0;
  const measured=place.loud===null||place.loud===undefined?0:place.loud;
  b.traffic=(indoors?.25:1)*clamp(.75*near(place.road,110)+.45*measured*measured,0,1)*(night?.45:dusk?.9:1)*(snow?.6:1);
  // Peepers sing from the first warm evenings of spring, loudest in the rain.
  b.peepers=outside*(season==='spring'&&!snow&&(night||dusk)?near(place.water,140)*(evening?1:night?.85:.3)*(rain?1:.85):0);
  b.crickets=outside*((season==='summer'||(season==='autumn'&&early))&&!snow&&(night||evening)?(night?1:.6)*(rain?.3:1)*(1-.3*place.woods):0);

  // Songbirds: none at night, most at first light, fewer at midday and in bad weather.
  const dawn=!night&&clock>=4.5&&clock<=7.5;
  const song=night||indoors?0:(dawn?2.5:evening?1.4:clock>=11&&clock<=15?.7:1)*(rain?.25:snow?.4:1)*(.6+.8*place.woods)*(measured>.7?.7:1);
  for(const kind of ['robin','chickadee','cardinal','dove'])c[kind]=calls[kind][index]*song;
  // A robin sings hardest at dawn and again at dusk.
  if(dawn||evening)c.robin*=1.3;
  // Geese keep to the lake and the lawns beside it; elsewhere one passes over now and then.
  c.goose=night||indoors?0:(.05+1.2*near(place.lake,90))*(season==='winter'?.5:1)*(rain||snow?.6:1);
  c.hawk=night||dusk||indoors||rain||snow?0:calls.hawk[index];
  c.owl=night&&!indoors?calls.owl[index]*(.5+place.woods)*(rain?.5:1):0;
  // Bullfrogs call from the water's edge once it is warm.
  c.bullfrog=outside*(warm&&!snow&&(night||evening)?3*near(place.water,45)*(night?.6:1):0);
  // No bird is heard through the water. The beds that remain are muffled by the engine.
  if(underwater)for(const kind of callers)c[kind]=0;
  return out;
}

// The timetable in force on a date in Wellesley: 'weekday', 'saturday' or 'sunday'.
export const serviceOn=weekday=>weekday===0?'sunday':weekday===6?'saturday':'weekday';
// Trains calling at Wellesley Square between two moments, oldest first, as
// {minutes, inbound}. minutes is counted from the midnight that began `to`'s day.
export function trainsBetween(from,to,times=trainTimes){
  const end=campusDate(to),span=(to-from)/60000,start=end.minutes-span,found=[];
  if(!(span>0))return found;
  // Today's trains, and yesterday's that run past midnight.
  for(const [daysBack,weekday] of [[1,(end.weekday+6)%7],[0,end.weekday]]){
    const service=times[serviceOn(weekday)];
    for(const inbound of [true,false])for(const minute of service[inbound?'inbound':'outbound']){
      const minutes=minute-daysBack*1440;
      if(minutes>start&&minutes<=end.minutes)found.push({minutes,inbound});
    }
  }
  return found.sort((p,q)=>p.minutes-q.minutes);
}
