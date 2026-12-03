import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {blossomAt,dayOf,foliageAt,groundSeason,seasonChoice,seasonChoices,seasonLook,seasonNames,seasonOf,yearProgress} from '../dist/season.js';
import {createCampusClock,readObservation,windSway} from '../dist/campus-time.js';
import {seasonalFoliage,treeAppearance} from '../dist/survey-trees.js';
import {evergreenAt,evergreenMask} from '../dist/evergreen-mask.js';
import {limitTreeInstances} from '../dist/tree-instance-culling.js';

const near=(value,expected,slack)=>assert.ok(Math.abs(value-expected)<=slack,value+' is not within '+slack+' of '+expected);
const progressOn=(month,day)=>(dayOf(month,day)-.5)/365;
const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));

test('the season changes at midnight in Wellesley on the first of March, June, September and December',()=>{
  // Eastern time is five hours behind Greenwich in winter and four in summer.
  assert.equal(seasonOf(new Date('2027-03-01T04:59:00Z')),'winter');
  assert.equal(seasonOf(new Date('2027-03-01T05:00:00Z')),'spring');
  assert.equal(seasonOf(new Date('2026-06-01T03:59:00Z')),'spring');
  assert.equal(seasonOf(new Date('2026-06-01T04:00:00Z')),'summer');
  assert.equal(seasonOf(new Date('2026-09-01T03:59:00Z')),'summer');
  assert.equal(seasonOf(new Date('2026-09-01T04:00:00Z')),'autumn');
  assert.equal(seasonOf(new Date('2026-12-01T04:59:00Z')),'autumn');
  assert.equal(seasonOf(new Date('2026-12-01T05:00:00Z')),'winter');
  assert.equal(seasonOf(new Date('2028-02-29T12:00:00Z')),'winter');
  assert.deepEqual(seasonNames,['spring','summer','autumn','winter']);
});

test('the year runs from 0 on new year\'s morning in Wellesley to 1 at its end',()=>{
  assert.equal(yearProgress(new Date('2026-01-01T05:00:00Z')),0);
  near(yearProgress(new Date('2027-01-01T04:59:00Z')),1,.00001);
  near(yearProgress(new Date('2026-07-02T16:00:00Z')),.5,.001);
  // A leap year is still one year long.
  near(yearProgress(new Date('2029-01-01T04:59:00Z')),1,.00001);
  let last=-1;
  for(let day=0;day<365;day++){
    const progress=yearProgress(new Date(Date.UTC(2026,0,1,12)+day*86400000));
    assert.ok(progress>last&&progress<1);last=progress;
  }
});

test('a season= link and the season menu name a season, and anything else means today',()=>{
  assert.deepEqual(seasonChoices,['today','spring','summer','autumn','winter']);
  for(const name of seasonNames)assert.equal(seasonChoice(name),name);
  assert.equal(seasonChoice('Autumn'),'autumn');
  assert.equal(seasonChoice(' fall '),'autumn');
  for(const other of [null,undefined,'','monsoon','today','<script>'])assert.equal(seasonChoice(other),'today');
  const december=new Date('2026-12-03T17:00:00Z');
  assert.deepEqual(seasonLook('today',december),{season:'winter',progress:yearProgress(december)});
  assert.deepEqual(seasonLook('nonsense',december),seasonLook('today',december));
  // A chosen season is shown on a day inside it, whatever the date.
  for(const [name,first,last] of [['spring',[3,1],[5,31]],['summer',[6,1],[8,31]],['autumn',[9,1],[11,30]]]){
    const look=seasonLook(name,december);
    assert.equal(look.season,name);
    assert.ok(look.progress>progressOn(...first)&&look.progress<progressOn(...last),name);
  }
  assert.ok(seasonLook('winter',december).progress<progressOn(2,28));
  // The menu in the page offers exactly these choices, with a label of its own.
  const page=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
  const menu=page.match(/<label for="season">Season<select id="season">(.*?)<\/select><\/label>/)?.[1]??'';
  assert.deepEqual([...menu.matchAll(/value="([a-z]+)"/g)].map(m=>m[1]),[...seasonChoices]);
});

