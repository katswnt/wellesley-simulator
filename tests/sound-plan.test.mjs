import test from 'node:test';
import assert from 'node:assert/strict';
import {soundPlan,footing,stepsPerSecond,seasonOf,campusDate,serviceOn,trainsBetween,windStrength,rainStrength,beds,callers} from '../dist/sound-plan.js';
import {trainTimes,trainStation} from '../dist/train-times.js';

// An open lawn far from water, woods and roads, where nobody took a reading.
const lawn={shore:400,water:400,lake:400,road:600,woods:.2,loud:null};
const shoreOf=metres=>({...lawn,shore:metres,water:metres,lake:metres});
const plan=options=>soundPlan({place:lawn,phase:'day',hour:10,season:'spring',...options});
const songbirds=['robin','chickadee','cardinal','dove'];

test('every bed and every caller has a number in every plan',()=>{
  for(const phase of ['day','dusk','night'])for(const season of ['spring','summer','autumn','winter'])for(const weather of [null,'rain','snow']){
    const made=plan({phase,season,weather,hour:undefined});
    for(const kind of beds)assert.ok(made.beds[kind]>=0&&made.beds[kind]<=1.1,`${kind} in ${season} ${phase} ${weather}`);
    for(const kind of callers)assert.ok(made.calls[kind]>=0&&made.calls[kind]<60,`${kind} in ${season} ${phase} ${weather}`);
    for(const value of [made.wind,made.leaves,made.rain,made.rainfall,made.drops.water,made.drops.leaves])assert.ok(value>=0&&value<=1,`the weather in ${season} ${phase} ${weather}`);
    assert.ok(made.drops.water+made.drops.leaves<=1);
  }
  assert.ok(!beds.includes('leaves')&&!beds.includes('wind'),'the wind and its leaves are not beds: they come in gusts');
});

test('songbirds sing by day, most of all at dawn, and not at night',()=>{
  const morning=plan({hour:10}),dawn=plan({phase:'dusk',hour:5.5}),noon=plan({hour:13}),night=plan({phase:'night',hour:23});
  for(const kind of songbirds){
    assert.ok(morning.calls[kind]>0,kind+' sings in the morning');
    assert.ok(dawn.calls[kind]>=morning.calls[kind]*2,kind+' joins the dawn chorus');
    assert.ok(noon.calls[kind]<morning.calls[kind],kind+' eases off at midday');
    assert.equal(night.calls[kind],0,kind+' is silent at night');
  }
  assert.ok(dawn.calls.robin>dawn.calls.chickadee,'the robin leads the dawn chorus');
  assert.ok(plan({hour:10,place:{...lawn,woods:1}}).calls.robin>morning.calls.robin,'more song among trees');
});

test('robins and doves fall quiet in winter while chickadees keep calling',()=>{
  const spring=plan({}),winter=plan({season:'winter'});
  assert.ok(winter.calls.robin<spring.calls.robin/10);
  assert.ok(winter.calls.dove<spring.calls.dove/5);
  assert.ok(winter.calls.chickadee>winter.calls.robin*4);
});

test('a red-tailed hawk screams rarely, by day and in fair weather',()=>{
  const day=plan({});
  assert.ok(day.calls.hawk>0&&day.calls.hawk<.2,'well under one scream in five minutes');
  assert.ok(day.calls.hawk<day.calls.robin/20);
  assert.equal(plan({phase:'night'}).calls.hawk,0);
  assert.equal(plan({weather:'rain'}).calls.hawk,0);
});

test('geese keep to the lake and its lawns',()=>{
  const lakeside=plan({place:{...lawn,lake:20}}),inland=plan({});
  assert.ok(lakeside.calls.goose>1);
  assert.ok(inland.calls.goose<.15,'elsewhere a goose passes over now and then');
  assert.equal(plan({place:{...lawn,lake:20},phase:'night'}).calls.goose,0);
});

test('a great horned owl hoots only at night',()=>{
  assert.equal(plan({}).calls.owl,0);
  assert.equal(plan({phase:'dusk',hour:19}).calls.owl,0);
  const night=plan({phase:'night',hour:23});
  assert.ok(night.calls.owl>0);
  assert.ok(plan({phase:'night',hour:23,season:'winter'}).calls.owl>night.calls.owl,'owls call most in winter');
  assert.ok(plan({phase:'night',hour:23,place:{...lawn,woods:1}}).calls.owl>night.calls.owl);
});

