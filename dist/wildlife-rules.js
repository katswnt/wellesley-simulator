// When each animal is out, and how wary it is. The list is the species most
// often reported on campus (see DATA-SOURCES.md, "Wildlife"); the hours and
// seasons are their ordinary habits in eastern Massachusetts.
export const seasons=['spring','summer','autumn','winter'];
const warm=['spring','summer','autumn'];

// alarm: metres at which the animal looks up. flee: metres at which it moves off.
// flush: metres at which a bird takes to the air. view: metres at which it is drawn.
export const wildlifeKinds=Object.freeze({
  goose:{name:'Canada goose',phases:['day','dusk'],seasons,alarm:17,flee:11,flush:5,view:230},
  swan:{name:'Mute swan',phases:['day','dusk'],seasons:warm,alarm:16,flee:11,view:260},
  mallard:{name:'Mallard',phases:['day','dusk'],seasons:warm,alarm:13,flee:9,flush:4.5,view:170},
  heron:{name:'Great blue heron',phases:['day','dusk'],seasons:warm,alarm:30,flee:22,flush:22,view:260},
  squirrel:{name:'Eastern gray squirrel',phases:['day','dusk'],seasons,alarm:11,flee:7.5,view:95},
  robin:{name:'American robin',phases:['day','dusk'],seasons:warm,alarm:9,flee:6,flush:6,view:80},
  hawk:{name:'Red-tailed hawk',phases:['day'],seasons,dry:true,view:650},
  cottontail:{name:'Eastern cottontail',phases:['dusk'],seasons,alarm:10,flee:5.5,view:95},
  turkey:{name:'Wild turkey',phases:['day','dusk'],seasons,alarm:16,flee:10,view:200},
  // The lawn birds and small animals of an ordinary New England campus, out beyond the lake.
  sparrow:{name:'Song sparrow',phases:['day','dusk'],seasons,alarm:7,flee:4.5,flush:4.5,view:60},
  junco:{name:'Dark-eyed junco',phases:['day','dusk'],seasons:['winter'],alarm:7,flee:4.5,flush:4.5,view:60},
  crow:{name:'American crow',phases:['day'],seasons,alarm:17,flee:12,flush:11,view:140},
  jay:{name:'Blue jay',phases:['day'],seasons,alarm:12,flee:8,flush:8,view:100},
  chipmunk:{name:'Eastern chipmunk',phases:['day'],seasons:warm,alarm:8,flee:5.5,view:55},
  // Dusk is the low sun at either end of the day, so the deer are out at dawn as well.
  deer:{name:'White-tailed deer',phases:['dusk'],seasons,alarm:48,flee:32,view:260},
  beaver:{name:'North American beaver',phases:['dusk','night'],seasons:warm,alarm:26,flee:15,view:200},
  muskrat:{name:'Muskrat',phases:['dusk'],seasons:warm,alarm:15,flee:8,view:120},
  // A skein of Canada geese crossing high over the campus now and then.
  skein:{name:'Canada geese in flight',phases:['day','dusk'],seasons,view:700},
  // Fireflies are lights, not models; frogs are heard and not seen.
  firefly:{name:'Firefly',phases:['dusk','night'],seasons:['summer'],dry:true,until:23.5,view:150},
  frog:{name:'Spring peeper and bullfrog',phases:['dusk','night'],seasons:['spring','summer'],view:0}
});

// The animals a listener may be told about, for a sound engine to voice.
export const wildlifeVoices=Object.freeze(['goose','heron','hawk','mallard','frog']);

// Meteorological seasons in Wellesley: spring starts in March, winter in December.
const wellesleyMonth=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'numeric'});
export function seasonOf(date=new Date()){
  const month=+wellesleyMonth.format(date);
  return month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter';
}

// A fixed light setting has no hour of its own, so use the one its clock label shows.
const nominalHour={day:15.5,dusk:18.75,night:22};
export function wildlifeActive(kind,{season=seasonOf(),phase='day',hour,weather=null}={}){
  const rule=wildlifeKinds[kind];
  if(!rule||!rule.seasons.includes(season)||!rule.phases.includes(phase))return false;
  if(rule.dry&&weather?.kind)return false;
  const h=hour??nominalHour[phase]??nominalHour.day;
  // Fireflies start at dusk and are done before midnight; the small hours are dark.
  if(rule.until!==undefined&&phase==='night'&&(h>rule.until||h<12))return false;
  return true;
}

// How much of everything a graphics level shows, and how much it may move per frame.
export const wildlifeLevels=Object.freeze({
  low:{share:.5,reach:.6,steps:40,fireflies:.4},
  auto:{share:.85,reach:1,steps:110,fireflies:1},
  high:{share:1,reach:1.25,steps:200,fireflies:1}
});