test('the campus clock passes the chosen season to the world on every tick',()=>{
  const calls=[],world={setTime:(phase,conditions)=>calls.push(conditions)};
  const stub=value=>({value,textContent:'',title:''});
  globalThis.localStorage={getItem:()=>null,setItem(){}};
  const choice=stub('today');
  const clock=createCampusClock({world:()=>world,mode:stub('day'),clockLabel:stub(''),weatherLabel:stub(''),weatherChoice:stub('clear'),seasonChoice:choice,active:()=>true});
  clock.tick(true);
  assert.ok(seasonNames.includes(calls.at(-1).season));
  assert.ok(calls.at(-1).yearProgress>=0&&calls.at(-1).yearProgress<1);
  choice.value='autumn';choice.onchange();
  assert.equal(calls.at(-1).season,'autumn');
  assert.equal(calls.at(-1).yearProgress,seasonLook('autumn').progress);
  assert.deepEqual(clock.season(),{season:'autumn',yearProgress:seasonLook('autumn').progress});
  // The moon goes with it: a direction on the map's axes and its lit share.
  const {moon}=calls.at(-1);
  near(Math.hypot(...moon.direction),1,1e-9);assert.ok(moon.fraction>=0&&moon.fraction<=1);
  delete globalThis.localStorage;
});

test('leaves open in late April, peak in mid-October and are down by mid-November',()=>{
  assert.equal(foliageAt(progressOn(4,10)).leaf,0);
  const opening=foliageAt(progressOn(4,28));
  assert.ok(opening.leaf>.3&&opening.leaf<.7);assert.equal(opening.fresh,1);
  assert.deepEqual(foliageAt(progressOn(7,16)),{leaf:1,fresh:0,turn:0});
  assert.equal(foliageAt(progressOn(9,15)).turn,0);
  const peak=foliageAt(progressOn(10,17));
  assert.ok(peak.turn>.97&&peak.leaf===1);
  assert.equal(foliageAt(progressOn(11,16)).leaf,0);
  assert.equal(foliageAt(progressOn(1,24)).leaf,0);
  // A late tree lags an early one, and a tree that holds its dead leaves is never quite bare.
  assert.ok(foliageAt(progressOn(11,1),{autumn:8}).leaf>foliageAt(progressOn(11,1),{autumn:-8}).leaf);
  assert.equal(foliageAt(progressOn(1,24),{holds:.2}).leaf,.2);
  // The change is gradual: no day of the year moves a crown by more than a tenth.
  let before=foliageAt(0);
  for(let day=1;day<=365;day++){
    const now=foliageAt((day-.5)/365);
    assert.ok(Math.abs(now.leaf-before.leaf)<.1&&Math.abs(now.turn-before.turn)<.1,'day '+day);before=now;
  }
});

test('foliage is green in summer, takes its genus\'s colour in autumn and is bare in winter',()=>{
  const autumn=progressOn(10,24),summer=progressOn(7,16),winter=progressOn(1,24);
  const turned=(taxon,lobe=0)=>channels(seasonalFoliage(treeAppearance(taxon),autumn,.4,lobe).color);
  for(const taxon of ['Acer rubrum','Acer saccharum','Quercus alba','Ginkgo biloba','Betula papyrifera','Fagus grandifolia']){
    const [r,g,b]=channels(seasonalFoliage(treeAppearance(taxon),summer,.4).color);
    assert.ok(g>r&&g>b,taxon+' is green in summer');
    assert.equal(seasonalFoliage(treeAppearance(taxon),summer,.4).leaf,1);
  }
  // Maples go red and orange: red well above green, and little blue.
  for(let lobe=0;lobe<5;lobe++){const [r,g,b]=turned('Acer rubrum',lobe);assert.ok(r>180&&r-g>60&&b<80);}
  // Oaks go russet: a darker red-brown than a maple.
  {const [r,g,b]=turned('Quercus alba');assert.ok(r>g&&g>b&&r<180&&r-g>40);}
  // Ginkgo and birch go clear yellow: red and green both high, close together.
  for(const taxon of ['Ginkgo biloba','Betula papyrifera']){const [r,g,b]=turned(taxon);assert.ok(r>200&&g>165&&r-g<50&&b<100,taxon);}
  // Beech goes bronze, between the two.
  {const [r,g,b]=turned('Fagus grandifolia');assert.ok(r>160&&r<200&&g>100&&g<150&&b<80);}
  // Deciduous trees are bare in winter, though a beech keeps some of its leaves.
  for(const taxon of ['Acer rubrum','Ginkgo biloba','Betula papyrifera','Metasequoia glyptostroboides','Malus hupehensis'])
    assert.equal(seasonalFoliage(treeAppearance(taxon),winter,.4).leaf,0,taxon);
  const beech=seasonalFoliage(treeAppearance('Fagus grandifolia'),winter,.4).leaf;
  assert.ok(beech>.1&&beech<.4);
  // New leaves in spring are a lighter green than summer's.
  const sum=hex=>channels(hex).reduce((a,b)=>a+b);
  const maple=treeAppearance('Acer saccharum');
  assert.ok(sum(seasonalFoliage(maple,progressOn(5,10),.4).color)>sum(seasonalFoliage(maple,summer,.4).color));
});