test('spring peepers chorus near water at dusk and into the night, in spring only',()=>{
  const pond=shoreOf(15);
  const dusk=plan({place:pond,phase:'dusk',hour:19.5});
  assert.ok(dusk.beds.peepers>.8);
  assert.ok(plan({place:pond,phase:'night',hour:22}).beds.peepers>.6);
  assert.equal(plan({place:pond,phase:'day',hour:13}).beds.peepers,0,'not in the middle of the day');
  for(const season of ['summer','autumn','winter'])assert.equal(plan({place:pond,phase:'dusk',hour:19.5,season}).beds.peepers,0,season);
  assert.ok(plan({phase:'dusk',hour:19.5}).beds.peepers<dusk.beds.peepers/5,'faint far from water');
  assert.equal(plan({place:pond,phase:'dusk',hour:19.5,weather:'snow'}).beds.peepers,0);
});

test('bullfrogs call from the water’s edge at dusk in spring and summer',()=>{
  const pond=shoreOf(5);
  for(const season of ['spring','summer'])assert.ok(plan({place:pond,phase:'dusk',hour:19.5,season}).calls.bullfrog>2,season);
  for(const season of ['autumn','winter'])assert.equal(plan({place:pond,phase:'dusk',hour:19.5,season}).calls.bullfrog,0,season);
  assert.equal(plan({place:pond,phase:'day',hour:13,season:'summer'}).calls.bullfrog,0);
  assert.ok(plan({phase:'dusk',hour:19.5,season:'summer'}).calls.bullfrog<.1,'none to speak of away from water');
});

test('crickets sing on summer and early-autumn nights',()=>{
  const night={phase:'night',hour:22};
  assert.equal(plan({...night,season:'summer'}).beds.crickets,.94);
  assert.ok(plan({...night,season:'autumn',early:true}).beds.crickets>.9);
  assert.equal(plan({...night,season:'autumn',early:false}).beds.crickets,0,'the frosts end them');
  assert.equal(plan({...night,season:'spring'}).beds.crickets,0);
  assert.equal(plan({...night,season:'winter'}).beds.crickets,0);
  assert.equal(plan({phase:'day',hour:13,season:'summer'}).beds.crickets,0);
  assert.equal(plan({phase:'dusk',hour:5.5,season:'summer'}).beds.crickets,0,'they have stopped by dawn');
  assert.ok(plan({...night,season:'summer',weather:'rain'}).beds.crickets<.4,'rain quiets them');
});

test('water laps only within a few metres of a shore',()=>{
  assert.equal(plan({place:shoreOf(2)}).beds.water,1);
  assert.ok(plan({place:shoreOf(6)}).beds.water>.4&&plan({place:shoreOf(6)}).beds.water<.7);
  assert.equal(plan({place:shoreOf(10)}).beds.water,0);
  assert.equal(plan({place:shoreOf(60)}).beds.water,0);
  assert.equal(plan({afloat:true}).beds.water,1,'wading or swimming is in the water itself');
});

test('rain sounds when it rains and sends the birds to cover',()=>{
  const dry=plan({}),wet=plan({weather:'rain'});
  assert.deepEqual([dry.rain,dry.rainfall,dry.beds.rain],[0,0,0]);
  assert.equal(wet.rain,1,'in the open all of the rain is heard');
  assert.ok(wet.rainfall>.5&&wet.rainfall<1,'the Menu’s rain is a steady one, not a downpour');
  assert.deepEqual([plan({weather:'snow'}).rain,plan({weather:'snow'}).beds.rain],[0,0],'snow falls silently');
  for(const kind of songbirds)assert.ok(wet.calls[kind]<=dry.calls[kind]/3,kind);
});

test('the wash under the drops is all but absent in a light rain and full only in a downpour',()=>{
  const wash=rainfall=>plan({weather:'rain',rainfall}).beds.rain;
  assert.ok(wash(.3)<.2,'single drops are heard in a light rain: '+wash(.3));
  assert.ok(wash(.3)<wash(.7)&&wash(.7)<wash(1));
  assert.equal(wash(1),1);
});

test('how hard it rains comes from the words of the report',()=>{
  const rain=label=>rainStrength({kind:'rain',label});
  assert.equal(rainStrength(null),0);assert.equal(rainStrength({kind:'snow',label:'Heavy Snow'}),0);
  assert.ok(rain('Light Rain')<rain('Rain')&&rain('Rain')<rain('Heavy Rain'));
  assert.equal(rain('Light Rain'),rain('Drizzle'));
  assert.equal(rain('Thunderstorms and Heavy Rain'),1);
  assert.equal(rain(undefined),rain('Rain'),'a rain with no words is a steady one');
});

test('the wind is as strong as the weather station says, and silent in a calm',()=>{
  assert.equal(windStrength({wind:0}),0);assert.equal(windStrength({wind:4}),0,'light air moves no sound');
  assert.ok(windStrength({wind:12})>.1&&windStrength({wind:12})<.25,'a gentle breeze');
  assert.ok(windStrength({wind:20})<windStrength({wind:38}));
  assert.equal(windStrength({wind:60}),1);assert.equal(windStrength({wind:120}),1);
  assert.equal(windStrength({kind:'rain',wind:0}),0,'a reported calm is believed even in the rain');
  // A weather chosen from the Menu reports no wind, so it goes by its kind, as the swaying trees do.
  assert.ok(windStrength(null)>.2&&windStrength(null)<.4,'a clear day has a light breeze');
  assert.ok(windStrength({kind:'rain'})>windStrength(null),'rain brings gusts');
  assert.ok(windStrength({kind:'snow'})<windStrength(null),'snow falls on a quiet day');
  assert.ok(windStrength({kind:'rain',wind:null})===windStrength({kind:'rain'}));
  assert.equal(plan({wind:.6}).wind,.6);
  assert.equal(plan({}).wind,windStrength(null));
  assert.ok(plan({wind:.6,indoors:true}).wind<.3,'a wall shuts most of it out');
  assert.equal(plan({wind:.6,underwater:true}).wind,0,'and the lake all of it');
});

test('leaves rustle near trees in leaf, and not at all on bare winter branches or an open lawn',()=>{
  const woods={...lawn,woods:1};
  assert.equal(plan({place:woods,season:'summer'}).leaves,1);
  assert.ok(plan({place:woods,season:'spring'}).leaves>.5);
  assert.equal(plan({place:woods,season:'autumn'}).leaves,1);
  assert.equal(plan({place:woods,season:'winter'}).leaves,0);
  assert.equal(plan({place:{...lawn,woods:0},season:'summer'}).leaves,0,'no rustle on an open lawn');
  assert.ok(plan({place:woods,season:'summer',weather:'rain'}).leaves<1,'wet leaves are quieter');
  assert.equal(plan({place:woods,season:'summer',underwater:true}).leaves,0);
});

test('rain lands on the lake at its edge, on leaves under trees in leaf, and otherwise on the ground',()=>{
  const drops=options=>plan({weather:'rain',season:'summer',...options}).drops;
  assert.deepEqual(drops({place:{...lawn,woods:0}}),{water:0,leaves:0});
  assert.ok(drops({place:shoreOf(2)}).water>=.6,'at the water’s edge most drops are heard on the water');
  assert.ok(drops({place:shoreOf(10)}).water>0&&drops({place:shoreOf(10)}).water<drops({place:shoreOf(2)}).water);
  assert.equal(drops({place:shoreOf(30)}).water,0);
  assert.ok(drops({afloat:true}).water>.8,'a swimmer hears little else');
  assert.ok(drops({place:{...lawn,woods:1}}).leaves>=.6);
  assert.equal(drops({place:{...lawn,woods:1},season:'winter'}).leaves,0,'bare branches catch nothing');
  assert.deepEqual(drops({place:{...shoreOf(2),woods:1},indoors:true}),{water:0,leaves:0},'through a roof it is all one patter');
});