test('evergreens stay in leaf and green all year, by taxon or by the land cover',()=>{
  for(const appearance of [treeAppearance('Pinus strobus'),treeAppearance('Tsuga canadensis'),treeAppearance('',.5,true),treeAppearance('',.9,true)]){
    assert.equal(appearance.evergreen,true);
    for(let month=1;month<=12;month++){
      const {color,leaf}=seasonalFoliage(appearance,progressOn(month,15),.3);
      const [r,g,b]=channels(color);
      assert.equal(leaf,1);assert.ok(g>r&&g>b,'green in month '+month);
    }
  }
  // An untagged tree outside evergreen canopy is a broadleaf, and a named broadleaf stays one inside it.
  assert.ok(!treeAppearance('',.9,false).evergreen);
  assert.ok(!treeAppearance('Quercus rubra',.8,true).evergreen);
  assert.equal(treeAppearance('',.5,true).form,'spire');
  assert.equal(treeAppearance('',.9,true).form,'pine');
});

test('untagged broadleaves turn a plausible mix of colours, not one',()=>{
  const plain=treeAppearance('',.9),seen=new Set();
  for(let i=0;i<200;i++){
    const {color,leaf}=seasonalFoliage(plain,progressOn(10,20),(i*.6180339887)%1);
    const [r,g,b]=channels(color);
    assert.ok(leaf>0&&b<r,'a warm colour');
    seen.add(r-g>70?'red':r-g>35?'russet':'yellow');
  }
  assert.deepEqual([...seen].sort(),['red','russet','yellow']);
});

test('cherries, crabapples and magnolias flower in their weeks and at no other time',()=>{
  const window=[dayOf(4,17),dayOf(5,7)];
  assert.equal(blossomAt(progressOn(4,10),window),0);
  assert.equal(blossomAt(progressOn(4,28),window),1);
  assert.equal(blossomAt(progressOn(5,12),window),0);
  for(const taxon of ['Prunus serrulata','Malus hupehensis','Malus Hopa','Magnolia stellata']){
    const tree=treeAppearance(taxon),[r,g,b]=channels(seasonalFoliage(tree,progressOn(4,30),.4).color);
    assert.ok(tree.blossom,taxon);
    assert.ok(r>200&&b>g-40&&b>150,taxon+' is pink or white on 30 April');
    assert.ok(seasonalFoliage(tree,progressOn(4,30),.4).leaf>.5,'a tree in flower is not bare');
    const [sr,sg,sb]=channels(seasonalFoliage(tree,progressOn(7,16),.4).color);
    assert.ok(sg>sr&&sg>sb,taxon+' is green in July');
  }
  // The early Okame cherry has finished before the others begin.
  const okame=treeAppearance("Prunus x incamp 'Okame'");
  assert.ok(blossomAt(progressOn(4,6),okame.blossom.days)>.9);
  assert.equal(blossomAt(progressOn(4,24),okame.blossom.days),0);
  assert.equal(treeAppearance('Quercus alba').blossom,undefined);
});

test('the evergreen mask answers by position and is a few kilobytes of bits',()=>{
  const {west,north,cell,columns,rows,bits}=evergreenMask;
  assert.deepEqual([west,north,west+columns*cell,north+rows*cell],[-1020,-510,930,1200]);
  assert.equal(atob(bits).length,Math.ceil(columns*rows/8));
  assert.ok(bits.length<8000);
  let evergreen=0;
  for(let row=0;row<rows;row++)for(let column=0;column<columns;column++)
    if(evergreenAt(west+(column+.5)*cell,north+(row+.5)*cell))evergreen++;
  // About a fifth of the map is mapped as evergreen canopy: neither none of it nor most of it.
  assert.ok(evergreen>columns*rows*.1&&evergreen<columns*rows*.3,String(evergreen));
  // Every point of one square gives the square's answer, and nothing outside the map is evergreen.
  const square=[...Array(columns*rows).keys()].find(i=>evergreenAt(west+(i%columns+.5)*cell,north+(Math.floor(i/columns)+.5)*cell));
  const x=west+(square%columns)*cell,z=north+Math.floor(square/columns)*cell;
  assert.ok(evergreenAt(x+.01,z+.01)&&evergreenAt(x+cell-.01,z+cell-.01));
  for(const outside of [[west-1,0],[930,0],[0,north-1],[0,1200],[NaN,0]])assert.equal(evergreenAt(...outside),false);
  // The middle of Lake Waban carries no canopy at all.
  assert.equal(evergreenAt(-420,330),false);
  // The module holds bits only: no coordinates or attributes of the source polygons.
  const source=readFileSync(new URL('../dist/evergreen-mask.js',import.meta.url),'utf8');
  assert.ok(!/OBJECTID|coordinates|TOWN_ID/.test(source));
});