test('traffic hums near the main roads and where the survey found it loud',()=>{
  const kerb={...lawn,road:10},quiet=plan({});
  assert.ok(plan({place:kerb}).beds.traffic>.7);
  assert.ok(quiet.beds.traffic<.05,'the middle of campus is far from the roads');
  assert.ok(plan({place:{...lawn,road:200}}).beds.traffic<plan({place:{...lawn,road:60}}).beds.traffic,'it falls off with distance');
  assert.ok(plan({place:{...lawn,loud:.9}}).beds.traffic>plan({place:{...lawn,loud:.2}}).beds.traffic+.2,'a square measured loud hums more');
  assert.ok(plan({place:kerb,phase:'night',hour:2}).beds.traffic<plan({place:kerb}).beds.traffic/2,'the roads are quieter at night');
});

test('indoors the birds and the lake are shut out and the rain is faint',()=>{
  const inside=plan({indoors:true,weather:'rain',place:{...shoreOf(2),woods:1,road:10}});
  for(const kind of callers)assert.equal(inside.calls[kind],0,kind);
  assert.equal(inside.beds.water,0);assert.equal(inside.leaves,0);
  assert.equal(inside.rain,.5);
  assert.ok(inside.beds.rain>0&&inside.beds.rain<.5);
});

test('under the water no bird is heard and the lapping gives way to a low rumble',()=>{
  const shore={...shoreOf(1),woods:.5};
  const swimming=plan({place:shore,afloat:true,phase:'dusk',hour:19.5}),under=plan({place:shore,afloat:true,underwater:true,phase:'dusk',hour:19.5});
  assert.equal(swimming.beds.deep,0);assert.equal(swimming.beds.water,1);
  assert.ok(swimming.calls.robin>0&&swimming.calls.bullfrog>0);
  assert.equal(under.beds.deep,1);assert.equal(under.beds.water,0);
  for(const kind of callers)assert.equal(under.calls[kind],0,kind);
  assert.equal(under.beds.peepers,swimming.beds.peepers,'the frogs’ chorus carries on above, to be muffled');
  assert.equal(plan({weather:'rain',underwater:true}).rain,1,'the rain goes on above, to be muffled');
});

test('a fixed light stands for the hour its clock label shows',()=>{
  const fixed=plan({phase:'dusk',hour:undefined,place:shoreOf(15)});
  assert.ok(fixed.beds.peepers>.8,'the dusk setting is an evening, not a dawn');
  assert.deepEqual(plan({phase:'day',hour:undefined}).calls,plan({phase:'day',hour:15.5}).calls);
});

test('footsteps follow what is underfoot, the snow and the pace',()=>{
  assert.equal(footing({surface:'path'}),'path');
  assert.equal(footing({surface:'grass'}),'grass');
  assert.equal(footing({surface:'boards'}),'boards');
  assert.equal(footing({surface:'path',weather:'snow'}),'snow');
  assert.equal(footing({surface:'grass',weather:'snow'}),'snow');
  assert.equal(footing({surface:'grass',weather:'after-snow'}),'snow');
  assert.equal(footing({surface:'path',weather:'after-snow'}),'path');
  assert.equal(footing({surface:'boards',weather:'snow'}),'boards','a dock still sounds like a dock');
  assert.equal(footing({surface:'grass',weather:'rain'}),'grass');
  assert.equal(footing({surface:'grass',weather:'snow',indoors:true}),'indoors');
  assert.ok(Math.abs(stepsPerSecond(3.8)-2*3.8/2.2)<1e-9,'two steps to each 2.2-metre walking stride');
  assert.ok(Math.abs(stepsPerSecond(7.2)-2*7.2/3.2)<1e-9,'a running stride is 3.2 metres');
  assert.ok(stepsPerSecond(7.2)>stepsPerSecond(3.8));
  assert.equal(stepsPerSecond(0),0);
});

test('the season comes from the date in Wellesley',()=>{
  const on=day=>seasonOf(new Date(day+'T17:00:00Z'));
  assert.deepEqual(on('2026-05-15'),{name:'spring',early:false});
  assert.deepEqual(on('2026-03-01'),{name:'spring',early:true});
  assert.deepEqual(on('2026-07-04'),{name:'summer',early:true});
  assert.deepEqual(on('2026-09-20'),{name:'autumn',early:true});
  assert.deepEqual(on('2026-10-15'),{name:'autumn',early:true});
  assert.deepEqual(on('2026-10-16'),{name:'autumn',early:false});
  assert.deepEqual(on('2026-12-02'),{name:'winter',early:true});
  assert.deepEqual(on('2027-02-10'),{name:'winter',early:false});
  // Three in the morning in Greenwich on the first of March is still February in Wellesley.
  assert.equal(seasonOf(new Date('2026-03-01T03:00:00Z')).name,'winter');
});

test('the timetable lists trains in both directions for weekdays, Saturdays and Sundays',()=>{
  assert.deepEqual(Object.keys(trainTimes),['weekday','saturday','sunday']);
  for(const [service,ways] of Object.entries(trainTimes)){
    assert.deepEqual(Object.keys(ways),['inbound','outbound']);
    for(const [way,list] of Object.entries(ways)){
      assert.ok(list.length>=8&&list.length<=40,`${service} ${way} has a plausible number of trains`);
      assert.ok(list.every(Number.isInteger));
      assert.ok(list.every((m,i)=>i===0||m>list[i-1]),`${service} ${way} is in order with no train listed twice`);
      assert.ok(list[0]>=240&&list.at(-1)<1440+180,`${service} ${way} runs from early morning to just after midnight`);
    }
  }
  const count=service=>trainTimes[service].inbound.length+trainTimes[service].outbound.length;
  assert.ok(count('weekday')>count('saturday')&&count('saturday')>=count('sunday'));
  assert.ok(trainStation.x>800&&trainStation.z<-400,'Wellesley Square is off the map’s north-east corner');
});

test('a train is found at its timetable minute and not between trains',()=>{
  // Wednesday 9 December 2026: Eastern Standard Time is five hours behind Greenwich.
  const midnight=Date.UTC(2026,11,9,5),at=minutes=>new Date(midnight+minutes*60000);
  assert.equal(campusDate(at(0)).weekday,3);
  assert.equal(campusDate(at(615)).minutes,615);
  const first=trainTimes.weekday.inbound[0];
  assert.deepEqual(trainsBetween(at(first-.5),at(first+.1)),[{minutes:first,inbound:true}]);
  assert.deepEqual(trainsBetween(at(first+.1),at(first+.2)),[]);
  assert.deepEqual(trainsBetween(at(120),at(180)),[],'no trains in the small hours');
  assert.equal(trainsBetween(at(0),at(1439)).filter(t=>t.minutes>=240).length,trainTimes.weekday.inbound.filter(m=>m<=1439).length+trainTimes.weekday.outbound.filter(m=>m<=1439).length,'a whole day finds every train once');
  assert.deepEqual(trainsBetween(at(100),at(100)),[]);
});

test('weekends run their own timetables and a train after midnight belongs to the evening before',()=>{
  assert.deepEqual([0,1,5,6].map(serviceOn),['sunday','weekday','weekday','saturday']);
  const day=date=>minutes=>new Date(Date.UTC(2026,11,date,5)+minutes*60000);
  const saturday=day(12),sunday=day(13),monday=day(14),thursday=day(10);
  const firstSaturday=trainTimes.saturday.outbound[0];
  assert.deepEqual(trainsBetween(saturday(firstSaturday-1),saturday(firstSaturday)),[{minutes:firstSaturday,inbound:false}]);
  const lateWeekday=trainTimes.weekday.outbound.at(-1),lateSaturday=trainTimes.saturday.inbound.at(-1),lateSunday=trainTimes.sunday.inbound.at(-1);
  assert.ok(lateWeekday>1440&&lateSaturday>1440&&lateSunday>1440,'each service has a train after midnight');
  assert.deepEqual(trainsBetween(thursday(lateWeekday-1441),thursday(lateWeekday-1440)),[{minutes:lateWeekday-1440,inbound:false}],'Wednesday’s last train runs early on Thursday');
  assert.deepEqual(trainsBetween(saturday(lateWeekday-1441),saturday(lateWeekday-1440)),[{minutes:lateWeekday-1440,inbound:false}],'Friday’s last train runs early on Saturday');
  assert.deepEqual(trainsBetween(sunday(lateSaturday-1441),sunday(lateSaturday-1440)),[{minutes:lateSaturday-1440,inbound:true}]);
  assert.deepEqual(trainsBetween(monday(lateSunday-1441),monday(lateSunday-1440)),[{minutes:lateSunday-1440,inbound:true}]);
});