test('trees and grass do not sway for anyone who asks for less motion',()=>{
  assert.equal(windSway(null,true),0);
  assert.equal(windSway({kind:'rain',wind:40},true),0);
  const calm=windSway(null),rain=windSway({kind:'rain'}),windy=windSway({kind:null,wind:30});
  assert.ok(calm>0&&calm<.6,'a calm day is gentle');
  assert.ok(rain>calm&&windy>calm);
  assert.ok(windSway({kind:'rain',wind:200})<=1.8,'a gale is capped');
  // The station's wind comes with the observation the clock already fetches.
  const now=Date.UTC(2026,11,1,12),properties={timestamp:new Date(now-600000).toISOString(),textDescription:'Breezy',windSpeed:{unitCode:'wmoUnit:km_h-1',value:28}};
  assert.equal(readObservation({properties},now).wind,28);
  properties.windSpeed.value=null;
  assert.equal(readObservation({properties},now).wind,null);
  // The shaders move nothing when the strength is 0, and only then.
  const foliage=readFileSync(new URL('../dist/tree-foliage.js',import.meta.url),'utf8');
  const grounds=readFileSync(new URL('../dist/campus-grounds.js',import.meta.url),'utf8');
  assert.match(foliage,/if\(windStrength>0\.\)/);assert.match(grounds,/if\(windStrength>0\.&&tuftTip>0\.\)/);
});

test('the ground greens in spring, bleaches in winter, and the lake ices only in deep winter',()=>{
  assert.deepEqual(groundSeason(progressOn(7,16)).lawn,[1,1,1]);
  assert.deepEqual(groundSeason(progressOn(7,16)).meadow,[1,1,1]);
  const winter=groundSeason(progressOn(1,24)),spring=groundSeason(progressOn(5,15)),autumn=groundSeason(progressOn(10,18));
  assert.ok(winter.lawn[0]>1&&winter.lawn[1]<1,'winter turf is less green');
  assert.ok(winter.meadow[0]>winter.lawn[0],'unmown grass bleaches further than a lawn');
  assert.ok(spring.lawn[1]>1&&spring.lawn[0]<1,'spring turf is greener');
  assert.ok(autumn.meadow[0]>autumn.lawn[0],'the meadow turns before the lawn');
  for(const [month,day,iced] of [[12,20,false],[1,2,false],[1,10,true],[2,20,true],[3,5,false],[7,16,false],[11,30,false]])
    assert.equal(groundSeason(progressOn(month,day)).lakeIced,iced,month+'/'+day);
  assert.match(winter.ice,/^#[0-9a-f]{6}$/);
  // No day jumps: the multipliers move by less than 0.02 from one day to the next, the new year included.
  let before=groundSeason(0);
  for(let day=1;day<=366;day++){
    const now=groundSeason(((day-1)%365+.5)/365);
    for(const key of ['lawn','meadow'])now[key].forEach((v,i)=>assert.ok(Math.abs(v-before[key][i])<.02,key+' on day '+day));
    before=now;
  }
});

test('whatever is kept for each tree instance moves with it when instances are culled',()=>{
  const count=6,matrices=new Float32Array(count*16),colors=new Float32Array(count*3);
  const leaf=new Float32Array(count),slots=new Uint32Array(count);
  for(let i=0;i<count;i++){matrices[i*16+12]=i*100;colors[i*3]=i;leaf[i]=i/10;slots[i]=i;}
  const attribute={needsUpdate:false};
  const mesh={instanceMatrix:{array:matrices,count},instanceColor:{array:colors},userData:{perInstance:[{array:leaf,attribute},{array:slots}]}};
  // Only the trees at x = 300, 400 and 500 are near the camera.
  limitTreeInstances(mesh,400,0,150);
  assert.equal(mesh.count,3);assert.ok(attribute.needsUpdate);
  for(let i=0;i<count;i++){
    const tree=matrices[i*16+12]/100;
    assert.equal(colors[i*3],tree);assert.equal(slots[i],tree);near(leaf[i],tree/10,1e-6);
  }
  assert.deepEqual([...slots.slice(0,3)].sort(),[3,4,5]);
});
